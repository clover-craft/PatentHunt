import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  patentGenerationRequestSchema, 
  savedPatentSchema, 
  insertUserSchema,
  insertInventorProfileSchema,
  updateInventorProfileSchema,
} from "@shared/schema";
import { generatePatentIdeas } from "./openai";
import { randomUUID } from "crypto";
import { getSession, isAuthenticated, hashPassword, verifyPassword } from "./auth";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Session middleware
  app.use(getSession());

  // Auth routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { username, password } = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        res.status(400).json({ error: "Username already exists" });
        return;
      }

      // Hash password and create user
      const hashedPassword = await hashPassword(password);
      const user = await storage.createUser({ username, password: hashedPassword });

      // Set session
      (req.session as any).userId = user.id;

      res.json({ id: user.id, username: user.username });
    } catch (error) {
      console.error("Error in /api/auth/signup:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0].message });
      } else if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to create account" });
      }
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = insertUserSchema.parse(req.body);
      
      // Find user
      const user = await storage.getUserByUsername(username);
      if (!user) {
        res.status(401).json({ error: "Invalid username or password" });
        return;
      }

      // Verify password
      const isValid = await verifyPassword(password, user.password);
      if (!isValid) {
        res.status(401).json({ error: "Invalid username or password" });
        return;
      }

      // Set session
      (req.session as any).userId = user.id;

      res.json({ id: user.id, username: user.username });
    } catch (error) {
      console.error("Error in /api/auth/login:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0].message });
      } else if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to log in" });
      }
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("Error destroying session:", err);
        res.status(500).json({ error: "Failed to log out" });
        return;
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get("/api/auth/user", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }
      res.json({ id: user.id, username: user.username });
    } catch (error) {
      console.error("Error in /api/auth/user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  // Inventor Profile routes
  app.get("/api/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const profile = await storage.getInventorProfile(userId);
      
      if (!profile) {
        res.status(404).json({ error: "Profile not found" });
        return;
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error in /api/profile:", error);
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  app.post("/api/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      
      // Check if profile already exists
      const existingProfile = await storage.getInventorProfile(userId);
      if (existingProfile) {
        res.status(400).json({ error: "Profile already exists. Use PUT to update." });
        return;
      }
      
      const validatedData = insertInventorProfileSchema.parse(req.body);
      const profile = await storage.createInventorProfile(validatedData, userId);
      
      res.status(201).json(profile);
    } catch (error) {
      console.error("Error in /api/profile POST:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0].message });
      } else if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to create profile" });
      }
    }
  });

  app.put("/api/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const validatedData = updateInventorProfileSchema.parse(req.body);
      
      const profile = await storage.updateInventorProfile(validatedData, userId);
      
      if (!profile) {
        res.status(404).json({ error: "Profile not found" });
        return;
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error in /api/profile PUT:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0].message });
      } else if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to update profile" });
      }
    }
  });

  // Batch jobs routes
  app.get("/api/batch-jobs", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const jobs = await storage.getBatchJobs(userId);
      res.json(jobs);
    } catch (error) {
      console.error("Error in /api/batch-jobs:", error);
      res.status(500).json({ error: "Failed to fetch batch jobs" });
    }
  });

  // Protected patent routes
  app.post("/api/generate", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const validatedData = patentGenerationRequestSchema.parse(req.body);
      
      const ideas = await generatePatentIdeas(
        validatedData.industry,
        validatedData.subdomain,
        validatedData.problem,
        validatedData.numIdeas
      );

      const savedPatent = {
        id: randomUUID(),
        generatedAt: new Date().toISOString(),
        request: validatedData,
        ideas,
      };

      await storage.savePatent(savedPatent, userId);

      res.json({ ideas });
    } catch (error) {
      console.error("Error in /api/generate:", error);
      if (error instanceof Error) {
        res.status(400).json({ 
          error: error.message || "Failed to generate patent ideas" 
        });
      } else {
        res.status(500).json({ 
          error: "An unexpected error occurred" 
        });
      }
    }
  });

  app.get("/api/patents", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const patents = await storage.getPatents(userId);
      res.json(patents);
    } catch (error) {
      console.error("Error in /api/patents:", error);
      res.status(500).json({ error: "Failed to fetch patents" });
    }
  });

  // Generate share token for a patent (protected)
  app.post("/api/patents/:id/share", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const patent = await storage.getPatentById(req.params.id);
      
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Verify ownership: check if the patent belongs to the requesting user
      const userPatents = await storage.getPatents(userId);
      const isOwner = userPatents.some(p => p.id === req.params.id);
      
      if (!isOwner) {
        res.status(403).json({ error: "You don't have permission to share this patent" });
        return;
      }

      // If patent already has a share token, return it
      if (patent.shareToken) {
        res.json({ shareToken: patent.shareToken });
        return;
      }

      // Generate new share token
      const shareToken = await storage.generateShareToken(req.params.id);
      res.json({ shareToken });
    } catch (error) {
      console.error("Error in /api/patents/:id/share:", error);
      res.status(500).json({ error: "Failed to generate share link" });
    }
  });

  // Get patent by share token (public)
  app.get("/api/patents/shared/:shareToken", async (req, res) => {
    try {
      const patent = await storage.getPatentByShareToken(req.params.shareToken);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }
      res.json(patent);
    } catch (error) {
      console.error("Error in /api/patents/shared/:shareToken:", error);
      res.status(500).json({ error: "Failed to fetch patent" });
    }
  });

  // Get patent by ID (protected - only for owner)
  app.get("/api/patents/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const patent = await storage.getPatentById(req.params.id);
      
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Verify ownership: check if the patent belongs to the requesting user
      const userPatents = await storage.getPatents(userId);
      const isOwner = userPatents.some(p => p.id === req.params.id);
      
      if (!isOwner) {
        res.status(403).json({ error: "You don't have permission to access this patent" });
        return;
      }

      res.json(patent);
    } catch (error) {
      console.error("Error in /api/patents/:id:", error);
      res.status(500).json({ error: "Failed to fetch patent" });
    }
  });

  app.post("/api/patents/save", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const validatedData = savedPatentSchema.parse(req.body);
      const savedPatent = await storage.savePatent(validatedData, userId);
      res.json(savedPatent);
    } catch (error) {
      console.error("Error in /api/patents/save:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to save patent" });
      }
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
