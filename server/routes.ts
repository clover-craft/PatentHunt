import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { patentGenerationRequestSchema, savedPatentSchema } from "@shared/schema";
import { generatePatentIdeas } from "./openai";
import { randomUUID } from "crypto";

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/generate", async (req, res) => {
    try {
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

      await storage.savePatent(savedPatent);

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

  app.get("/api/patents", async (req, res) => {
    try {
      const patents = await storage.getPatents();
      res.json(patents);
    } catch (error) {
      console.error("Error in /api/patents:", error);
      res.status(500).json({ error: "Failed to fetch patents" });
    }
  });

  app.get("/api/patents/:id", async (req, res) => {
    try {
      const patent = await storage.getPatentById(req.params.id);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }
      res.json(patent);
    } catch (error) {
      console.error("Error in /api/patents/:id:", error);
      res.status(500).json({ error: "Failed to fetch patent" });
    }
  });

  app.post("/api/patents/save", async (req, res) => {
    try {
      const validatedData = savedPatentSchema.parse(req.body);
      const savedPatent = await storage.savePatent(validatedData);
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
