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
import crypto from "crypto";

const app = express();
// Use PORT env var (Cloud Run sets this to 8080), fallback to 5000 for local development
const PORT = parseInt(process.env.PORT || '5000', 10);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Log startup information
console.log(`[Startup] NODE_ENV: ${process.env.NODE_ENV}`);
console.log(`[Startup] PORT: ${PORT}`);

app.set('trust proxy', true);
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// 1. Request logging middleware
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

// 2. IMMEDIATE HEALTH CHECKS - Must respond instantly, no async operations
app.get("/healthz", (_req, res) => {
  res.status(200).json({ status: "ok", service: "PatentHunt.AI" });
});

app.get("/_health", (_req, res) => {
  res.status(200).send("OK");
});

// Root endpoint for health checks - unconditional fast response for non-browser requests
app.get("/", (req, res, next) => {
  const userAgent = req.get("User-Agent") || "";
  const acceptHeader = req.get("Accept") || "";
  
  // Health check clients typically don't send browser-like headers
  // Respond immediately for health checks, curl, and non-browser clients
  const isBrowser = acceptHeader.includes("text/html") && 
    /mozilla|chrome|safari|firefox|edge|opera/i.test(userAgent);
  
  // Also check for common health check patterns
  const isHealthCheck = userAgent.includes("kube-probe") ||
    userAgent.includes("GoogleHC") ||
    userAgent.includes("health") ||
    userAgent === "" ||
    acceptHeader === "*/*" ||
    !acceptHeader.includes("text/html");

  if (!isBrowser || isHealthCheck) {
    return res.status(200).json({ status: "ok", service: "PatentHunt.AI" });
  }
  next();
});

// 3. DATABASE INITIALIZATION (Your exact logic)
async function initializeDatabase() {
  try {
    const isDevelopment = process.env.NODE_ENV === "development";
    if (isDevelopment) {
      const DOCUMENTED_PASSWORD = process.env.DEV_DEFAULT_PASSWORD || "dev-password";
      const hashedDocumentedPassword = await hashPassword(DOCUMENTED_PASSWORD);
      const [existingUser] = await db.select().from(users).where(eq(users.id, "default-user"));

      if (!existingUser) {
        log("Creating default user...");
        await db.insert(users).values({ id: "default-user", username: "default", password: hashedDocumentedPassword });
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
          await db.insert(users).values({
            username: expert.username,
            password: hashedDocumentedPassword,
            role: "expert",
            isApproved: true,
            industry: "Technology",
          });
        }
      }
    } else {
      const [existingUser] = await db.select().from(users).where(eq(users.id, "default-user"));
      if (!existingUser) {
        const hashedPassword = await hashPassword(crypto.randomUUID());
        await db.insert(users).values({ id: "default-user", username: "default", password: hashedPassword });
      }
    }
  } catch (error) {
    console.error("Error initializing database:", error);
  }
}

// 4. MAIN SERVER STARTUP
async function startServer(): Promise<void> {
  const httpServer = createServer(app);

  // Register API routes BEFORE starting the server
  await registerRoutes(app);
  log("✅ API routes registered");

  // Setup static files / Vite BEFORE starting the server (must be ready for health checks)
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
    log("✅ Static files middleware ready");
  } else {
    await setupVite(app, httpServer);
    log("✅ Vite dev server ready");
  }

  // Final Error Handler (must be last)
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    res.status(err.status || 500).json({ message: err.message || "Internal Server Error" });
  });

  return new Promise((resolve, reject) => {
    try {
      httpServer.listen(PORT, "0.0.0.0", () => {
        log(`✅ Server listening on port ${PORT}`);

        // Run heavy background operations AFTER server is listening
        runBackgroundTasks();

        resolve();
      });

      process.on("SIGTERM", () => httpServer.close(() => process.exit(0)));
    } catch (error) {
      reject(error);
    }
  });
}

// 5. BACKGROUND TASKS (Non-blocking, runs after server is listening)
function runBackgroundTasks() {
  // Use setImmediate to ensure this doesn't block the event loop
  setImmediate(async () => {
    try {
      await initializeDatabase();
      await seedProfiles();
      await seedIndustries();
      await resumeStuckBatchJobs();
      log("🚀 Background tasks completed");
    } catch (error) {
      console.error("❌ Background task error:", error);
    }
  });
}

// Launcher - Keep process running in foreground
(async () => {
  try {
    await startServer();
    
    // Heartbeat to prevent process from appearing idle
    const heartbeatInterval = setInterval(() => {
      if (IS_PRODUCTION) {
        console.log(`[Heartbeat] ${new Date().toISOString()} - Server running on port ${PORT}`);
      }
    }, 30000);

    // Keep the process alive indefinitely
    // This prevents the Node.js process from exiting when all async operations complete
    const keepAlive = () => {
      // Empty timeout to keep event loop active
      setTimeout(keepAlive, 2147483647); // Max 32-bit signed integer (~24.8 days)
    };
    keepAlive();

    // Graceful shutdown handlers
    const shutdown = (signal: string) => {
      console.log(`[Shutdown] Received ${signal}, shutting down gracefully...`);
      clearInterval(heartbeatInterval);
      process.exit(0);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

    console.log(`[Startup] Server started successfully, process will run indefinitely`);
  } catch (error) {
    console.error('[Startup] Fatal error:', error);
    process.exit(1);
  }
})();