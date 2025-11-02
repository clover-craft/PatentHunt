import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes, resumeStuckBatchJobs } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "./auth";

async function initializeDatabase() {
  try {
    // Ensure default user exists for PasswordGate mode
    // Note: This user is only needed to satisfy foreign key constraints in inventor_profiles
    // The password is never used since authentication is handled by PasswordGate frontend
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, "default-user"));
    
    if (!existingUser) {
      log("Creating default user for PasswordGate mode...");
      // Use a valid bcrypt hash to satisfy schema requirements
      // The actual password value doesn't matter as it's never authenticated against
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
  } catch (error) {
    console.error("Error initializing database:", error);
    // Don't throw - allow app to continue, error will surface when profile is created
  }
}

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Health check endpoint for deployment - must be first
app.get("/", (_req, res) => {
  res.status(200).json({ status: "ok", service: "patenthunt.ai" });
});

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

(async () => {
  // Register routes first (lightweight operation)
  const server = await registerRoutes(app);

  // Error handler middleware
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    // Log error but don't throw - prevents server crash
    console.error("Error:", err);
  });

  // Setup Vite/static file serving (register all routes)
  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // CRITICAL: Start listening BEFORE expensive operations
  // This ensures health check endpoint responds immediately during deployment
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
    
    // Run expensive startup operations AFTER server is listening
    // This allows health checks to pass while initialization happens in background
    Promise.all([
      // Initialize database (ensure default user exists)
      initializeDatabase().then(() => {
        log("Database initialization complete");
      }),
      
      // Resume any stuck batch jobs from server restarts
      (async () => {
        try {
          log("Initializing batch job recovery system...");
          await resumeStuckBatchJobs();
          log("Batch job recovery complete");
        } catch (error) {
          console.error("Error resuming stuck batch jobs:", error);
        }
      })()
    ]).catch((error) => {
      console.error("Error during background initialization:", error);
      // Don't exit - server is already running
    });
  });
})().catch((error) => {
  // Catch any errors in the async initialization to prevent exit
  console.error("Fatal error during server initialization:", error);
  process.exit(1);
});

// Keep the process alive and handle errors gracefully
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit - keep server running
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  // Don't exit - keep server running
});
