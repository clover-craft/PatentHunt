import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  patentGenerationRequestSchema, 
  savedPatentSchema, 
  insertUserSchema,
  insertInventorProfileSchema,
  updateInventorProfileSchema,
  insertBatchJobSchema,
  insertFeedbackSchema,
} from "@shared/schema";
import { generatePatentIdeas, searchPriorArt, analyzeLinkedInProfile } from "./openai";
import { fetchLinkedInProfile } from "./linkedin";
import { randomUUID } from "crypto";
import { getSession, isAuthenticated, hashPassword, verifyPassword } from "./auth";
import { z } from "zod";
import type { BatchQuery } from "@shared/schema";

// Background batch job processing
async function processBatchJob(batchJobId: string, userId: string, queries: BatchQuery[], resuming: boolean = false) {
  try {
    // Get current progress - always check actual saved patents for idempotency
    let completed = 0;
    
    if (resuming) {
      // Get actual count of saved patents for this batch job (source of truth)
      const savedPatents = await storage.getBatchJobPatents(batchJobId);
      completed = savedPatents.length;
      console.log(`[Batch ${batchJobId}] Resuming from ${completed}/${queries.length} completed (verified from saved patents)`);
      
      // Update status to processing if it was stuck in failed
      await storage.updateBatchJobProgress(batchJobId, completed, "processing");
    } else {
      console.log(`[Batch ${batchJobId}] Starting processing of ${queries.length} queries`);
      // Set to processing and start from 0
      await storage.updateBatchJobProgress(batchJobId, 0, "processing");
    }
    
    // Process each query sequentially, skipping already completed ones
    for (let i = completed; i < queries.length; i++) {
      const query = queries[i];
      try {
        console.log(`[Batch ${batchJobId}] Processing ${i + 1}/${queries.length}: ${query.industry} - ${query.subdomain}`);
        
        // Generate patent ideas
        const ideas = await generatePatentIdeas(
          query.industry,
          query.subdomain,
          query.problem,
          query.numIdeas || 5
        );
        
        // Save patent
        const savedPatent = {
          id: randomUUID(),
          generatedAt: new Date().toISOString(),
          request: query,
          ideas,
          batchJobId,
        };
        
        await storage.savePatent(savedPatent, userId, batchJobId);
        
        completed++;
        
        // Update progress
        await storage.updateBatchJobProgress(batchJobId, completed);
        
        console.log(`[Batch ${batchJobId}] Completed ${completed}/${queries.length}`);
      } catch (error) {
        console.error(`[Batch ${batchJobId}] Error processing query:`, error);
        // Continue with next query even if one fails
      }
    }
    
    // Mark as completed
    await storage.updateBatchJobProgress(batchJobId, completed, "completed");
    console.log(`[Batch ${batchJobId}] Finished! Processed ${completed}/${queries.length} queries`);
  } catch (error) {
    console.error(`[Batch ${batchJobId}] Fatal error:`, error);
    // On fatal error, preserve progress by checking saved patents
    try {
      const savedPatents = await storage.getBatchJobPatents(batchJobId);
      await storage.updateBatchJobProgress(batchJobId, savedPatents.length, "failed");
    } catch (progressError) {
      console.error(`[Batch ${batchJobId}] Error updating progress on failure:`, progressError);
      await storage.updateBatchJobProgress(batchJobId, 0, "failed");
    }
  }
}

// Resume stuck batch jobs on server startup
export async function resumeStuckBatchJobs() {
  try {
    console.log("Checking for stuck batch jobs...");
    const userId = "default-user";
    const allJobs = await storage.getBatchJobs(userId);
    
    // Find jobs that are stuck in "processing" or "failed" status with incomplete work
    const stuckJobs = allJobs.filter(job => {
      if (job.status === "processing") return true;
      if (job.status === "failed" && job.completedJobs < job.totalJobs) return true;
      return false;
    });
    
    if (stuckJobs.length === 0) {
      console.log("No stuck batch jobs found");
      return;
    }
    
    console.log(`Found ${stuckJobs.length} stuck batch job(s), resuming...`);
    
    for (const job of stuckJobs) {
      console.log(`Resuming batch job ${job.id} (status: ${job.status}): ${job.name}`);
      // Resume processing from where it left off
      processBatchJob(job.id, userId, job.queries, true).catch((error: Error) => {
        console.error(`Error resuming batch job ${job.id}:`, error);
      });
    }
  } catch (error) {
    console.error("Error checking for stuck batch jobs:", error);
  }
}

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

  // Inventor Profile routes (support multiple profiles per user)
  
  // Get all profiles for user
  app.get("/api/inventor-profiles", async (req, res) => {
    try {
      const userId = (req.session as any).userId || "default-user";
      const profiles = await storage.getInventorProfiles(userId);
      res.json(profiles);
    } catch (error) {
      console.error("Error in /api/inventor-profiles:", error);
      res.status(500).json({ error: "Failed to fetch profiles" });
    }
  });

  // Get default profile
  app.get("/api/inventor-profiles/default", async (req, res) => {
    try {
      const userId = (req.session as any).userId || "default-user";
      const profile = await storage.getDefaultInventorProfile(userId);
      
      if (!profile) {
        res.status(404).json({ error: "No default profile found" });
        return;
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error in /api/inventor-profiles/default:", error);
      res.status(500).json({ error: "Failed to fetch default profile" });
    }
  });

  // Get specific profile by ID
  app.get("/api/inventor-profiles/:id", async (req, res) => {
    try {
      const userId = (req.session as any).userId || "default-user";
      const profile = await storage.getInventorProfileById(req.params.id, userId);
      
      if (!profile) {
        res.status(404).json({ error: "Profile not found" });
        return;
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error in /api/inventor-profiles/:id:", error);
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  // Create new profile
  app.post("/api/inventor-profiles", async (req, res) => {
    try {
      const userId = (req.session as any).userId || "default-user";
      const validatedData = insertInventorProfileSchema.parse(req.body);
      const profile = await storage.createInventorProfile(validatedData, userId);
      
      res.status(201).json(profile);
    } catch (error) {
      console.error("Error in POST /api/inventor-profiles:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0].message });
      } else if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to create profile" });
      }
    }
  });

  // Update profile
  app.patch("/api/inventor-profiles/:id", async (req, res) => {
    try {
      const userId = (req.session as any).userId || "default-user";
      const validatedData = updateInventorProfileSchema.parse(req.body);
      const profile = await storage.updateInventorProfile(req.params.id, validatedData, userId);
      
      if (!profile) {
        res.status(404).json({ error: "Profile not found" });
        return;
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error in PATCH /api/inventor-profiles/:id:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0].message });
      } else {
        res.status(500).json({ error: "Failed to update profile" });
      }
    }
  });

  // Delete profile
  app.delete("/api/inventor-profiles/:id", async (req, res) => {
    try {
      const userId = (req.session as any).userId || "default-user";
      await storage.deleteInventorProfile(req.params.id, userId);
      res.status(204).send();
    } catch (error) {
      console.error("Error in DELETE /api/inventor-profiles/:id:", error);
      res.status(500).json({ error: "Failed to delete profile" });
    }
  });

  // Set default profile
  app.post("/api/inventor-profiles/:id/set-default", async (req, res) => {
    try {
      const userId = (req.session as any).userId || "default-user";
      await storage.setDefaultProfile(req.params.id, userId);
      res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error in POST /api/inventor-profiles/:id/set-default:", error);
      res.status(500).json({ error: "Failed to set default profile" });
    }
  });

  // Batch jobs routes
  app.get("/api/batch-jobs", async (req, res) => {
    try {
      // Use default user ID for PasswordGate mode
      const userId = "default-user";
      const jobs = await storage.getBatchJobs(userId);
      res.json(jobs);
    } catch (error) {
      console.error("Error in /api/batch-jobs:", error);
      res.status(500).json({ error: "Failed to fetch batch jobs" });
    }
  });

  app.post("/api/batch-jobs", async (req, res) => {
    try {
      const validatedData = insertBatchJobSchema.parse(req.body);
      
      // Use default user ID for PasswordGate mode
      const userId = "default-user";
      const batchJob = await storage.createBatchJob(validatedData, userId);
      
      // Start processing in background
      processBatchJob(batchJob.id, userId, validatedData.queries).catch((error: Error) => {
        console.error(`Error processing batch job ${batchJob.id}:`, error);
      });
      
      res.status(201).json(batchJob);
    } catch (error) {
      console.error("Error in /api/batch-jobs POST:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0].message });
      } else if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to create batch job" });
      }
    }
  });

  // Protected patent routes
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

      // Use default user ID for PasswordGate mode
      const userId = "default-user";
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

  app.get("/api/patents", async (req, res) => {
    try {
      // Get all patents (no user filtering since auth is disabled)
      const patents = await storage.getPatents();
      res.json(patents);
    } catch (error) {
      console.error("Error in /api/patents:", error);
      res.status(500).json({ error: "Failed to fetch patents" });
    }
  });

  // Generate share token for a patent
  app.post("/api/patents/:id/share", async (req, res) => {
    try {
      const patent = await storage.getPatentById(req.params.id);
      
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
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

  // Get patent by ID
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

  // Search prior art for a specific patent idea
  app.post("/api/patents/:patentId/ideas/:ideaId/prior-art", async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      
      // Get the patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Find the specific idea
      const idea = patent.ideas.find(i => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Patent idea not found" });
        return;
      }

      // Search for prior art
      const priorArtResult = await searchPriorArt(idea.title, idea.solution, idea.claims);

      // Update the patent idea with prior art results
      await storage.updatePatentIdea(patentId, ideaId, { priorArt: priorArtResult });

      res.json(priorArtResult);
    } catch (error) {
      console.error("Error in /api/patents/:patentId/ideas/:ideaId/prior-art:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to search prior art" });
      }
    }
  });

  // Generate USPTO provisional patent documents
  app.post("/api/patents/:patentId/ideas/:ideaId/generate-uspto", async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const { profileId } = req.body; // Get selected profile ID from request body
      const userId = (req.session as any).userId || "default-user";
      
      // Get the patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Find the specific idea
      const idea = patent.ideas.find(i => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Patent idea not found" });
        return;
      }

      // Get inventor profile - either specified profile or default
      let inventorProfile;
      if (profileId) {
        inventorProfile = await storage.getInventorProfileById(profileId, userId);
      } else {
        inventorProfile = await storage.getDefaultInventorProfile(userId);
      }
      
      if (!inventorProfile) {
        res.status(400).json({ error: "Inventor profile required. Please set up your profile first." });
        return;
      }

      // Dynamic imports
      const { generateUSPTOContent } = await import("./openai");
      const { generateSingleUSPTOPDF } = await import("./uspto-single-pdf");

      // Generate USPTO content with AI
      const usptoContent = await generateUSPTOContent(
        idea.title,
        idea.problem,
        idea.solution,
        idea.marketOpportunity,
        idea.claims,
        idea.priorArtGaps,
        patent.request.industry,
        patent.request.subdomain
      );

      const today = new Date().toLocaleDateString("en-US");

      // Generate single clean USPTO PDF
      const usptoPDF = generateSingleUSPTOPDF(idea.title, inventorProfile, usptoContent, today);

      // Create clean filename from title (remove special chars, limit length)
      const cleanTitle = idea.title
        .replace(/[^a-zA-Z0-9\s]/g, '')
        .split(' ')
        .slice(0, 5)
        .join('_');
      
      const filename = `${cleanTitle}_USPTO_Provisional.pdf`;

      // Get PDF as buffer
      const pdfBuffer = Buffer.from(usptoPDF.output('arraybuffer'));

      // Send single PDF file
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(pdfBuffer);

    } catch (error) {
      console.error("Error in /api/patents/:patentId/ideas/:ideaId/generate-uspto:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to generate USPTO documents" });
      }
    }
  });

  // Generate USPTO documents with modular 5-document system (with auto-generation)
  app.post("/api/patents/:patentId/ideas/:ideaId/generate-uspto-docs", async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const { profileId, format = "individual", documents } = req.body;
      const userId = (req.session as any).userId || "default-user";
      
      // Validate format
      if (!["individual", "combined", "both"].includes(format)) {
        res.status(400).json({ error: "Invalid format. Must be 'individual', 'combined', or 'both'" });
        return;
      }
      
      // Get the patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Find the specific idea
      let idea = patent.ideas.find(i => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Patent idea not found" });
        return;
      }
      
      // Auto-generate USPTO documents configuration if it doesn't exist
      if (!idea.usptoDocuments) {
        console.log(`Auto-generating USPTO documents configuration for idea ${ideaId}`);
        
        const { generateUSPTODocumentsConfig } = await import("./openai");
        
        const usptoConfig = await generateUSPTODocumentsConfig(
          idea.title,
          idea.problem,
          idea.solution,
          idea.marketOpportunity,
          idea.claims,
          idea.priorArtGaps,
          patent.request.industry,
          patent.request.subdomain
        );
        
        // Save the generated configuration to the patent idea
        await storage.updatePatentIdea(patentId, ideaId, {
          usptoDocuments: usptoConfig
        });
        
        // Refresh the idea with the updated configuration
        const updatedPatent = await storage.getPatentById(patentId);
        idea = updatedPatent!.ideas.find(i => i.id === ideaId)!;
        
        console.log(`Successfully generated and saved USPTO documents configuration`);
      }

      // Get inventor profile
      let inventorProfile;
      if (profileId) {
        inventorProfile = await storage.getInventorProfileById(profileId, userId);
      } else {
        inventorProfile = await storage.getDefaultInventorProfile(userId);
      }
      
      if (!inventorProfile) {
        res.status(400).json({ error: "Inventor profile required. Please set up your profile first." });
        return;
      }

      // Generate USPTO documents using the modular system
      const { USPTODocumentsGenerator } = await import("./generators/uspto-documents-generator");
      
      const generator = new USPTODocumentsGenerator({
        patentIdea: idea,
        inventor: inventorProfile,
        filingDate: new Date(),
        format,
        documents,
      });
      
      const result = await generator.generate();
      
      // Handle different output formats
      if (format === "combined" && result.combined) {
        // Send single combined PDF
        const filename = USPTODocumentsGenerator.generateFilename(idea.title, format, "pdf");
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        res.send(result.combined.buffer);
      } else if (result.zip) {
        // Send ZIP file (individual or both)
        const filename = USPTODocumentsGenerator.generateFilename(idea.title, format, "zip");
        res.setHeader("Content-Type", "application/zip");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        res.send(result.zip);
      } else {
        res.status(500).json({ error: "Failed to generate documents" });
      }

    } catch (error) {
      console.error("Error in /api/patents/:patentId/ideas/:ideaId/generate-uspto-docs:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to generate USPTO documents" });
      }
    }
  });

  // AI Chat Assistant endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages } = req.body;
      
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: "Messages array is required" });
        return;
      }

      // Dynamic import of OpenAI chat function
      const { chatWithAssistant } = await import("./openai");
      
      const response = await chatWithAssistant(messages);
      
      res.json({ message: response });
    } catch (error) {
      console.error("Error in /api/chat:", error);
      res.status(500).json({ error: "Failed to get response from AI assistant" });
    }
  });

  // Feedback endpoints
  
  // Submit feedback
  app.post("/api/feedback", async (req, res) => {
    try {
      const validatedData = insertFeedbackSchema.parse(req.body);
      const feedback = await storage.createFeedback(validatedData);
      res.json(feedback);
    } catch (error) {
      console.error("Error in POST /api/feedback:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid feedback data", details: error.errors });
        return;
      }
      res.status(500).json({ error: "Failed to submit feedback" });
    }
  });

  // Get all feedback (admin only)
  app.get("/api/feedback", async (req, res) => {
    try {
      const feedbackList = await storage.getAllFeedback();
      res.json(feedbackList);
    } catch (error) {
      console.error("Error in GET /api/feedback:", error);
      res.status(500).json({ error: "Failed to retrieve feedback" });
    }
  });

  // Get feedback for specific patent idea
  app.get("/api/feedback/:patentId/:ideaId", async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const feedbackList = await storage.getFeedbackByPatentIdea(patentId, ideaId);
      res.json(feedbackList);
    } catch (error) {
      console.error("Error in GET /api/feedback/:patentId/:ideaId:", error);
      res.status(500).json({ error: "Failed to retrieve feedback" });
    }
  });

  // Update feedback status
  app.patch("/api/feedback/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { reviewed } = req.body;
      
      if (typeof reviewed !== "boolean") {
        res.status(400).json({ error: "reviewed field must be a boolean" });
        return;
      }
      
      await storage.updateFeedbackStatus(id, reviewed);
      res.json({ success: true });
    } catch (error) {
      console.error("Error in PATCH /api/feedback/:id:", error);
      res.status(500).json({ error: "Failed to update feedback status" });
    }
  });

  // Industry summary download endpoint
  app.get("/api/industry-summary/:industry", isAuthenticated, async (req, res) => {
    try {
      const { industry } = req.params;
      const userId = (req.session as any).userId;
      
      // Get all patents for this user
      const allPatents = await storage.getPatents(userId);
      
      // Filter patents by industry
      const industryPatents = allPatents.filter(p => p.request.industry === industry);
      
      if (industryPatents.length === 0) {
        res.status(404).json({ error: "No patents found for this industry" });
        return;
      }
      
      // Helper function to parse market value with M/B/K suffixes
      const parseMarketValue = (marketValue: string): number => {
        const cleanValue = marketValue.replace(/[$,]/g, '').trim();
        const match = cleanValue.match(/^([\d.]+)\s*([MBK])?/i);
        
        if (!match) return 0;
        
        const num = parseFloat(match[1]) || 0;
        const suffix = (match[2] || '').toUpperCase();
        
        if (suffix === 'B') return num * 1000; // Billions to millions
        if (suffix === 'M') return num; // Already in millions
        if (suffix === 'K') return num / 1000; // Thousands to millions
        return num; // Assume millions if no suffix
      };
      
      // Calculate aggregate metrics
      const ideas = industryPatents.flatMap(p => p.ideas);
      const totalIdeas = ideas.length;
      
      const avgNovelty = ideas.reduce((sum, i) => sum + i.scores.novelty, 0) / totalIdeas;
      const avgDefensibility = ideas.reduce((sum, i) => sum + i.scores.defensibility, 0) / totalIdeas;
      const avgSpeedToClaim = ideas.reduce((sum, i) => sum + (i.scores.speedToClaim || 5), 0) / totalIdeas;
      
      const totalMarketValue = ideas.reduce((sum, i) => {
        return sum + parseMarketValue(i.scores.marketValue);
      }, 0);
      
      // Generate PDF using jsPDF
      const { generateIndustrySummaryPDF } = await import("./industry-summary-pdf");
      
      const pdfBuffer = await generateIndustrySummaryPDF({
        industry,
        patents: industryPatents,
        totalIdeas,
        avgNovelty: avgNovelty.toFixed(1),
        avgDefensibility: avgDefensibility.toFixed(1),
        avgSpeedToClaim: avgSpeedToClaim.toFixed(1),
        totalMarketValue,
      });
      
      // Send PDF
      const filename = `${industry.replace(/[^a-zA-Z0-9]/g, '_')}_Portfolio_Summary.pdf`;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(pdfBuffer);
      
    } catch (error) {
      console.error("Error in /api/industry-summary/:industry:", error);
      res.status(500).json({ error: "Failed to generate industry summary" });
    }
  });

  // LinkedIn Profile Analysis endpoint
  app.post("/api/linkedin/analyze", isAuthenticated, async (req, res) => {
    try {
      const { linkedinUrl } = req.body;
      
      if (!linkedinUrl || typeof linkedinUrl !== 'string') {
        res.status(400).json({ error: "LinkedIn URL is required" });
        return;
      }
      
      // Fetch LinkedIn profile data
      const profileData = await fetchLinkedInProfile(linkedinUrl);
      
      // Analyze profile to extract industry problems
      const analysis = await analyzeLinkedInProfile(profileData);
      
      res.json({
        profileData,
        analysis,
      });
      
    } catch (error: any) {
      console.error("Error in /api/linkedin/analyze:", error);
      res.status(500).json({ error: error.message || "Failed to analyze LinkedIn profile" });
    }
  });
  
  // LinkedIn to Patent Generation endpoint
  app.post("/api/linkedin/generate-patents", isAuthenticated, async (req, res) => {
    try {
      const { linkedinUrl, numIdeas = 5 } = req.body;
      const userId = (req.session as any).userId;
      
      if (!linkedinUrl || typeof linkedinUrl !== 'string') {
        res.status(400).json({ error: "LinkedIn URL is required" });
        return;
      }
      
      if (numIdeas < 1 || numIdeas > 5) {
        res.status(400).json({ error: "numIdeas must be between 1 and 5" });
        return;
      }
      
      // Fetch LinkedIn profile data
      const profileData = await fetchLinkedInProfile(linkedinUrl);
      
      // Analyze profile to extract industry problems
      const analysis = await analyzeLinkedInProfile(profileData);
      
      // Generate patent ideas based on analysis
      const ideas = await generatePatentIdeas(
        analysis.industry,
        analysis.subdomain,
        analysis.problem,
        numIdeas
      );
      
      // Save patent with LinkedIn source data
      const savedPatent = {
        id: randomUUID(),
        generatedAt: new Date().toISOString(),
        request: {
          industry: analysis.industry,
          subdomain: analysis.subdomain,
          problem: analysis.problem,
          numIdeas,
        },
        ideas,
        linkedinUrl,
        linkedinProfileData: profileData,
      };
      
      await storage.savePatent(savedPatent, userId);
      
      res.json({
        patent: savedPatent,
        analysis: analysis.analysis,
        profileSummary: {
          name: profileData.fullName,
          headline: profileData.headline,
          experience: profileData.experiences.length,
        }
      });
      
    } catch (error: any) {
      console.error("Error in /api/linkedin/generate-patents:", error);
      res.status(500).json({ error: error.message || "Failed to generate patents from LinkedIn profile" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
