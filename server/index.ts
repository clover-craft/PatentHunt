import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes, resumeStuckBatchJobs } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "./auth";
import { seedProfiles } from "./seed-profiles";
import { seedIndustries } from "./seedIndustries";

async function initializeDatabase() {
  try {
    // ONLY run password updates in development environment
    // Production data should not be modified automatically
    const isDevelopment = process.env.NODE_ENV === "development";
    
    if (isDevelopment) {
      // Set documented password for all test/demo users
      const DOCUMENTED_PASSWORD = "AIVHPATENT2025";
      const hashedDocumentedPassword = await hashPassword(DOCUMENTED_PASSWORD);
      
      // Ensure default user exists with documented password
      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, "default-user"));
      
      if (!existingUser) {
        log("Creating default user with documented password...");
        await db
          .insert(users)
          .values({
            id: "default-user",
            username: "default",
            password: hashedDocumentedPassword,
          });
        log("Default user created successfully");
      } else {
        // Update existing default user to use documented password
        log("Updating default user password to documented password...");
        await db
          .update(users)
          .set({ password: hashedDocumentedPassword })
          .where(eq(users.id, "default-user"));
        log("Default user password updated");
      }
      
      // Update other demo users to use documented password
      const demoUsernames = ["mike@mmivip.com", "MIke"];
      for (const username of demoUsernames) {
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.username, username));
        
        if (user) {
          log(`Updating ${username} password to documented password...`);
          await db
            .update(users)
            .set({ password: hashedDocumentedPassword })
            .where(eq(users.username, username));
          log(`${username} password updated`);
        }
      }
      
      // Ensure expert users exist (Dennis, Ken, Sheri, Giresh) - approved and ready
      const expertUsers = [
        { username: "dennis@expert.com", name: "Dennis" },
        { username: "ken@expert.com", name: "Ken" },
        { username: "sheri@expert.com", name: "Sheri" },
        { username: "giresh@expert.com", name: "Giresh" },
      ];
      
      for (const expert of expertUsers) {
        const [existingExpert] = await db
          .select()
          .from(users)
          .where(eq(users.username, expert.username));
        
        if (!existingExpert) {
          log(`Creating expert user: ${expert.name} (${expert.username})...`);
          await db
            .insert(users)
            .values({
              username: expert.username,
              password: hashedDocumentedPassword,
              role: "expert",
              isApproved: true, // Pre-approved experts
              industry: "Technology", // Default industry
            });
          log(`Expert ${expert.name} created successfully`);
        } else if (!existingExpert.isApproved) {
          // Ensure existing experts are approved
          log(`Approving expert user: ${expert.name}...`);
          await db
            .update(users)
            .set({ isApproved: true, role: "expert" })
            .where(eq(users.username, expert.username));
          log(`Expert ${expert.name} approved`);
        }
      }
    } else {
      // Production: Just ensure default user exists (don't modify passwords)
      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, "default-user"));
      
      if (!existingUser) {
        log("Creating default user for production...");
        const hashedPassword = await hashPassword(crypto.randomUUID());
        await db
          .insert(users)
          .values({
            id: "default-user",
            username: "default",
            password: hashedPassword,
          });
        log("Default user created successfully");
      }
    }
  } catch (error) {
    console.error("Error initializing database:", error);
    // Don't throw - allow app to continue, error will surface when profile is created
  }
}

const app = express();
// Enable trust proxy to get correct client IP behind Replit's proxy
// This is essential for rate limiting to work properly
app.set('trust proxy', true);
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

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

// Keep the process alive - establish heartbeat BEFORE async operations
// This prevents the process from exiting after initialization completes
const heartbeatInterval = setInterval(() => {
  // Heartbeat keeps process alive even after all async operations complete
  const uptime = process.uptime();
  if (process.env.NODE_ENV === "production") {
    log(`Server heartbeat - uptime: ${Math.floor(uptime)}s`);
  }
}, 30000); // Every 30 seconds

// DO NOT unref() - the interval must keep the process alive for deployments
// heartbeatInterval.unref(); // REMOVED: This was causing deployment failures

// Keep the process alive and handle errors gracefully
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit - keep server running
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  // Don't exit - keep server running
});

process.on('SIGTERM', () => {
  log('SIGTERM signal received: closing HTTP server');
  clearInterval(heartbeatInterval);
  process.exit(0);
});

process.on('SIGINT', () => {
  log('SIGINT signal received: closing HTTP server');
  clearInterval(heartbeatInterval);
  process.exit(0);
});

// Main server initialization - NO async IIFE wrapper
async function startServer() {
  try {
    // Step 1: Register lightweight health check endpoints FIRST
    // These endpoints respond instantly without any database queries or expensive operations
    
    // Dedicated health check endpoint for Cloud Run and monitoring systems
    // ALWAYS returns 200 immediately - no user-agent checks
    app.get("/healthz", (_req, res) => {
      res.status(200).json({ status: "ok", service: "PatentHunt.AI" });
    });
    
    // Root endpoint also serves as health check, but with fallback to static serving
    app.get("/", (req, res, next) => {
      const userAgent = req.get("User-Agent") || "";
      
      // Cloud Run health checks and curl requests: return health check immediately
      // Check for common health check patterns BEFORE checking for browsers
      const isHealthCheck = 
        !userAgent || // No user agent (curl without -A)
        /^curl|wget|healthcheck|googlehc|cloud-run/i.test(userAgent) || // Explicit health checkers
        req.headers.accept === '*/*'; // Generic accept header (health checks)
      
      if (isHealthCheck) {
        return res.status(200).json({ status: "ok", service: "PatentHunt.AI" });
      }
      
      // Check if this is a browser request (has browser-like User-Agent)
      const isBrowser = /mozilla|chrome|safari|firefox|edge|opera/i.test(userAgent);
      
      // If browser request, pass to next handler (Vite/static serving)
      if (isBrowser) {
        return next();
      }
      
      // For any other case, return health check
      res.status(200).json({ status: "ok", service: "PatentHunt.AI" });
    });

    // Step 2: Create HTTP server (fast - just registers route handlers)
    const server = await registerRoutes(app);

    // Step 3: Start listening IMMEDIATELY - before setupVite/serveStatic
    // Health checks will pass right away even if initialization is still in progress
    const port = parseInt(process.env.PORT || '5000', 10);
    
    return new Promise<void>((resolve) => {
      server.listen(port, "0.0.0.0", async () => {
        log(`serving on port ${port} - health checks ready`);
        
        // Step 4: Setup Vite/static file serving in background (after server is listening)
        // This allows health checks to pass immediately while Vite initializes
        try {
          if (app.get("env") === "development") {
            await setupVite(app, server);
            log("Vite dev server configured");
          } else {
            serveStatic(app);
            log("Static file serving configured");
          }
        } catch (error) {
          console.error("Error setting up Vite/static serving:", error);
        }

        // Step 5: Register error handler middleware (after all routes are set up)
        app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
          const status = err.status || err.statusCode || 500;
          const message = err.message || "Internal Server Error";
          res.status(status).json({ message });
          console.error("Error:", err);
        });
        
        // Step 6: Run expensive operations in background AFTER server is listening
        // This allows health checks to pass immediately while initialization completes
        // Each operation runs independently to prevent one failure from blocking others
        (async () => {
          try {
            await initializeDatabase();
            log("Database initialization complete");
          } catch (error) {
            console.error("Error initializing database:", error);
          }
        })();
        
        (async () => {
          try {
            await seedProfiles();
            log("Profile seeding complete");
          } catch (error) {
            console.error("Error seeding profiles:", error);
          }
        })();
        
        (async () => {
          try {
            const count = await seedIndustries();
            log(`Industry seeding complete (${count} industries)`);
          } catch (error) {
            console.error("Error seeding industries:", error);
          }
        })();
        
        (async () => {
          try {
            log("Initializing batch job recovery system...");
            await resumeStuckBatchJobs();
            log("Batch job recovery complete");
          } catch (error) {
            console.error("Error resuming stuck batch jobs:", error);
          }
        })();
        
        // Log that server is ready immediately (seeding happens in background)
        log("Server fully initialized and ready");
        
        // Don't resolve - keep the promise pending to prevent process exit
        // The heartbeat interval and HTTP server will keep the process alive
        // resolve(); // REMOVED: Resolving allows the main script to complete and exit
      });
    });
  } catch (error) {
    console.error("Fatal error during server initialization:", error);
    process.exit(1);
  }
}

// Start the server - the promise never resolves, keeping the process alive indefinitely
// The HTTP server and heartbeat interval maintain the event loop
startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});

// Keep the process alive in production by preventing the event loop from exiting
// This is critical for Cloud Run deployments where the process must stay alive
// to respond to health checks and incoming requests
process.stdin.resume();
