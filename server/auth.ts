import session from "express-session";
import connectPg from "connect-pg-simple";
import MemoryStore from "memorystore";
import type { Request, Response, NextFunction, RequestHandler } from "express";
import bcrypt from "bcryptjs";
import { storage } from "./storage";

// Validate environment at runtime, not import time (for Cloud Run compatibility)
function validateEnvironment() {
  if (!process.env.SESSION_SECRET) {
    console.error("WARNING: SESSION_SECRET not set, using fallback for development");
    process.env.SESSION_SECRET = "dev-fallback-secret-change-in-production";
  }
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is required");
  }
}

// Session store singleton - lazy initialized
let sessionMiddleware: ReturnType<typeof session> | null = null;

export function getSession() {
  if (sessionMiddleware) {
    return sessionMiddleware;
  }

  validateEnvironment();

  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week

  // Use memory store as fallback for faster startup, switch to PG in production
  let sessionStore: session.Store;

  if (process.env.NODE_ENV === "production" && process.env.DATABASE_URL) {
    try {
      const pgStore = connectPg(session);
      sessionStore = new pgStore({
        conString: process.env.DATABASE_URL,
        createTableIfMissing: true, // Auto-create if missing
        ttl: sessionTtl,
        tableName: "sessions",
        errorLog: (error: Error) => {
          console.error("Session store error:", error.message);
        },
      });
      console.log("✅ Using PostgreSQL session store");
    } catch (error) {
      console.error("Failed to initialize PG session store, falling back to memory:", error);
      const MemStore = MemoryStore(session);
      sessionStore = new MemStore({ checkPeriod: 86400000 });
    }
  } else {
    // Use memory store for development (faster startup)
    const MemStore = MemoryStore(session);
    sessionStore = new MemStore({ checkPeriod: 86400000 });
    console.log("✅ Using memory session store (development)");
  }

  sessionMiddleware = session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: sessionTtl,
      sameSite: "lax",
    },
  });

  return sessionMiddleware;
}

export const isAuthenticated: RequestHandler = (req, res, next) => {
  if (req.session && (req.session as any).userId) {
    return next();
  }
  return res.status(401).json({ message: "Unauthorized" });
};

// Simple admin token storage (in-memory for MVP)
const adminTokens = new Set<string>();

export function storeAdminToken(token: string) {
  adminTokens.add(token);
}

export const isAdmin: RequestHandler = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  const token = authHeader.substring(7); // Remove 'Bearer ' prefix
  
  if (adminTokens.has(token)) {
    return next();
  }
  
  return res.status(401).json({ message: "Unauthorized" });
};

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
