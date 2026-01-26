import express, { type Request, Response, NextFunction } from "express";
import { createServer } from "http";
import { registerRoutes, resumeStuckBatchJobs } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "./auth";
import { seedProfiles } from "./seed-profiles";
import { seedIndustries } from "./seedIndustries";

const app = express();
const PORT = parseInt(process.env.PORT || '5000', 10);

app.set('trust proxy', true);
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }
      log(logLine);
    }
  });

  next();
});

// ============================================
// HEALTH CHECK ENDPOINTS - Register FIRST
// Critical for Cloud Run - respond immediately
// These MUST respond with 200 before any other middleware
// ============================================
app.get("/healthz", (_req, res) => {
  res.status(200).json({ status: "ok", service: "PatentHunt.AI" });
});

app.get("/_health", (_req, res) => {
  res.status(200).send("OK");
});

// Root health check - critical for deployment health checks
// Must respond immediately with 200 for non-browser requests
app.get("/", (req, res, next) => {
  // Check if this is a health check request (not a browser)
  const userAgent = req.get("User-Agent") || "";
  const acceptHeader = req.get("Accept") || "";
  
  // Health checkers typically have no user-agent, or specific health check agents
  // Browsers always accept text/html
  const isBrowser = acceptHeader.includes("text/html") && 
    /mozilla|chrome|safari|firefox|edge|opera/i.test(userAgent);
  
  if (!isBrowser) {
    // Respond immediately to health checks
    return res.status(200).json({ status: "ok", service: "PatentHunt.AI" });
  }
  
  // Let browser requests fall through to static file serving
  next();
});

// ============================================
// DATABASE INITIALIZATION (background)
// ============================================
async function initializeDatabase() {
  try {
    const isDevelopment = process.env.NODE_ENV === "development";
    
    if (isDevelopment) {
      const DOCUMENTED_PASSWORD = process.env.DEV_DEFAULT_PASSWORD || "dev-password";
      const hashedDocumentedPassword = await hashPassword(DOCUMENTED_PASSWORD);
      
      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, "default-user"));
      
      if (!existingUser) {
        log("Creating default user with documented password...");
        await db.insert(users).values({
          id: "default-user",
          username: "default",
          password: hashedDocumentedPassword,
        });
        log("Default user created successfully");
      } else {
        log("Updating default user password to documented password...");
        await db.update(users)
          .set({ password: hashedDocumentedPassword })
          .where(eq(users.id, "default-user"));
        log("Default user password updated");
      }
      
      const demoUsernames = ["mike@mmivip.com", "MIke"];
      for (const username of demoUsernames) {
        const [user] = await db.select().from(users).where(eq(users.username, username));
        if (user) {
          log(`Updating ${username} password to documented password...`);
          await db.update(users)
            .set({ password: hashedDocumentedPassword })
            .where(eq(users.username, username));
          log(`${username} password updated`);
        }
      }
      
      const expertUsers = [
        { username: "dennis@expert.com", name: "Dennis" },
        { username: "ken@expert.com", name: "Ken" },
        { username: "sheri@expert.com", name: "Sheri" },
        { username: "giresh@expert.com", name: "Giresh" },
      ];
      
      for (const expert of expertUsers) {
        const [existingExpert] = await db.select().from(users).where(eq(users.username, expert.username));
        
        if (!existingExpert) {
          log(`Creating expert user: ${expert.name} (${expert.username})...`);
          await db.insert(users).values({
            username: expert.username,
            password: hashedDocumentedPassword,
            role: "expert",
            isApproved: true,
            industry: "Technology",
          });
          log(`Expert ${expert.name} created successfully`);
        } else if (!existingExpert.isApproved) {
          log(`Approving expert user: ${expert.name}...`);
          await db.update(users)
            .set({ isApproved: true, role: "expert" })
            .where(eq(users.username, expert.username));
          log(`Expert ${expert.name} approved`);
        }
      }
    } else {
      const [existingUser] = await db.select().from(users).where(eq(users.id, "default-user"));
      
      if (!existingUser) {
        log("Creating default user for production...");
        const hashedPassword = await hashPassword(crypto.randomUUID());
        await db.insert(users).values({
          id: "default-user",
          username: "default",
          password: hashedPassword,
        });
        log("Default user created successfully");
      }
    }
  } catch (error) {
    console.error("Error initializing database:", error);
  }
}

// ============================================
// MAIN SERVER STARTUP
// Cloud Run optimized: Listen FIRST, then initialize
// ============================================
function startServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const httpServer = createServer(app);

      // Handle server errors explicitly
      httpServer.on("error", (error: NodeJS.ErrnoException) => {
        if (error.code === "EADDRINUSE") {
          console.error(`❌ Port ${PORT} is already in use`);
        } else if (error.code === "EACCES") {
          console.error(`❌ Permission denied for port ${PORT}`);
        } else {
          console.error("❌ Server error:", error);
        }
        reject(error);
      });

      // =============================================
      // CRITICAL: Start listening IMMEDIATELY
      // Health checks MUST respond within 10 seconds
      // =============================================
      httpServer.listen(PORT, "0.0.0.0", () => {
        log(`✅ Server listening on port ${PORT}`);
        log(`📍 Health check: http://localhost:${PORT}/healthz`);

        // Now that we're listening, initialize everything in the background
        initializeApp(app, httpServer);

        // Resolve the promise - server is now listening and will keep process alive
        resolve();
      });

      // Graceful shutdown handlers
      process.on("SIGTERM", () => {
        log("SIGTERM received, shutting down gracefully");
        httpServer.close(() => {
          log("Server closed");
          process.exit(0);
        });
      });

      process.on("SIGINT", () => {
        log("SIGINT received, shutting down gracefully");
        httpServer.close(() => {
          log("Server closed");
          process.exit(0);
        });
      });

    } catch (error) {
      console.error("❌ Failed to start server:", error);
      reject(error);
    }
  });
}

// ============================================
// BACKGROUND APP INITIALIZATION
// Runs AFTER server is listening (non-blocking)
// ============================================
async function initializeApp(app: express.Express, httpServer: ReturnType<typeof createServer>) {
  try {
    // Step 1: Register routes (may involve DB setup)
    log("Registering API routes...");
    await registerRoutes(app);
    log("✅ API routes registered");

    // Step 2: Setup static file serving (production) or Vite (development)
    if (process.env.NODE_ENV === "production") {
      try {
        serveStatic(app);
        log("✅ Static file serving configured");
      } catch (error) {
        console.error("Warning: Static file serving failed:", error);
        // Don't crash - health checks should still work
      }
    } else {
      try {
        await setupVite(app, httpServer);
        log("✅ Vite dev server configured");
      } catch (error) {
        console.error("Warning: Vite setup failed:", error);
      }
    }

    // Step 3: Error handler middleware (must be LAST)
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      res.status(status).json({ message });
      console.error("Error:", err);
    });

    log("🚀 Server fully initialized and ready to serve requests");

    // Step 4: Background data initialization (non-critical, won't block)
    setImmediate(async () => {
      try {
        log("Starting background data initialization...");
        await initializeDatabase();
        log("✅ Database initialization complete");
      } catch (error) {
        console.error("Warning: Database initialization error:", error);
      }
    });

    setImmediate(async () => {
      try {
        await seedProfiles();
        log("✅ Profile seeding complete");
      } catch (error) {
        console.error("Warning: Profile seeding error:", error);
      }
    });

    setImmediate(async () => {
      try {
        const count = await seedIndustries();
        log(`✅ Industry seeding complete (${count} industries)`);
      } catch (error) {
        console.error("Warning: Industry seeding error:", error);
      }
    });

    setImmediate(async () => {
      try {
        log("Checking for stuck batch jobs...");
        await resumeStuckBatchJobs();
        log("✅ Batch job recovery complete");
      } catch (error) {
        console.error("Warning: Batch job recovery error:", error);
      }
    });

  } catch (error) {
    console.error("❌ App initialization error (server still running):", error);
    // Don't exit - keep serving health checks
  }
}

// Handle unhandled errors gracefully
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

// ============================================
// CRITICAL: Keep process alive for Cloud Run
// Use IIFE to properly await the server startup
// ============================================
(async () => {
  log("🚀 Server initialization started");

  try {
    await startServer();

    // These intervals keep the Node.js event loop active
    // The httpServer.listen() also keeps it alive, but these are backup
    setInterval(() => {
      if (process.env.NODE_ENV === "production") {
        log(`[Heartbeat] Server alive - ${new Date().toISOString()}`);
      }
    }, 30000);

    log("📍 Server started successfully - process will stay alive");
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
})();
