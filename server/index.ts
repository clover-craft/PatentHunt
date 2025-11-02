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
  // Create HTTP server immediately
  const server = await registerRoutes(app);

  // CRITICAL FOR DEPLOYMENT: Start listening IMMEDIATELY
  // This ensures health check endpoint (registered at line 44) responds fast
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, async () => {
    log(`serving on port ${port}`);
    
    try {
      // Now that server is listening and health checks work,
      // set up remaining routes and expensive operations in background
      
      // Setup Vite/static file serving
      if (app.get("env") === "development") {
        await setupVite(app, server);
        log("Vite dev server ready");
      } else {
        serveStatic(app);
        log("Static file serving ready");
      }
      
      // Error handler middleware (register after routes)
      app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
        const status = err.status || err.statusCode || 500;
        const message = err.message || "Internal Server Error";
        res.status(status).json({ message });
        console.error("Error:", err);
      });
      
      // Run expensive database operations in background
      await Promise.all([
        initializeDatabase().then(() => {
          log("Database initialization complete");
        }),
        (async () => {
          try {
            log("Initializing batch job recovery system...");
            await resumeStuckBatchJobs();
            log("Batch job recovery complete");
          } catch (error) {
            console.error("Error resuming stuck batch jobs:", error);
          }
        })()
      ]);
      
      log("Server fully initialized and ready");
    } catch (error) {
      console.error("Error during background initialization:", error);
      // Don't exit - server is already running and health checks work
    }
  });
})().catch((error) => {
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
