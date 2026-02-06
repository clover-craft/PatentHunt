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

// --- Global error handlers: prevent silent process death ---
process.on("uncaughtException", (err) => {
  console.error("[FATAL] Uncaught exception:", err);
});
process.on("unhandledRejection", (reason) => {
  console.error("[FATAL] Unhandled rejection:", reason);
});

const app = express();
// Cloud Run sets PORT=8080; fallback to 5000 for local dev
const PORT = parseInt(process.env.PORT || "5000", 10);

console.log(`[Startup] NODE_ENV: ${process.env.NODE_ENV}`);
console.log(`[Startup] PORT: ${PORT}`);

app.set("trust proxy", true);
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

// Root endpoint for health checks - simplified for fast response
app.get("/", (req, res, next) => {
  const acceptHeader = req.get("Accept") || "";

  // Respond immediately for health checks and non-HTML requests
  if (!acceptHeader.includes("text/html")) {
    return res.status(200).json({ status: "ok", service: "PatentHunt.AI" });
  }
  next();
});

// 3. DATABASE INITIALIZATION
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

// 4. BACKGROUND TASKS (Non-blocking, runs after server is listening)
function runBackgroundTasks() {
  setImmediate(async () => {
    try {
      await initializeDatabase();
      await seedProfiles();
      await seedIndustries();
      await resumeStuckBatchJobs();
      log("Background tasks completed");
    } catch (error) {
      console.error("Background task error:", error);
    }
  });
}

// 5. MAIN SERVER STARTUP — uses top-level await (ESM) so Node.js keeps the module alive
const httpServer = createServer(app);

// Register API routes
await registerRoutes(app);
log("API routes registered");

// Setup static files / Vite
if (process.env.NODE_ENV === "production") {
  serveStatic(app);
  log("Static files middleware ready");
} else {
  await setupVite(app, httpServer);
  log("Vite dev server ready");
}

// Final Error Handler (must be last middleware)
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  res.status(err.status || 500).json({ message: err.message || "Internal Server Error" });
});

// Catch server-level errors (e.g. EADDRINUSE)
httpServer.on("error", (err) => {
  console.error("[FATAL] HTTP server error:", err);
  process.exit(1);
});

// Start listening — this keeps the event loop (and process) alive
httpServer.listen(PORT, "0.0.0.0", () => {
  log(`Server listening on port ${PORT}`);

  // Run heavy background operations AFTER server is listening
  runBackgroundTasks();
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("[Shutdown] SIGTERM received, closing server...");
  httpServer.close(() => process.exit(0));
});
process.on("SIGINT", () => {
  console.log("[Shutdown] SIGINT received, closing server...");
  httpServer.close(() => process.exit(0));
});

console.log(`[Startup] Server initialization complete`);
