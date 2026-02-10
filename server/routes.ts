import type { Express } from "express";
import { storage } from "./storage";
import {
  patentGenerationRequestSchema,
  savedPatentSchema,
  insertUserSchema,
  insertInventorProfileSchema,
  updateInventorProfileSchema,
  insertBatchJobSchema,
  insertFeedbackSchema,
  insertExpertApplicationSchema,
  insertExpertProfileSchema,
  updateExpertProfileSchema,
  type PatentClaim,
} from "@shared/schema";

// Helper to convert claims object {method, device, system} to string array
function claimsToArray(claims: PatentClaim | undefined): string[] {
  if (!claims) return [];
  const arr: string[] = [];
  if (claims.method) arr.push(`Method Claim: ${claims.method}`);
  if (claims.device) arr.push(`Device Claim: ${claims.device}`);
  if (claims.system) arr.push(`System Claim: ${claims.system}`);
  return arr;
}
import { generatePatentIdeas, searchPriorArt as searchPriorArtBasic, generateVagueJobDescription } from "./openai";
import { searchPriorArt as searchPriorArtEnhanced, type PriorArtSearchParams } from "./prior-art/search-engine";
import { generateIDS, generateIDSFormText, generateIDSCSV, validateIDS, type InventorProfile as IDSInventorProfile } from "./prior-art/ids-generator";
import { buildCitationChain, buildCitationGraph } from "./prior-art/citation-analysis";
import { randomUUID } from "crypto";
import { getSession, isAuthenticated, isAdmin, storeAdminToken, hashPassword, verifyPassword } from "./auth";
import { z } from "zod";
import type { BatchQuery } from "@shared/schema";
import { seedProfiles } from "./seed-profiles";
import { processPatentForJobBoard } from "./jobBoardAutomation";
import { sendEmail, createApplicationReceivedEmail, createApplicationStatusEmail } from "./emailService";
import { visitorPatentLimiter } from "./rateLimiter";
import { runBackfillElaborations, getBackfillProgress, stopBackfill } from "./perplexity";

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
      // Check if job has been cancelled
      const currentJob = await storage.getBatchJobById(batchJobId);
      if (currentJob && currentJob.status === "cancelled") {
        console.log(`[Batch ${batchJobId}] Job cancelled by user. Stopping processing at ${completed}/${queries.length}`);
        return;
      }
      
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
          userId,
          generatedAt: new Date().toISOString(),
          request: query,
          ideas,
          batchJobId,
        };
        
        await storage.savePatent(savedPatent, userId, batchJobId);
        
        completed++;
        
        // Check for cancellation immediately after saving (shrink race window)
        const jobAfterSave = await storage.getBatchJobById(batchJobId);
        if (jobAfterSave && jobAfterSave.status === "cancelled") {
          console.log(`[Batch ${batchJobId}] Job cancelled after saving query ${completed}/${queries.length}. Stopping.`);
          return;
        }
        
        // Update progress
        await storage.updateBatchJobProgress(batchJobId, completed);
        
        console.log(`[Batch ${batchJobId}] Completed ${completed}/${queries.length}`);
      } catch (error) {
        console.error(`[Batch ${batchJobId}] Error processing query:`, error);
        // Continue with next query even if one fails
      }
    }
    
    // Final cancellation check before marking as completed
    const finalJob = await storage.getBatchJobById(batchJobId);
    if (finalJob && finalJob.status === "cancelled") {
      console.log(`[Batch ${batchJobId}] Job was cancelled. Not marking as completed.`);
      return;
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

// Validation schemas for auth
const registerSchema = z.object({
  username: z.string()
    .min(3, "Username must be at least 3 characters")
    .max(50, "Username must be at most 50 characters")
    .regex(/^[a-zA-Z0-9_@.]+$/, "Username can only contain letters, numbers, @, ., and underscores"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  email: z.string().email().optional(),
  // Role-based fields
  role: z.enum(["visitor", "inventor", "expert", "investor"]).default("inventor"),
  industry: z.string().optional(),
  referralSource: z.string().optional(),
  referredBy: z.string().optional(),
  // Inventor fields
  linkedinBio: z.string().optional(),
  patentCount: z.enum(["0", "1-5", "6-10", "11+"]).optional(),
  patentFamiliarity: z.enum(["beginner", "intermediate", "expert"]).optional(),
  // Expert fields
  linkedinUrl: z.string().optional(),
  ndaAccepted: z.boolean().optional(),
  // Investor fields
  investmentFocus: z.string().optional(),
}).refine(data => {
  // Validate inventor-specific required fields
  if (data.role === "inventor") {
    return !!(data.industry && data.linkedinBio && data.referralSource && data.patentCount && data.patentFamiliarity);
  }
  // Validate expert-specific required fields
  if (data.role === "expert") {
    return !!(data.industry && data.linkedinUrl && data.referralSource && data.ndaAccepted);
  }
  // Validate investor-specific required fields
  if (data.role === "investor") {
    return !!(data.industry && data.investmentFocus && data.referralSource);
  }
  return true;
}, {
  message: "Please fill in all required fields for your role",
});

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export async function registerRoutes(app: Express): Promise<void> {
  // Session middleware
  app.use(getSession());

  // Password gate verification endpoint
  app.post("/api/verify-gate-password", (req, res) => {
    try {
      const { password } = req.body;
      const correctPassword = process.env.GATE_PASSWORD;
      
      if (!correctPassword) {
        console.error("GATE_PASSWORD environment variable is not set");
        res.status(500).json({ error: "Server configuration error" });
        return;
      }
      
      if (password === correctPassword) {
        res.json({ valid: true });
      } else {
        res.json({ valid: false });
      }
    } catch (error) {
      console.error("Error in /api/verify-gate-password:", error);
      res.status(500).json({ error: "Verification failed" });
    }
  });

  // Auth routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const registrationData = registerSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(registrationData.username);
      if (existingUser) {
        res.status(409).json({ error: "Username already exists" });
        return;
      }

      // Hash password and create user with role-based fields
      const hashedPassword = await hashPassword(registrationData.password);
      
      // ALL new registrations require admin approval - no auto-approval
      const isApproved = false;
      
      const user = await storage.createUser({ 
        username: registrationData.username, 
        password: hashedPassword,
        role: registrationData.role,
        isApproved,
        industry: registrationData.industry,
        referralSource: registrationData.referralSource,
        referredBy: registrationData.referredBy,
        linkedinBio: registrationData.linkedinBio,
        linkedinUrl: registrationData.linkedinUrl,
        patentCount: registrationData.patentCount,
        patentFamiliarity: registrationData.patentFamiliarity,
        investmentFocus: registrationData.investmentFocus,
      });

      // Set session
      (req.session as any).userId = user.id;

      // All registrations require admin approval
      const message = "Account created! Your registration is pending approval by our team. You will be notified once approved.";

      res.status(201).json({ id: user.id, username: user.username, role: user.role, isApproved: false, message });
    } catch (error) {
      console.error("Error in /api/auth/register:", error);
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
      const { username, password } = loginSchema.parse(req.body);
      
      // Check for admin login credentials (same as /api/admin/login)
      const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
      const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
      
      if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        // Admin login - get the actual admin user from database
        const adminUser = await storage.getUserByUsername(ADMIN_USERNAME);
        if (!adminUser) {
          res.status(500).json({ error: "Admin user not found in database" });
          return;
        }
        
        // Set admin session flags with actual user ID
        (req.session as any).isAdmin = true;
        (req.session as any).userId = adminUser.id;
        
        res.json({ 
          id: adminUser.id, 
          username: ADMIN_USERNAME,
          isAdmin: true
        });
        return;
      }
      
      // Regular user login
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

      // Check if user is approved (admins are always allowed)
      const isUserAdmin = user.role === "admin";
      if (!user.isApproved && !isUserAdmin) {
        res.status(403).json({ 
          error: "Your account is pending approval. You will receive access once an administrator reviews your registration.",
          pendingApproval: true
        });
        return;
      }

      // Set session
      (req.session as any).userId = user.id;
      (req.session as any).isAdmin = isUserAdmin;
      (req.session as any).role = user.role;

      res.json({ id: user.id, username: user.username, isAdmin: isUserAdmin, role: user.role });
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

  // Bypass auto-login route for development
  app.get("/api/auth/bypass", async (req, res) => {
    try {
      const user = await storage.getUserByUsername("mike@mmivip.com");
      if (!user) {
        res.status(404).json({ error: "Bypass user not found" });
        return;
      }
      
      (req.session as any).userId = user.id;
      (req.session as any).isAdmin = false;
      (req.session as any).role = user.role || "inventor";
      
      res.redirect("/generate");
    } catch (error) {
      console.error("Bypass login error:", error);
      res.status(500).json({ error: "Bypass login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("Error destroying session:", err);
        res.status(500).json({ error: "Failed to log out" });
        return;
      }
      // Clear the session cookie
      res.clearCookie("connect.sid");
      res.json({ success: true });
    });
  });

  app.get("/api/auth/user", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const isAdminUser = (req.session as any).isAdmin === true;
      
      // If admin, fetch the real admin user from database and fix the session
      if (isAdminUser) {
        // Auto-fix old sessions that have userId = 'admin' string
        if (userId === 'admin') {
          const adminUser = await storage.getUserByUsername('admin');
          if (adminUser) {
            // Update session with correct UUID
            (req.session as any).userId = adminUser.id;
            console.log(`[Session Fix] Updated admin session from string 'admin' to UUID: ${adminUser.id}`);
            res.json({ id: adminUser.id, username: 'admin', isAdmin: true, role: 'admin' });
            return;
          }
        }
        
        // Return admin info (either already fixed or has correct UUID)
        res.json({ id: userId, username: 'admin', isAdmin: true, role: 'admin' });
        return;
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }
      res.json({ 
        id: user.id, 
        username: user.username, 
        isAdmin: false,
        role: user.role 
      });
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
  app.post("/api/parse-patent-text", isAuthenticated, async (req, res) => {
    try {
      const { text } = req.body;
      if (!text || typeof text !== "string" || text.trim().length < 20) {
        return res.status(400).json({ message: "Text must be at least 20 characters" });
      }

      if (text.length > 50000) {
        return res.status(400).json({ message: "Text is too long. Please limit to 50,000 characters." });
      }

      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are an expert at parsing unstructured text into structured patent opportunity data. 
You will receive raw pasted text that may be a concatenated table, matrix, spreadsheet copy-paste, or free-form list of patent opportunities.
The text may have columns run together without delimiters.

Extract every patent opportunity entry and return a JSON object with this exact structure:
{
  "entries": [
    {
      "industry": "Industry name",
      "subdomain": "Subdomain/category",
      "problem": "The problem description (at least 10 chars)",
      "patentableSolution": "The proposed patentable solution if mentioned",
      "strategicValue": "Why this is valuable if mentioned"
    }
  ],
  "contextNotes": "Any overall context, strategic notes, or additional information from the text that doesn't fit into individual entries"
}

Rules:
- Extract ALL entries, do not skip any
- If the text has a header row or title, skip it and extract only data rows
- The "problem" field should be the core problem statement, not the solution
- If a patentable solution is mentioned (often starts with "Yes —" or similar), include it
- Keep industry and subdomain concise
- If industry/subdomain values repeat across entries, that is normal
- Preserve the original meaning and technical terminology
- If you cannot determine a clear industry, use the most relevant category`
          },
          {
            role: "user",
            content: text
          }
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 8192,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("No response from AI");
      }

      const parsed = JSON.parse(content);

      if (!parsed.entries || !Array.isArray(parsed.entries)) {
        return res.status(500).json({ message: "AI returned an invalid response format. Please try again." });
      }

      const validatedEntries = parsed.entries
        .filter((e: any) => e && typeof e === "object")
        .map((e: any) => ({
          industry: typeof e.industry === "string" ? e.industry.trim() : "",
          subdomain: typeof e.subdomain === "string" ? e.subdomain.trim() : "",
          problem: typeof e.problem === "string" ? e.problem.trim() : "",
          patentableSolution: typeof e.patentableSolution === "string" ? e.patentableSolution.trim() : undefined,
          strategicValue: typeof e.strategicValue === "string" ? e.strategicValue.trim() : undefined,
        }))
        .filter((e: any) => e.industry && e.subdomain && e.problem && e.problem.length >= 10);

      res.json({
        entries: validatedEntries,
        contextNotes: typeof parsed.contextNotes === "string" ? parsed.contextNotes : undefined,
      });
    } catch (error: any) {
      console.error("Error parsing patent text with AI:", error);
      res.status(500).json({ message: error.message || "Failed to parse text" });
    }
  });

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

  app.post("/api/batch-jobs", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertBatchJobSchema.parse(req.body);
      
      const userId = (req.session as any).userId;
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

  // Cancel batch job - Admin only
  app.post("/api/batch-jobs/:id/cancel", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const batchJobId = req.params.id;
      
      // Get the batch job with ownership verification
      const batchJob = await storage.getBatchJobById(batchJobId, userId);
      
      if (!batchJob) {
        res.status(404).json({ error: "Batch job not found or unauthorized" });
        return;
      }
      
      // Verify ownership - users can only cancel their own jobs
      if (batchJob.userId !== userId) {
        res.status(403).json({ error: "Unauthorized to cancel this batch job" });
        return;
      }
      
      // Only allow cancelling jobs that are pending or processing
      if (batchJob.status !== "pending" && batchJob.status !== "processing") {
        res.status(400).json({ error: "Can only cancel pending or processing jobs" });
        return;
      }
      
      // Cancel the batch job
      await storage.updateBatchJobProgress(batchJobId, batchJob.completedJobs, "cancelled");
      
      console.log(`[Batch ${batchJobId}] Cancelled by user ${userId}`);
      
      res.json({ success: true, message: "Batch job cancelled successfully" });
    } catch (error) {
      console.error("Error in /api/batch-jobs/:id/cancel:", error);
      res.status(500).json({ error: "Failed to cancel batch job" });
    }
  });

  // Protected patent routes
  app.post("/api/generate", isAuthenticated, async (req, res) => {
    try {
      const validatedData = patentGenerationRequestSchema.parse(req.body);
      
      const ideas = await generatePatentIdeas(
        validatedData.industry,
        validatedData.subdomain,
        validatedData.problem,
        validatedData.numIdeas
      );

      const userId = (req.session as any).userId;
      const savedPatent = {
        id: randomUUID(),
        userId,
        generatedAt: new Date().toISOString(),
        request: validatedData,
        ideas,
      };
      const saved = await storage.savePatent(savedPatent, userId);

      // Trigger job board automation (non-blocking)
      processPatentForJobBoard(saved.id, saved, storage).then(result => {
        if (result.success) {
          console.log(`[JobBoard] Job posting created for patent ${saved.id}: ${result.jobId}`);
        } else {
          console.log(`[JobBoard] Failed to create job posting for patent ${saved.id}: ${result.error}`);
        }
      }).catch(err => {
        console.error(`[JobBoard] Error in job board automation for patent ${saved.id}:`, err);
      });

      // Trigger Perplexity solution elaboration for each idea (non-blocking)
      (async () => {
        try {
          const { elaborateSolution } = await import("./perplexity");
          const industry = validatedData.industry;
          const updatedIdeas = [...saved.ideas];
          
          console.log(`[Perplexity] Starting solution elaboration for ${updatedIdeas.length} ideas in patent ${saved.id}`);
          
          for (let i = 0; i < updatedIdeas.length; i++) {
            const idea = updatedIdeas[i];
            try {
              const elaboration = await elaborateSolution(
                idea.problem || "",
                idea.solution || "",
                industry
              );
              updatedIdeas[i] = {
                ...updatedIdeas[i],
                solutionElaboration: elaboration,
              };
              console.log(`[Perplexity] Elaborated solution for idea ${i + 1}/${updatedIdeas.length} in patent ${saved.id}`);
            } catch (ideaError) {
              console.error(`[Perplexity] Failed to elaborate idea ${i + 1} in patent ${saved.id}:`, ideaError);
            }
          }
          
          // Save all elaborations
          await storage.updatePatent(saved.id, { ideas: updatedIdeas });
          console.log(`[Perplexity] Completed solution elaboration for patent ${saved.id}`);
        } catch (error) {
          console.error(`[Perplexity] Error in solution elaboration for patent ${saved.id}:`, error);
        }
      })();

      res.json({ ideas: saved.ideas, patentId: saved.id });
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

  // Visitor patent generation - NO AUTH REQUIRED - RATE LIMITED
  app.post("/api/patents/visitor", visitorPatentLimiter, async (req, res) => {
    try {
      // Validate visitor contact info
      const visitorContactSchema = z.object({
        name: z.string().min(1, "Name is required"),
        email: z.string().email("Valid email is required"),
      });
      
      // Validate patent generation request
      const visitorPatentSchema = z.object({
        patentRequest: patentGenerationRequestSchema,
        visitorContact: visitorContactSchema,
      });
      
      const validatedData = visitorPatentSchema.parse(req.body);
      
      // Generate patent ideas
      const ideas = await generatePatentIdeas(
        validatedData.patentRequest.industry,
        validatedData.patentRequest.subdomain,
        validatedData.patentRequest.problem,
        validatedData.patentRequest.numIdeas
      );
      
      // Save as visitor patent
      const savedPatent = {
        id: randomUUID(),
        userId: null,
        generatedAt: new Date().toISOString(),
        request: validatedData.patentRequest,
        ideas,
      };
      
      const saved = await storage.createVisitorPatent(savedPatent, validatedData.visitorContact);
      
      res.json({ ideas: saved.ideas, patentId: saved.id });
    } catch (error) {
      console.error("Error in /api/patents/visitor:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0].message });
      } else if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to generate visitor patent" });
      }
    }
  });
  
  // Get public pool patents - ADMIN ONLY
  app.get("/api/patents/public-pool", isAdmin, async (req, res) => {
    try {
      const patents = await storage.getPublicPoolPatents();
      res.json(patents);
    } catch (error) {
      console.error("Error in /api/patents/public-pool:", error);
      res.status(500).json({ error: "Failed to fetch public pool patents" });
    }
  });
  
  // Review public pool patent - ADMIN ONLY
  app.patch("/api/patents/:id/review", isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { action } = req.body;
      
      // Validate action
      const reviewSchema = z.object({
        action: z.enum(["approve", "reject", "delete"]),
      });
      
      const validatedData = reviewSchema.parse({ action });
      const adminUserId = (req.session as any).userId;
      
      if (validatedData.action === "delete") {
        await storage.deletePublicPoolPatent(id);
        res.json({ success: true, message: "Patent deleted successfully" });
      } else {
        const status = validatedData.action === "approve" ? "approved" : "rejected";
        await storage.reviewPublicPoolPatent(id, status, adminUserId);
        res.json({ success: true, message: `Patent ${status} successfully` });
      }
    } catch (error) {
      console.error("Error in /api/patents/:id/review:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0].message });
      } else {
        res.status(500).json({ error: "Failed to review patent" });
      }
    }
  });

  // Get patent statistics for sidebar
  app.get("/api/patents/stats", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const isAdminUser = (req.session as any).isAdmin === true;
      
      // Get patents based on role
      const patents = isAdminUser 
        ? await storage.getPatents() 
        : await storage.getPatents(userId);
      
      // Count total ideas and by status
      let total = 0;
      const byStatus: Record<string, number> = {
        cold: 0,
        warm: 0,
        hot: 0,
        won: 0,
        rejected: 0,
      };
      
      for (const patent of patents) {
        const ideas = patent.ideas || [];
        total += ideas.length;
        // Status is at patent level, not idea level - count all ideas with patent's status
        const patentStatus = (patent.status || "cold").toLowerCase();
        for (const _idea of ideas) {
          if (byStatus.hasOwnProperty(patentStatus)) {
            byStatus[patentStatus as keyof typeof byStatus]++;
          } else {
            byStatus.cold++; // Default to cold for unknown statuses
          }
        }
      }
      
      res.json({ total, byStatus });
    } catch (error) {
      console.error("Error in /api/patents/stats:", error);
      res.status(500).json({ error: "Failed to fetch patent stats" });
    }
  });

  app.get("/api/patents", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const isAdminUser = (req.session as any).isAdmin === true;
      
      // Admins can see all patents, regular users see only their own
      const patents = isAdminUser 
        ? await storage.getPatents() 
        : await storage.getPatents(userId);
      res.json(patents);
    } catch (error) {
      console.error("Error in /api/patents:", error);
      res.status(500).json({ error: "Failed to fetch patents" });
    }
  });

  // Generate share token for a patent
  app.post("/api/patents/:id/share", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { id } = req.params;
      
      const patent = await storage.getPatentById(id);
      
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // CRITICAL: Verify patent belongs to user
      if (patent.userId && patent.userId !== userId) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      // If patent already has a share token, return it
      if (patent.shareToken) {
        res.json({ shareToken: patent.shareToken });
        return;
      }

      // Generate new share token
      const shareToken = await storage.generateShareToken(id);
      res.json({ shareToken });
    } catch (error) {
      console.error("Error in /api/patents/:id/share:", error);
      res.status(500).json({ error: "Failed to generate share link" });
    }
  });

  // Get patent by share token (DISABLED FOR SECURITY - patents are private)
  // This route has been disabled to prevent public access to patent ideas
  app.get("/api/patents/shared/:shareToken", async (req, res) => {
    res.status(403).json({ error: "Public patent sharing is disabled for security" });
  });

  // Get patent by ID
  app.get("/api/patents/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const isAdminUser = (req.session as any).isAdmin === true;
      const { id } = req.params;
      
      const patent = await storage.getPatentById(id);
      
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // CRITICAL: Verify patent belongs to user or user is admin
      // Note: patents table has userId column that may be null for legacy patents
      if (patent.userId && patent.userId !== userId && !isAdminUser) {
        res.status(403).json({ error: "Access denied" });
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

  // Search prior art for a specific patent idea (basic search - backwards compatible)
  app.post("/api/patents/:patentId/ideas/:ideaId/prior-art", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const userRole = (req.session as any).role;
      const sessionIsAdmin = (req.session as any).isAdmin;
      const { patentId, ideaId } = req.params;

      // Get the patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Verify patent belongs to user OR user is admin (check both role and isAdmin flag)
      const isAdmin = sessionIsAdmin === true || userRole === "admin";
      if (!isAdmin && patent.userId && patent.userId !== userId) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      // Find the specific idea
      const idea = patent.ideas.find(i => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Patent idea not found" });
        return;
      }

      // Ensure claims object is valid, provide defaults if missing
      const claims = idea.claims || { method: "", device: "", system: "" };
      const validClaims = {
        method: claims.method || idea.solution?.substring(0, 200) || "Method for solving the described problem",
        device: claims.device || "Device implementing the described solution",
        system: claims.system || undefined,
      };

      // Search for prior art (basic search for backwards compatibility)
      const priorArtResult = await searchPriorArtBasic(idea.title, idea.solution, validClaims);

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

  // Enhanced prior art search with multi-source and semantic similarity
  app.post("/api/patents/:patentId/ideas/:ideaId/prior-art/enhanced", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { patentId, ideaId } = req.params;
      const searchParams: Partial<PriorArtSearchParams> = req.body;

      // Get the patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // CRITICAL: Verify patent belongs to user
      if (patent.userId && patent.userId !== userId) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      // Find the specific idea
      const idea = patent.ideas.find(i => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Patent idea not found" });
        return;
      }

      // Perform enhanced prior art search
      const startTime = Date.now();
      const priorArtResponse = await searchPriorArtEnhanced(
        idea,
        patent.request?.industry || "software",
        {
          searchDepth: searchParams.searchDepth || 'standard',
          includeExpired: searchParams.includeExpired ?? true,
          dateRange: searchParams.dateRange || {
            from: '2000-01-01',
            to: new Date().toISOString().split('T')[0],
          },
          geographies: searchParams.geographies || ['US', 'EP', 'WO', 'CN', 'JP'],
          excludeAssignees: searchParams.excludeAssignees || [],
          focusOnClaims: searchParams.focusOnClaims || [],
        }
      );
      const searchDurationMs = Date.now() - startTime;

      // Save search results to database
      await storage.savePriorArtSearch({
        patentId,
        ideaIndex: patent.ideas.findIndex(i => i.id === ideaId),
        userId,
        searchDepth: searchParams.searchDepth || 'standard',
        searchParams: searchParams as any,
        results: priorArtResponse as any,
        searchDurationMs,
        sourcesSearched: priorArtResponse.searchMetadata.sourcesSearched,
        totalResultsFound: priorArtResponse.searchMetadata.totalResultsFound,
        noveltyScore: priorArtResponse.noveltyAssessment.overallNoveltyScore,
        recommendation: priorArtResponse.noveltyAssessment.recommendation,
      });

      res.json(priorArtResponse);
    } catch (error) {
      console.error("Error in /api/patents/:patentId/ideas/:ideaId/prior-art/enhanced:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to perform enhanced prior art search" });
      }
    }
  });

  // Get prior art search history for a patent idea
  app.get("/api/patents/:patentId/ideas/:ideaId/prior-art/history", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { patentId, ideaId } = req.params;

      // Get the patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // CRITICAL: Verify patent belongs to user
      if (patent.userId && patent.userId !== userId) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      const ideaIndex = patent.ideas.findIndex(i => i.id === ideaId);
      if (ideaIndex === -1) {
        res.status(404).json({ error: "Patent idea not found" });
        return;
      }

      const searchHistory = await storage.getPriorArtSearchHistory(patentId, ideaIndex);
      res.json(searchHistory);
    } catch (error) {
      console.error("Error in /api/patents/:patentId/ideas/:ideaId/prior-art/history:", error);
      res.status(500).json({ error: "Failed to fetch prior art search history" });
    }
  });

  // ============================
  // Patent Chat History Endpoints
  // ============================

  // Get chat history for a patent idea
  app.get("/api/patents/:patentId/ideas/:ideaId/chat-history", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;
      const isAdmin = (req.session as any).isAdmin;

      // Verify user has access to this patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Allow access if admin or if it's the user's patent
      if (patent.userId && patent.userId !== userId && !isAdmin) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      const chatHistory = await storage.getChatHistory(patentId, ideaId);
      res.json(chatHistory);
    } catch (error) {
      console.error("Error in GET /api/patents/:patentId/ideas/:ideaId/chat-history:", error);
      res.status(500).json({ error: "Failed to fetch chat history" });
    }
  });

  // Save a chat message for a patent idea
  app.post("/api/patents/:patentId/ideas/:ideaId/chat-history", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;
      const isAdmin = (req.session as any).isAdmin;
      const { role, content, userName } = req.body;

      if (!role || !content) {
        res.status(400).json({ error: "Role and content are required" });
        return;
      }

      // Verify user has access to this patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Allow access if admin or if it's the user's patent
      if (patent.userId && patent.userId !== userId && !isAdmin) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      const message = await storage.saveChatMessage({
        patentId,
        ideaId,
        role,
        content,
        userId: role === "user" ? userId : null,
        userName: userName || null,
      });

      res.json(message);
    } catch (error) {
      console.error("Error in POST /api/patents/:patentId/ideas/:ideaId/chat-history:", error);
      res.status(500).json({ error: "Failed to save chat message" });
    }
  });

  // Clear chat history for a patent idea
  app.delete("/api/patents/:patentId/ideas/:ideaId/chat-history", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;
      const isAdmin = (req.session as any).isAdmin;

      // Verify user has access to this patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Only admins or owners can clear history
      if (patent.userId && patent.userId !== userId && !isAdmin) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      await storage.clearChatHistory(patentId, ideaId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error in DELETE /api/patents/:patentId/ideas/:ideaId/chat-history:", error);
      res.status(500).json({ error: "Failed to clear chat history" });
    }
  });

  // Generate patent art for a patent idea
  app.post("/api/patents/:patentId/ideas/:ideaId/patent-art", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;

      // Get the patent and verify access
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId && patent.userId !== userId && !(req.session as any).isAdmin) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      // Find the specific idea
      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Patent idea not found" });
        return;
      }

      // Import Gemini client dynamically
      const { generateImage } = await import("./replit_integrations/image/client");

      // Build the USPTO-compliant patent art prompt using Universal Master Template
      const claims = idea.claims;
      const claimsText = claims ? `
Method Claim: ${claims.method || 'N/A'}
Device Claim: ${claims.device || 'N/A'}
System Claim: ${claims.system || 'N/A'}` : idea.solution;

      // Determine patent type and perspective based on claims
      const hasDeviceClaim = claims?.device && claims.device !== 'N/A';
      const hasMethodClaim = claims?.method && claims.method !== 'N/A';
      const patentType = hasDeviceClaim ? 'Utility' : 'Utility';
      const perspective = hasDeviceClaim ? 'Isometric / Exploded' : 'Orthogonal / Logic Flow';

      const patentArtPrompt = `Role: Professional USPTO Patent Illustrator. Task: Create a formal technical drawing for a ${patentType} Patent Application compliant with 37 CFR 1.84.

Technical Style Guidelines:

Medium: Pure black ink on a stark white background. No grayscale, no shading, and no textures.

Line Weights: Use 0.5mm heavy lines for outer boundaries and 0.2mm thin lines for internal details.

Perspective: ${perspective} view.

Numbering: Include sans-serif reference numerals (e.g., 100, 102, 104) with straight (not curved) lead lines pointing to specific components.

Font: All text and numerals must be in Times New Roman, at least 11pt size.

Subject Matter Details:

Title: ${idea.title}
Primary Object: ${idea.solution}

Patent Claims to Illustrate:
${claimsText}

Component Breakdown: Show all major components connected via their functional relationships.

Internal Features: Use dashed lines (hidden lines) to represent internal structures that are not visible from the exterior.

Cross-Section (if applicable): Use 45-degree diagonal hatching to indicate cut surfaces.

For Software/Method Patents: Use rectangular blocks for processes and diamonds for decisions in a logic flow diagram.

For Physical Device Patents: Show parts "floating" in assembly order (exploded view) to prove how the device is built.

Final Formatting: 
- Center the label "FIG. 1" at the bottom
- No borders around the image
- Ensure high-resolution output (300 DPI minimum)
- No "artistic" shadows or gradients
- The "2/3 Rule": All numbers and lines must remain legible when shrunk to 66%

Extract the claims and generate the Art one image at a time starting with the first claim. Create a formal patent drawing showing the key technical components and their relationships based on the claims above.`;

      const imageDataUrl = await generateImage(patentArtPrompt);

      res.json({
        success: true,
        imageDataUrl,
        prompt: patentArtPrompt,
      });
    } catch (error) {
      console.error("Error generating patent art:", error);
      res.status(500).json({ error: "Failed to generate patent art" });
    }
  });

  // Save notes for a patent idea
  app.put("/api/patents/:patentId/ideas/:ideaId/notes", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const { notes } = req.body;
      const userId = (req.session as any).userId;

      // Get the patent and verify access
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId && patent.userId !== userId && !(req.session as any).isAdmin) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      // Find and update the specific idea with notes
      const ideas = patent.ideas?.map((idea: any) => {
        if (idea.id === ideaId) {
          return { ...idea, notes: notes || "" };
        }
        return idea;
      });

      if (!ideas?.find((i: any) => i.id === ideaId)) {
        res.status(404).json({ error: "Patent idea not found" });
        return;
      }

      // Update the patent with modified ideas
      await storage.updatePatent(patentId, { ideas });

      res.json({ success: true, notes });
    } catch (error) {
      console.error("Error saving notes:", error);
      res.status(500).json({ error: "Failed to save notes" });
    }
  });

  // Generate IDS document from prior art results
  app.post("/api/patents/:patentId/ideas/:ideaId/ids/generate", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { patentId, ideaId } = req.params;
      const { selectedPriorArtIds, applicationInfo } = req.body;

      // Get the patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // CRITICAL: Verify patent belongs to user
      if (patent.userId && patent.userId !== userId) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      // Get user's inventor profile
      const inventorProfile = await storage.getDefaultInventorProfile(userId);
      if (!inventorProfile) {
        res.status(400).json({ error: "Please set up your inventor profile first" });
        return;
      }

      // Get the latest prior art search for this idea
      const ideaIndex = patent.ideas.findIndex(i => i.id === ideaId);
      const searchHistory = await storage.getPriorArtSearchHistory(patentId, ideaIndex);

      if (searchHistory.length === 0) {
        res.status(400).json({ error: "Please run a prior art search first" });
        return;
      }

      const latestSearch = searchHistory[0];
      const searchResults = latestSearch.results as any;

      // Filter to selected prior art if specified
      let priorArtForIDS = searchResults.results || [];
      if (selectedPriorArtIds && selectedPriorArtIds.length > 0) {
        priorArtForIDS = priorArtForIDS.filter((r: any) => selectedPriorArtIds.includes(r.id));
      }

      // Map inventor profile to IDS format
      const idsInventorProfile: IDSInventorProfile = {
        firstName: inventorProfile.inventorName.split(' ')[0] || '',
        lastName: inventorProfile.inventorName.split(' ').slice(1).join(' ') || '',
      };

      // Generate IDS document
      const idsDocument = generateIDS(priorArtForIDS, idsInventorProfile, applicationInfo);

      // Validate IDS
      const validation = validateIDS(idsDocument);

      // Save IDS document
      await storage.saveIDSDocument({
        patentId,
        userId,
        searchId: latestSearch.id,
        firstNamedInventor: inventorProfile.inventorName,
        applicationNumber: applicationInfo?.applicationNumber,
        filingDate: applicationInfo?.filingDate ? new Date(applicationInfo.filingDate) : null,
        idsData: idsDocument as any,
        totalCitations: idsDocument.totalCitations,
      });

      res.json({
        idsDocument,
        validation,
        formText: generateIDSFormText(idsDocument),
        csvData: generateIDSCSV(idsDocument),
      });
    } catch (error) {
      console.error("Error in /api/patents/:patentId/ideas/:ideaId/ids/generate:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to generate IDS document" });
      }
    }
  });

  // Get IDS documents for a patent
  app.get("/api/patents/:patentId/ids", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { patentId } = req.params;

      // Get the patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // CRITICAL: Verify patent belongs to user
      if (patent.userId && patent.userId !== userId) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      const idsDocuments = await storage.getIDSDocuments(patentId);
      res.json(idsDocuments);
    } catch (error) {
      console.error("Error in /api/patents/:patentId/ids:", error);
      res.status(500).json({ error: "Failed to fetch IDS documents" });
    }
  });

  // Build citation chain for a patent
  app.post("/api/patents/:patentId/citation-chain", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { patentId } = req.params;
      const { seedPatentNumber, depth = 2 } = req.body;

      // Get the patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // CRITICAL: Verify patent belongs to user
      if (patent.userId && patent.userId !== userId) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      if (!seedPatentNumber) {
        res.status(400).json({ error: "Seed patent number is required" });
        return;
      }

      // Build citation chain
      const citationChain = await buildCitationChain(seedPatentNumber, depth);
      const citationGraph = buildCitationGraph(citationChain);

      res.json({
        chain: citationChain,
        graph: citationGraph,
      });
    } catch (error) {
      console.error("Error in /api/patents/:patentId/citation-chain:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to build citation chain" });
      }
    }
  });

  // Assign patent to expert - ADMIN ONLY
  app.post("/api/patents/:id/assign", isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { expertUserId, expertName } = req.body;
      
      if (!expertUserId || !expertName) {
        res.status(400).json({ error: "Expert user ID and name are required" });
        return;
      }

      // Verify patent exists
      const patent = await storage.getPatentById(id);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Verify expert exists and is approved
      const expert = await storage.getUserById(expertUserId);
      if (!expert) {
        res.status(400).json({ error: "Expert user not found" });
        return;
      }

      if (expert.role !== "expert" || !expert.isApproved) {
        res.status(400).json({ error: "User is not an approved expert" });
        return;
      }
      
      await storage.assignPatentToExpert(id, expertUserId, expertName);
      res.json({ success: true, message: "Patent assigned successfully" });
    } catch (error) {
      console.error("Error in /api/patents/:id/assign:", error);
      res.status(500).json({ error: "Failed to assign patent" });
    }
  });

  // Unassign patent from expert - ADMIN ONLY
  app.post("/api/patents/:id/unassign", isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.unassignPatentFromExpert(id);
      res.json({ success: true, message: "Patent unassigned successfully" });
    } catch (error) {
      console.error("Error in /api/patents/:id/unassign:", error);
      res.status(500).json({ error: "Failed to unassign patent" });
    }
  });

  // Get list of approved experts
  app.get("/api/experts", isAuthenticated, async (req, res) => {
    try {
      const experts = await storage.getApprovedExperts();
      res.json(experts);
    } catch (error) {
      console.error("Error in /api/experts:", error);
      res.status(500).json({ error: "Failed to fetch experts" });
    }
  });

  // Update patent status - ADMIN or assigned EXPERT
  app.patch("/api/patents/:id/status", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUserById(userId);
      const { id } = req.params;
      const { status, validationNotes } = req.body;
      
      if (!status) {
        res.status(400).json({ error: "Status is required" });
        return;
      }

      const validStatuses = ["cold", "warm", "hot", "won", "rejected"];
      if (!validStatuses.includes(status)) {
        res.status(400).json({ error: "Invalid status value" });
        return;
      }

      // Verify patent exists
      const patent = await storage.getPatentById(id);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Check permissions: must be admin OR the assigned expert
      const isAdmin = user?.role === "admin";
      const isAssignedExpert = patent.assignedToExpert === userId;
      
      if (!isAdmin && !isAssignedExpert) {
        res.status(403).json({ error: "Access denied: Only admins or assigned experts can update status" });
        return;
      }

      // Experts can only mark as warm, hot, or rejected
      if (!isAdmin && !["warm", "hot", "rejected"].includes(status)) {
        res.status(403).json({ error: "Experts can only update to warm, hot, or rejected status" });
        return;
      }
      
      await storage.updatePatentStatus(id, status as any, userId, validationNotes);
      res.json({ success: true, message: "Patent status updated successfully" });
    } catch (error) {
      console.error("Error in /api/patents/:id/status:", error);
      res.status(500).json({ error: "Failed to update patent status" });
    }
  });

  // Get patents assigned to current expert
  app.get("/api/patents/expert/assigned", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUserById(userId);
      
      // Verify user is an expert
      if (user?.role !== "expert") {
        res.status(403).json({ error: "Access denied: Only experts can access this endpoint" });
        return;
      }

      const patents = await storage.getPatentsByExpert(userId);
      res.json(patents);
    } catch (error) {
      console.error("Error in /api/patents/expert/assigned:", error);
      res.status(500).json({ error: "Failed to fetch assigned patents" });
    }
  });

  // Get patents by status - ADMIN ONLY
  app.get("/api/patents/status/:status", isAdmin, async (req, res) => {
    try {
      const { status } = req.params;
      
      const validStatuses = ["cold", "warm", "hot", "won", "rejected"];
      if (!validStatuses.includes(status)) {
        res.status(400).json({ error: "Invalid status value" });
        return;
      }

      const patents = await storage.getPatentsByStatus(status as any);
      res.json(patents);
    } catch (error) {
      console.error("Error in /api/patents/status/:status:", error);
      res.status(500).json({ error: "Failed to fetch patents by status" });
    }
  });

  // Generate Google Apps Script for USPTO documents
  app.post("/api/patents/:patentId/ideas/:ideaId/generate-google-script", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { patentId, ideaId } = req.params;
      const { profileId } = req.body;
      
      // Get the patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // CRITICAL: Verify patent belongs to user
      if (patent.userId && patent.userId !== userId) {
        res.status(403).json({ error: "Access denied" });
        return;
      }

      // Find the specific idea
      const idea = patent.ideas.find(i => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Patent idea not found" });
        return;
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

      // Dynamic imports
      const { generateUSPTOContent } = await import("./openai");
      const { generateGoogleAppsScript } = await import("./google-apps-script-generator");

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

      // Generate Google Apps Script
      const script = generateGoogleAppsScript(idea, inventorProfile, usptoContent);

      // Create filename: AIVH_YYYY-MM-DD_AbbreviatedTitle_USPTO.gs
      const today = new Date();
      const dateStr = today.toISOString().split('T')[0]; // YYYY-MM-DD

      // Create abbreviated title (first letter of each word, max 6 words, uppercase)
      const titleAbbrev = idea.title
        .split(/[\s\-_]+/)
        .slice(0, 6)
        .map(word => word.charAt(0).toUpperCase())
        .join('');

      const filename = `AIVH_${dateStr}_${titleAbbrev}_USPTO.gs`;

      // Send the script as a downloadable file with instructions header
      const scriptWithInstructions = `/*
================================================================================
 GOOGLE APPS SCRIPT - USPTO PATENT DOCUMENT GENERATOR
================================================================================

 FILE: ${filename}
 PATENT: ${idea.title}
 GENERATED: ${today.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
 COMPANY: AI Venture Holdings LLC (AIVH)

================================================================================
 HOW TO USE THIS FILE:
================================================================================

 1. OPEN Google Apps Script:
    → Go to: https://script.google.com
    → Click "New Project"

 2. PASTE this entire file contents into the editor
    → Delete any default code first
    → Paste this script

 3. SAVE the project
    → Click the floppy disk icon or press Ctrl+S
    → Name it something like "USPTO Patent Generator"

 4. RUN the script
    → Click the "Run" button (▶) or select Run > Run function > createCompletePatentDocument
    → First time: Grant permissions when prompted

 5. FIND your document
    → Open Google Drive (drive.google.com)
    → Look for: "USPTO_Patent_${idea.title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50)}"

================================================================================
*/

${script}`;

      res.setHeader("Content-Type", "text/javascript");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(scriptWithInstructions);
    } catch (error) {
      console.error("Failed to generate Google Apps Script:", error);
      res.status(500).json({ error: "Failed to generate Google Apps Script" });
    }
  });

  // Generate USPTO provisional patent documents
  app.post("/api/patents/:patentId/ideas/:ideaId/generate-uspto", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { patentId, ideaId } = req.params;
      const { profileId } = req.body; // Get selected profile ID from request body
      
      // Get the patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // CRITICAL: Verify patent belongs to user
      if (patent.userId && patent.userId !== userId) {
        res.status(403).json({ error: "Access denied" });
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
      const { 
        generateCoverSheet, 
        generateADS, 
        generateSpecification, 
        generateDrawings, 
        generateDeclaration,
        combinePDFs 
      } = await import("./uspto-pdf");
      const JSZip = (await import("jszip")).default;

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

      // Generate all 5 PDFs
      const coverSheet = generateCoverSheet(idea.title, inventorProfile, today);
      const ads = generateADS(idea.title, inventorProfile, today);
      const specification = generateSpecification(idea.title, usptoContent, today);
      const drawings = generateDrawings(idea.title, usptoContent.drawingDescriptions || [], { inventorName: inventorProfile.inventorName });
      const declaration = generateDeclaration(idea.title, inventorProfile, today);

      // Generate combined PDF
      const combined = combinePDFs(coverSheet, ads, specification, drawings, declaration);

      // Create acronym from title
      const acronym = idea.title
        .split(" ")
        .slice(0, 3)
        .map(word => word.charAt(0).toUpperCase())
        .join("");

      // Create ZIP file
      const zip = new JSZip();
      
      // Use arraybuffer for Node.js compatibility
      zip.file("01_Provisional_Cover_Sheet_" + acronym + ".pdf", coverSheet.output("arraybuffer"));
      zip.file("02_Application_Data_Sheet_" + acronym + ".pdf", ads.output("arraybuffer"));
      zip.file("03_Specification_Claims_Abstract_" + acronym + ".pdf", specification.output("arraybuffer"));
      zip.file("04_Drawings_" + acronym + ".pdf", drawings.output("arraybuffer"));
      zip.file("05_Declaration_" + acronym + ".pdf", declaration.output("arraybuffer"));
      zip.file("00_COMBINED_FULL_PACKAGE_" + acronym + ".pdf", combined.output("arraybuffer"));

      // Add README
      const readmeContent = "USPTO PROVISIONAL PATENT APPLICATION PACKAGE\n\n" +
        "Title: " + idea.title + "\n" +
        "Generated: " + today + "\n\n" +
        "FILES INCLUDED:\n" +
        "1. 01_Provisional_Cover_Sheet_" + acronym + ".pdf - Form SB/16\n" +
        "2. 02_Application_Data_Sheet_" + acronym + ".pdf - ADS form\n" +
        "3. 03_Specification_Claims_Abstract_" + acronym + ".pdf - Main technical document\n" +
        "4. 04_Drawings_" + acronym + ".pdf - 10 figure descriptions\n" +
        "5. 05_Declaration_" + acronym + ".pdf - Inventor declaration\n" +
        "6. 00_COMBINED_FULL_PACKAGE_" + acronym + ".pdf - ALL 5 DOCUMENTS COMBINED\n\n" +
        "FILING INSTRUCTIONS:\n" +
        "1. Review all documents carefully\n" +
        "2. Sign the declaration (document 05)\n" +
        "3. File electronically at USPTO.gov or mail to USPTO\n" +
        "4. Keep a copy for your records\n\n" +
        "For more information, visit www.uspto.gov";

      zip.file("README_" + acronym + ".txt", readmeContent);

      // Generate ZIP
      const zipBuffer = await zip.generateAsync({ type: "nodebuffer" });

      // Send ZIP file
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", "attachment; filename=" + acronym + "_USPTO_PACKAGE.zip");
      res.send(zipBuffer);

    } catch (error) {
      console.error("Error in /api/patents/:patentId/ideas/:ideaId/generate-uspto:", error);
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

  // AI Polish Description endpoint
  app.post("/api/polish", async (req, res) => {
    try {
      const { text, mode } = req.body;
      
      if (!text || typeof text !== 'string' || text.trim().length === 0) {
        res.status(400).json({ error: "Text is required" });
        return;
      }

      const validModes = ['polish', 'rewrite', 'expand'];
      const polishMode = validModes.includes(mode) ? mode : 'polish';

      const { polishDescription } = await import("./openai");
      
      const polishedText = await polishDescription(text, polishMode);
      
      res.json({ text: polishedText });
    } catch (error) {
      console.error("Error in /api/polish:", error);
      res.status(500).json({ error: "Failed to polish description" });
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
      const userId = (req.session as any).userId;
      const isAdminUser = (req.session as any).isAdmin === true;
      const { industry } = req.params;
      
      // Parse and validate optional count parameter
      let count: number | null = null;
      if (req.query.count) {
        const countParam = parseInt(req.query.count as string);
        if (isNaN(countParam) || countParam <= 0 || countParam > 1000) {
          res.status(400).json({ 
            error: "Invalid count parameter. Must be a positive integer between 1 and 1000." 
          });
          return;
        }
        count = countParam;
      }
      
      // Admins can see all patents, regular users see only their own
      const allPatents = isAdminUser 
        ? await storage.getPatents() 
        : await storage.getPatents(userId);
      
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
      
      // Calculate aggregate metrics (always based on all ideas)
      const ideas = industryPatents.flatMap(p => p.ideas);
      const totalIdeas = ideas.length;
      
      const avgNovelty = ideas.reduce((sum, i) => sum + (i.scores?.novelty || 0), 0) / totalIdeas;
      const avgDefensibility = ideas.reduce((sum, i) => sum + (i.scores?.defensibility || 0), 0) / totalIdeas;
      const avgSpeedToClaim = ideas.reduce((sum, i) => sum + (i.scores?.speedToClaim || 5), 0) / totalIdeas;
      
      const totalMarketValue = ideas.reduce((sum, i) => {
        return sum + parseMarketValue(i.scores?.marketValue || "$0");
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
        count, // Pass the count to the PDF generator
      });
      
      // Send PDF
      const filename = `${industry.replace(/[^a-zA-Z0-9]/g, '_')}_Portfolio_Summary.pdf`;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(pdfBuffer);
      
      // Record the PDF download in share history
      try {
        await storage.createPdfShareHistory({
          userId,
          industry,
          sharedWith: "Self (Downloaded)",
          shareMethod: "download",
        });
      } catch (shareHistoryError) {
        console.error("Failed to record PDF share history:", shareHistoryError);
        // Don't fail the request if share history fails
      }
      
    } catch (error) {
      console.error("Error in /api/industry-summary/:industry:", error);
      res.status(500).json({ error: "Failed to generate industry summary" });
    }
  });

  // Generate PDF for latest patent ideas (for expert sharing)
  app.get("/api/latest-patents-pdf", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const isAdminUser = (req.session as any).isAdmin === true;
      
      // Parse count parameter (default 20)
      const count = Math.min(Math.max(parseInt(req.query.count as string) || 20, 1), 100);
      
      // Get patents
      const allPatents = isAdminUser 
        ? await storage.getPatents() 
        : await storage.getPatents(userId);
      
      // Sort by date and get latest
      const latestPatents = [...allPatents]
        .sort((a, b) => {
          const dateA = new Date(a.generatedAt || 0).getTime();
          const dateB = new Date(b.generatedAt || 0).getTime();
          return dateB - dateA;
        })
        .slice(0, count);
      
      if (latestPatents.length === 0) {
        res.status(404).json({ error: "No patents found" });
        return;
      }
      
      // Generate PDF using the industry summary generator
      const { generateIndustrySummaryPDF } = await import("./industry-summary-pdf");
      
      // Collect all ideas from latest patents
      const ideas = latestPatents.flatMap(p => p.ideas || []);
      const totalIdeas = ideas.length;
      
      const avgNovelty = ideas.reduce((sum, i) => sum + (i.scores?.novelty || 0), 0) / Math.max(totalIdeas, 1);
      const avgDefensibility = ideas.reduce((sum, i) => sum + (i.scores?.defensibility || 0), 0) / Math.max(totalIdeas, 1);
      const avgSpeedToClaim = ideas.reduce((sum, i) => sum + (i.scores?.speedToClaim || 5), 0) / Math.max(totalIdeas, 1);
      
      const pdfBuffer = await generateIndustrySummaryPDF({
        industry: "Latest Ideas",
        patents: latestPatents,
        totalIdeas,
        avgNovelty: avgNovelty.toFixed(1),
        avgDefensibility: avgDefensibility.toFixed(1),
        avgSpeedToClaim: avgSpeedToClaim.toFixed(1),
        totalMarketValue: 0, // Multiple industries, no single total
        count: null, // Include all ideas from selected patents
      });
      
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="Latest_Patent_Ideas_${new Date().toISOString().split('T')[0]}.pdf"`);
      res.send(pdfBuffer);
      
    } catch (error) {
      console.error("Error in /api/latest-patents-pdf:", error);
      res.status(500).json({ error: "Failed to generate PDF" });
    }
  });

  // Generate PDF for a single patent
  app.get("/api/patents/:id/pdf", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const isAdminUser = (req.session as any).isAdmin === true;
      const { id } = req.params;
      
      // Get the specific patent
      const patent = await storage.getPatentById(id);
      
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }
      
      // Check if user has access to this patent (admins can see all, users can see their own)
      if (!isAdminUser && patent.userId !== userId) {
        res.status(403).json({ error: "Unauthorized" });
        return;
      }
      
      // Generate PDF
      const { generatePatentDetailPDF } = await import("./patent-detail-pdf");
      const pdfBuffer = await generatePatentDetailPDF(patent);
      
      // Send PDF
      const filename = `Patent_${patent.request.industry.replace(/[^a-zA-Z0-9]/g, '_')}_${patent.id.substring(0, 8)}.pdf`;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(pdfBuffer);
      
    } catch (error) {
      console.error("Error in /api/patents/:id/pdf:", error);
      res.status(500).json({ error: "Failed to generate patent PDF" });
    }
  });

  // Generate PDF for a single patent idea
  app.get("/api/patents/:patentId/ideas/:ideaId/pdf", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const isAdminUser = (req.session as any).isAdmin === true;
      const { patentId, ideaId } = req.params;
      
      // Get the specific patent
      const patent = await storage.getPatentById(patentId);
      
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }
      
      // Check if user has access to this patent
      if (!isAdminUser && patent.userId !== userId) {
        res.status(403).json({ error: "Unauthorized" });
        return;
      }
      
      // Find the specific idea
      const idea = patent.ideas.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }
      
      // Generate PDF for single idea
      const { generateSingleIdeaPDF } = await import("./patent-detail-pdf");
      const pdfBuffer = await generateSingleIdeaPDF(patent, idea);
      
      // Send PDF
      const sanitizedTitle = idea.title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
      const filename = `Patent_Idea_${sanitizedTitle}_${ideaId.substring(0, 8)}.pdf`;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(pdfBuffer);
      
    } catch (error) {
      console.error("Error in /api/patents/:patentId/ideas/:ideaId/pdf:", error);
      res.status(500).json({ error: "Failed to generate idea PDF" });
    }
  });

  // Get PDF share history for a specific industry
  app.get("/api/pdf-share-history/:industry", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { industry } = req.params;
      
      const shareHistory = await storage.getPdfShareHistory(userId, industry);
      res.json(shareHistory);
    } catch (error) {
      console.error("Error in GET /api/pdf-share-history/:industry:", error);
      res.status(500).json({ error: "Failed to fetch share history" });
    }
  });

  // Get all PDF share history for current user
  app.get("/api/pdf-share-history", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      
      const shareHistory = await storage.getAllPdfShareHistory(userId);
      res.json(shareHistory);
    } catch (error) {
      console.error("Error in GET /api/pdf-share-history:", error);
      res.status(500).json({ error: "Failed to fetch share history" });
    }
  });

  // ============================================================================
  // EXPERT JOB BOARD API ENDPOINTS
  // ============================================================================

  // PUBLIC ENDPOINTS

  // 0. GET /api/industries - List all industries
  app.get("/api/industries", async (req, res) => {
    try {
      const industries = await storage.getIndustries();
      res.json(industries);
    } catch (error) {
      console.error("Error in GET /api/industries:", error);
      res.status(500).json({ error: "Failed to fetch industries" });
    }
  });

  // 1. GET /api/jobs - List all open jobs with filters
  app.get("/api/jobs", async (req, res) => {
    try {
      const { industryId, status, limit, offset } = req.query;
      
      const filters = {
        industryId: industryId as string | undefined,
        status: status as string | undefined,
        limit: limit ? parseInt(limit as string) : 20,
        offset: offset ? parseInt(offset as string) : 0,
      };

      const [jobs, industries] = await Promise.all([
        storage.listJobPostings(filters),
        storage.getIndustries(),
      ]);
      
      // Create industry lookup map for fast access
      const industryMap = new Map(industries.map(ind => [ind.id, ind.name]));
      
      // Return job summaries with pagination metadata and industry names
      const jobSummaries = jobs.map(job => ({
        id: job.id,
        jobNumber: job.jobNumber,
        title: job.title,
        industry: industryMap.get(job.industryId) || "Unknown",
        industryId: job.industryId,
        payMin: job.payMin,  // Keep consistent with schema naming
        payMax: job.payMax,  // Keep consistent with schema naming
        description: job.htmlContent,
        postedAt: job.postedAt,
        applicantCount: job.applicantCount,
        viewCount: job.viewCount,
        status: job.status,
      }));

      res.json({
        jobs: jobSummaries,
        pagination: {
          total: jobSummaries.length,
          limit: filters.limit,
          offset: filters.offset,
        },
      });
    } catch (error) {
      console.error("Error in GET /api/jobs:", error);
      res.status(500).json({ error: "Failed to fetch jobs" });
    }
  });

  // 2. GET /api/jobs/:id - Get full job posting details
  app.get("/api/jobs/:id", async (req, res) => {
    try {
      const job = await storage.getJobPostingById(req.params.id);
      
      if (!job) {
        res.status(404).json({ error: "Job posting not found" });
        return;
      }

      res.json(job);
    } catch (error) {
      console.error("Error in GET /api/jobs/:id:", error);
      res.status(500).json({ error: "Failed to fetch job posting" });
    }
  });

  // 3. POST /api/jobs/:id/view - Increment view count
  app.post("/api/jobs/:id/view", async (req, res) => {
    try {
      const jobId = req.params.id;
      
      // Check if job exists
      const job = await storage.getJobPostingById(jobId);
      if (!job) {
        res.status(404).json({ error: "Job posting not found" });
        return;
      }

      // Increment view count
      await storage.incrementJobViewCount(jobId);
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error in POST /api/jobs/:id/view:", error);
      res.status(500).json({ error: "Failed to increment view count" });
    }
  });

  // 4. POST /api/jobs/:id/apply - Submit expert application
  app.post("/api/jobs/:id/apply", async (req, res) => {
    try {
      const jobPostingId = req.params.id;

      // Validate request body
      const validatedData = insertExpertApplicationSchema.parse({
        ...req.body,
        jobPostingId,
      });

      // Check if job exists
      const job = await storage.getJobPostingById(jobPostingId);
      if (!job) {
        res.status(404).json({ error: "Job posting not found" });
        return;
      }

      // Check for duplicate application
      const existingApplication = await storage.getExpertApplicationByJobAndEmail(
        jobPostingId,
        validatedData.email
      );

      if (existingApplication) {
        res.status(400).json({ error: "You have already applied to this job" });
        return;
      }

      // Create application
      const application = await storage.createExpertApplication(validatedData);

      // Increment job's applicant count
      await storage.incrementApplicantCount(jobPostingId);

      // Send confirmation email
      try {
        const emailTemplate = createApplicationReceivedEmail(
          application.fullName,
          application.email,
          job.title
        );
        await sendEmail(emailTemplate);
      } catch (emailError) {
        console.error("Failed to send confirmation email:", emailError);
        // Don't fail the request if email fails - application was already created
      }

      res.status(201).json({
        success: true,
        applicationId: application.id,
        message: "Application submitted successfully",
      });
    } catch (error) {
      console.error("Error in POST /api/jobs/:id/apply:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid application data", details: error.errors });
      } else if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to submit application" });
      }
    }
  });

  // EXPERT PROFILE ENDPOINTS
  
  // GET /api/expert/profile - Get expert profile for authenticated user
  app.get("/api/expert/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      
      const profile = await storage.getExpertProfileByUserId(userId);
      
      if (!profile) {
        res.status(404).json({ error: "Expert profile not found" });
        return;
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error in GET /api/expert/profile:", error);
      res.status(500).json({ error: "Failed to fetch expert profile" });
    }
  });

  // POST /api/expert/profile - Create expert profile for authenticated user
  app.post("/api/expert/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const validatedData = insertExpertProfileSchema.parse(req.body);
      
      // Check if profile already exists for this user
      const existingProfile = await storage.getExpertProfileByUserId(userId);
      if (existingProfile) {
        res.status(400).json({ error: "Expert profile already exists for this user" });
        return;
      }
      
      const profile = await storage.createExpertProfile(validatedData, userId);
      
      res.status(201).json(profile);
    } catch (error) {
      console.error("Error in POST /api/expert/profile:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid profile data", details: error.errors });
      } else if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to create expert profile" });
      }
    }
  });

  // PUT /api/expert/profile - Update expert profile for authenticated user
  app.put("/api/expert/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const validatedData = updateExpertProfileSchema.parse(req.body);
      
      // Check if profile exists
      const existingProfile = await storage.getExpertProfileByUserId(userId);
      if (!existingProfile) {
        res.status(404).json({ error: "Expert profile not found" });
        return;
      }
      
      const updatedProfile = await storage.updateExpertProfile(userId, validatedData);
      
      res.json(updatedProfile);
    } catch (error) {
      console.error("Error in PUT /api/expert/profile:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid profile data", details: error.errors });
      } else if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to update expert profile" });
      }
    }
  });

  // ADMIN ENDPOINTS (with authentication middleware)

  // CRITICAL: Regenerate job descriptions to remove "patent" references
  app.post("/api/admin/jobs/regenerate-all", isAdmin, async (req, res) => {
    try {
      const jobs = await storage.listJobPostings({});
      let updatedCount = 0;
      let errorCount = 0;

      console.log(`Starting regeneration of ${jobs.length} job descriptions...`);

      for (const job of jobs) {
        try {
          // Skip jobs without patent IDs
          if (!job.patentId) {
            console.error(`Job ${job.id} has no patent ID`);
            errorCount++;
            continue;
          }
          
          // Get the patent to extract industry/subdomain info
          const patent = await storage.getPatentById(job.patentId);
          if (!patent) {
            console.error(`Patent not found for job ${job.id}`);
            errorCount++;
            continue;
          }

          // Extract market value and complexity from scores object
          const firstIdea = patent.ideas?.[0];
          const marketValue = firstIdea?.scores?.marketValue || "$5M";
          const complexityScore = Math.floor((
            (firstIdea?.scores?.novelty || 5) +
            (firstIdea?.scores?.defensibility || 5)
          ) / 2);

          // Regenerate the job description
          const newJobDesc = await generateVagueJobDescription(
            patent.request.industry,
            patent.request.subdomain || "",
            patent.request.problem.substring(0, 100), // First 100 chars as hint
            marketValue,
            complexityScore
          );

          // Update the job posting
          await storage.updateJobPosting(job.id, {
            title: newJobDesc.title,
            htmlContent: newJobDesc.description,
          });

          updatedCount++;
          console.log(`Updated job ${job.id} (${updatedCount}/${jobs.length})`);
        } catch (error) {
          console.error(`Error regenerating job ${job.id}:`, error);
          errorCount++;
        }
      }

      res.json({
        success: true,
        totalJobs: jobs.length,
        updated: updatedCount,
        errors: errorCount,
      });
    } catch (error) {
      console.error("Error in POST /api/admin/jobs/regenerate-all:", error);
      res.status(500).json({ error: "Failed to regenerate job descriptions" });
    }
  });

  // 4. GET /api/admin/jobs - List all jobs with stats
  app.get("/api/admin/jobs", isAdmin, async (req, res) => {
    try {
      // Get all jobs with no filters
      const jobs = await storage.listJobPostings({});

      res.json(jobs);
    } catch (error) {
      console.error("Error in GET /api/admin/jobs:", error);
      res.status(500).json({ error: "Failed to fetch jobs" });
    }
  });

  // 5. GET /api/admin/applications - List all applications
  app.get("/api/admin/applications", isAdmin, async (req, res) => {
    try {
      const { jobPostingId, status, limit, offset } = req.query;

      const filters = {
        jobPostingId: jobPostingId as string | undefined,
        status: status as string | undefined,
        limit: limit ? parseInt(limit as string) : undefined,
        offset: offset ? parseInt(offset as string) : undefined,
      };

      const applications = await storage.listExpertApplications(filters);

      res.json(applications);
    } catch (error) {
      console.error("Error in GET /api/admin/applications:", error);
      res.status(500).json({ error: "Failed to fetch applications" });
    }
  });

  // 6. PUT /api/admin/applications/:id - Update application status
  app.put("/api/admin/applications/:id", isAdmin, async (req, res) => {
    try {
      const applicationId = req.params.id;
      const { status, adminNotes } = req.body;

      // Validate status enum
      const validStatuses = ["submitted", "reviewing", "accepted", "rejected"];
      if (status && !validStatuses.includes(status)) {
        res.status(400).json({ 
          error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` 
        });
        return;
      }

      // Update application status
      await storage.updateExpertApplicationStatus(
        applicationId,
        status,
        adminNotes
      );

      // Send status update email
      if (status) {
        try {
          // Get application details for email
          const application = await storage.getExpertApplicationById(applicationId);
          if (application) {
            const job = await storage.getJobPostingById(application.jobPostingId);
            if (job) {
              const emailTemplate = createApplicationStatusEmail(
                application.fullName,
                application.email,
                job.title,
                status,
                adminNotes
              );
              await sendEmail(emailTemplate);
            }
          }
        } catch (emailError) {
          console.error("Failed to send status update email:", emailError);
          // Don't fail the request if email fails - status was already updated
        }
      }

      res.json({ success: true, message: "Application updated successfully" });
    } catch (error) {
      console.error("Error in PUT /api/admin/applications/:id:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to update application" });
      }
    }
  });

  // 7. PUT /api/admin/jobs/:id - Update job posting status
  app.put("/api/admin/jobs/:id", isAdmin, async (req, res) => {
    try {
      const jobId = req.params.id;
      const { status } = req.body;

      // Validate status enum
      const validStatuses = ["draft", "open", "closed", "filled"];
      if (!status || !validStatuses.includes(status)) {
        res.status(400).json({ 
          error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` 
        });
        return;
      }

      // Update job posting status
      await storage.updateJobPostingStatus(jobId, status);

      res.json({ success: true, message: "Job status updated successfully" });
    } catch (error) {
      console.error("Error in PUT /api/admin/jobs/:id:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to update job status" });
      }
    }
  });

  // 8. POST /api/admin/login - Admin login
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { username, password } = req.body;

      // Admin credentials from environment variables
      const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
      const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

      if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        // Get the actual admin user from database
        const adminUser = await storage.getUserByUsername(ADMIN_USERNAME);
        if (!adminUser) {
          console.log(`[ADMIN LOGIN] Failed - Admin user not found in database`);
          res.status(500).json({ error: "Admin user not found in database" });
          return;
        }
        
        // Generate a simple token (in production, use JWT or similar)
        const token = randomUUID();
        
        // Store the token in memory
        storeAdminToken(token);
        
        // Set session flags for admin with actual user ID
        (req.session as any).isAdmin = true;
        (req.session as any).userId = adminUser.id;
        
        console.log(`[ADMIN LOGIN] Success - Token generated: ${token}, User ID: ${adminUser.id}`);
        
        res.json({ 
          success: true, 
          token,
          username: ADMIN_USERNAME,
          isAdmin: true
        });
      } else {
        console.log(`[ADMIN LOGIN] Failed - Invalid credentials`);
        res.status(401).json({ error: "Invalid credentials" });
      }
    } catch (error) {
      console.error("Error in POST /api/admin/login:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  // ============ User Management Routes ============
  
  // GET /api/admin/users - Get all users
  app.get("/api/admin/users", isAdmin, async (req, res) => {
    try {
      const allUsers = await storage.getAllUsers();
      // Return users without password field
      const safeUsers = allUsers.map(({ password, ...user }) => user);
      res.json(safeUsers);
    } catch (error) {
      console.error("Error in GET /api/admin/users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // GET /api/admin/users/pending - Get users pending approval
  app.get("/api/admin/users/pending", isAdmin, async (req, res) => {
    try {
      const pendingUsers = await storage.getPendingUsers();
      // Return users without password field
      const safeUsers = pendingUsers.map(({ password, ...user }) => user);
      res.json(safeUsers);
    } catch (error) {
      console.error("Error in GET /api/admin/users/pending:", error);
      res.status(500).json({ error: "Failed to fetch pending users" });
    }
  });

  // PATCH /api/admin/users/:id/approve - Approve a user and optionally set role
  app.patch("/api/admin/users/:id/approve", isAdmin, async (req, res) => {
    try {
      const userId = req.params.id;
      const { role } = req.body;
      
      // Validate role if provided
      const validRoles = ["visitor", "inventor", "expert", "investor", "admin"];
      if (role && !validRoles.includes(role)) {
        res.status(400).json({ 
          error: `Invalid role. Must be one of: ${validRoles.join(", ")}` 
        });
        return;
      }
      
      const updatedUser = await storage.updateUserApproval(userId, true, role);
      
      if (!updatedUser) {
        res.status(404).json({ error: "User not found" });
        return;
      }
      
      // Return user without password
      const { password, ...safeUser } = updatedUser;
      res.json({ success: true, message: "User approved successfully", user: safeUser });
    } catch (error) {
      console.error("Error in PATCH /api/admin/users/:id/approve:", error);
      res.status(500).json({ error: "Failed to approve user" });
    }
  });

  // PATCH /api/admin/users/:id/reject - Reject/unapprove a user
  app.patch("/api/admin/users/:id/reject", isAdmin, async (req, res) => {
    try {
      const userId = req.params.id;
      
      const updatedUser = await storage.updateUserApproval(userId, false);
      
      if (!updatedUser) {
        res.status(404).json({ error: "User not found" });
        return;
      }
      
      const { password, ...safeUser } = updatedUser;
      res.json({ success: true, message: "User access revoked", user: safeUser });
    } catch (error) {
      console.error("Error in PATCH /api/admin/users/:id/reject:", error);
      res.status(500).json({ error: "Failed to reject user" });
    }
  });

  // PATCH /api/admin/users/:id/role - Update user role
  app.patch("/api/admin/users/:id/role", isAdmin, async (req, res) => {
    try {
      const userId = req.params.id;
      const { role } = req.body;
      
      const validRoles = ["visitor", "inventor", "expert", "investor", "admin"];
      if (!role || !validRoles.includes(role)) {
        res.status(400).json({ 
          error: `Role is required and must be one of: ${validRoles.join(", ")}` 
        });
        return;
      }
      
      // Get current user approval status
      const existingUser = await storage.getUserById(userId);
      if (!existingUser) {
        res.status(404).json({ error: "User not found" });
        return;
      }
      
      const updatedUser = await storage.updateUserApproval(userId, existingUser.isApproved, role);
      
      if (!updatedUser) {
        res.status(404).json({ error: "User not found" });
        return;
      }
      
      const { password, ...safeUser } = updatedUser;
      res.json({ success: true, message: "User role updated successfully", user: safeUser });
    } catch (error) {
      console.error("Error in PATCH /api/admin/users/:id/role:", error);
      res.status(500).json({ error: "Failed to update user role" });
    }
  });

  // ============ End User Management Routes ============

  // 9. POST /api/admin/jobs/manual - Create manual job posting
  app.post("/api/admin/jobs/manual", isAdmin, async (req, res) => {
    try {
      const { industryId, title, payMin, payMax, yearsExperience, description } = req.body;

      // Validate required fields
      if (!industryId || !title || !payMin || !payMax || !yearsExperience || !description) {
        res.status(400).json({ 
          error: "Missing required fields: industryId, title, payMin, payMax, yearsExperience, description" 
        });
        return;
      }

      // Create job posting manually
      const jobNumber = `JOB-${Date.now()}`;
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30); // Expires in 30 days
      
      const jobPosting = await storage.createManualJobPosting({
        jobNumber,
        industryId,
        title,
        payMin: parseInt(payMin),
        payMax: parseInt(payMax),
        yearsExperience: parseInt(yearsExperience),
        htmlContent: description,
        estimatedHours: 40, // Default
        complexityScore: 50, // Default
        complexityMultiplier: 100, // Default
        confidenceScore: 75, // Default
        expiresAt,
        status: "open",
      });

      res.status(201).json({ 
        success: true, 
        job: jobPosting,
        message: "Manual job posting created successfully" 
      });
    } catch (error) {
      console.error("Error in POST /api/admin/jobs/manual:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to create manual job posting" });
      }
    }
  });

  // 10. DELETE /api/admin/jobs/:id - Delete job posting
  app.delete("/api/admin/jobs/:id", isAdmin, async (req, res) => {
    try {
      const jobId = req.params.id;

      // Check if job exists
      const job = await storage.getJobPostingById(jobId);
      if (!job) {
        res.status(404).json({ error: "Job posting not found" });
        return;
      }

      // Delete the job posting
      await storage.deleteJobPosting(jobId);

      res.json({ success: true, message: "Job posting deleted successfully" });
    } catch (error) {
      console.error("Error in DELETE /api/admin/jobs/:id:", error);
      if (error instanceof Error) {
        res.status(400).json({ error: error.message });
      } else {
        res.status(500).json({ error: "Failed to delete job posting" });
      }
    }
  });

  // USER JOB GENERATION ENDPOINT

  // 11. POST /api/jobs/generate-from-patents - Generate expert opportunities from user's patents
  app.post("/api/jobs/generate-from-patents", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      
      // Get all user's patents
      const patents = await storage.getPatents(userId);
      
      if (patents.length === 0) {
        res.status(400).json({ 
          error: "No patents found. Please create some patent ideas first." 
        });
        return;
      }

      // Get all industries for mapping
      const industries = await storage.getIndustries();
      const industryMap = new Map(industries.map((i: any) => [i.name, i.id]));

      const createdJobs = [];
      const errors = [];

      // Process each patent that doesn't already have a job
      for (const patent of patents) {
        try {
          // Check if job already exists for this patent
          const existingJob = await storage.getJobPostingByPatentId(patent.id);
          if (existingJob) {
            console.log(`[Job Generation] Patent ${patent.id} already has job posting`);
            continue;
          }

          // Parse patent ideas to get the first one
          const ideas = typeof patent.ideas === 'string' 
            ? JSON.parse(patent.ideas) 
            : patent.ideas;
          
          if (!Array.isArray(ideas) || ideas.length === 0) {
            errors.push({ patentId: patent.id, error: "No ideas found in patent" });
            continue;
          }

          const idea = ideas[0]; // Use first idea for job generation

          // Extract key info WITHOUT revealing the solution
          const problemHint = patent.request.problem.substring(0, 100); // Just a hint
          const marketValue = idea.scores?.marketValue || "$1M";
          const complexityScore = Math.round((idea.scores?.novelty || 5) * 0.7 + (idea.scores?.defensibility || 5) * 0.3);

          // Generate vague but compelling job description using AI
          const jobData = await generateVagueJobDescription(
            patent.request.industry,
            patent.request.subdomain,
            problemHint,
            marketValue,
            complexityScore
          );

          // Find industry ID
          const industryId = industryMap.get(patent.request.industry);
          if (!industryId) {
            errors.push({ patentId: patent.id, error: `Industry not found: ${patent.request.industry}` });
            continue;
          }

          // Calculate pay based on complexity (aligned with real-world expert rates)
          const basePayMin = 50 + (complexityScore * 3); // $50-$80/hr base
          const basePayMax = basePayMin + 30;
          
          // Market value multiplier (modest adjustment)
          const marketMultiplier = marketValue.includes('M') 
            ? Math.min(parseInt(marketValue.replace(/[^0-9]/g, '')) / 20, 1.5) 
            : 1;
          
          const payMin = Math.round(basePayMin * marketMultiplier);
          const payMax = Math.round(basePayMax * marketMultiplier);

          // Create job posting
          const jobNumber = `JOB-PAT-${Date.now()}-${patent.id.substring(0, 8)}`;
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

          // Build HTML content from description
          const htmlContent = `
            <div class="job-description">
              <h3>About This Opportunity</h3>
              ${jobData.description.split('\n').map(p => `<p>${p}</p>`).join('\n')}
              
              <h3>Required Expertise</h3>
              <ul>
                ${jobData.requiredExpertise.map(exp => `<li>${exp}</li>`).join('\n')}
              </ul>
              
              <h3>Confidentiality Notice</h3>
              <p>This is a confidential patent development project. Specific technical details will be shared only with selected experts under NDA.</p>
            </div>
          `;

          const job = await storage.createJobPosting({
            jobNumber,
            patentId: patent.id,
            industryId,
            title: jobData.title,
            htmlContent,
            payMin,
            payMax,
            estimatedHours: 15 + (complexityScore * 2), // 15-35 hours
            yearsExperience: Math.min(Math.floor(complexityScore / 2), 10), // 0-10 years
            complexityScore,
            complexityMultiplier: 100,
            confidenceScore: Math.min(idea.scores?.novelty || 70, 90),
            expiresAt,
            status: "open" as const,
          });

          createdJobs.push(job);
          console.log(`[Job Generation] Created job ${job.id} for patent ${patent.id}`);

        } catch (error) {
          console.error(`[Job Generation] Error processing patent ${patent.id}:`, error);
          errors.push({ 
            patentId: patent.id, 
            error: error instanceof Error ? error.message : "Unknown error" 
          });
        }
      }

      res.json({
        success: true,
        created: createdJobs.length,
        skipped: patents.length - createdJobs.length - errors.length,
        errors: errors.length,
        jobs: createdJobs,
        errorDetails: errors.length > 0 ? errors : undefined
      });

    } catch (error) {
      console.error("Error in POST /api/jobs/generate-from-patents:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to generate job opportunities" 
      });
    }
  });

  // ADMIN BULK JOB GENERATION
  
  // POST /api/admin/regenerate-industry-jobs - Admin endpoint to create ONE job per industry
  app.post("/api/admin/regenerate-industry-jobs", isAdmin, async (req, res) => {
    try {
      console.log("[Admin] Regenerating industry jobs - ONE per industry");
      
      // Get all industries
      const industries = await storage.getIndustries();
      
      // Get all patents to find which industries have patents
      const allPatents = await storage.getPatents();
      
      // Group patents by industry
      const patentsByIndustry = new Map<string, any[]>();
      for (const patent of allPatents) {
        const industry = patent.request?.industry;
        if (!industry) continue;
        if (!patentsByIndustry.has(industry)) {
          patentsByIndustry.set(industry, []);
        }
        patentsByIndustry.get(industry)!.push(patent);
      }
      
      const createdJobs = [];
      const skippedIndustries = [];
      
      // For each industry that has patents, create/update ONE job
      for (const industry of industries) {
        const patents = patentsByIndustry.get(industry.name) || [];
        
        if (patents.length === 0) {
          skippedIndustries.push(industry.name);
          continue;
        }
        
        // Check if this industry already has an open job
        const existingJobs = await storage.listJobPostings({ 
          industryId: industry.id,
          status: "open"
        });
        
        if (existingJobs.length > 0) {
          // Update the existing job's patent count
          const job = existingJobs[0];
          await storage.updateJobPosting(job.id, { 
            patentCount: patents.length,
            updatedAt: new Date()
          });
          console.log(`[Admin] Updated existing job for ${industry.name} - ${patents.length} patents`);
          createdJobs.push({ industry: industry.name, jobId: job.id, action: "updated", patentCount: patents.length });
        } else {
          // Create a new industry-wide job
          const avgComplexity = Math.round(
            patents.reduce((sum, p) => {
              const ideas = typeof p.ideas === 'string' ? JSON.parse(p.ideas) : p.ideas;
              const firstIdea = ideas[0];
              return sum + (firstIdea?.scores?.defensibility || 5);
            }, 0) / patents.length
          );
          
          const payMultiplier = 1 + (avgComplexity - 5) * 0.1;
          const payMin = Math.round(industry.basePayMin * payMultiplier);
          const payMax = Math.round(industry.basePayMax * payMultiplier);
          
          // Generate vague job description
          const jobData = await generateVagueJobDescription(
            industry.name,
            `${patents.length} innovation opportunities`,
            `Exciting opportunities across ${industry.name}`,
            "$10M+",
            avgComplexity
          );
          
          // Create job number
          const now = new Date();
          const year = now.getFullYear();
          const month = String(now.getMonth() + 1).padStart(2, '0');
          const jobNumber = `AIVH-${industry.slug.toUpperCase()}-${year}-${month}-001`;
          
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + 90); // 90 days
          
          const htmlContent = `
            <div class="job-description">
              <h3>About This Opportunity</h3>
              <p>${jobData.description}</p>
              
              <h3>What We're Looking For</h3>
              <ul>
                ${jobData.requiredExpertise.map(exp => `<li>${exp}</li>`).join('')}
              </ul>
              
              <h3>Opportunity Details</h3>
              <p>This represents ${patents.length} cutting-edge innovation${patents.length > 1 ? 's' : ''} in ${industry.name}. We're seeking experts to validate and refine breakthrough concepts with massive market potential.</p>
            </div>
          `;
          
          const newJob = await storage.createJobPosting({
            jobNumber,
            patentId: null, // Industry-wide job, not tied to a specific patent
            industryId: industry.id,
            title: jobData.title,
            htmlContent,
            payMin,
            payMax,
            estimatedHours: 40,
            yearsExperience: 5,
            complexityScore: avgComplexity,
            complexityMultiplier: Math.round(payMultiplier * 100),
            confidenceScore: 85,
            patentCount: patents.length,
            expiresAt,
            status: "open"
          });
          
          console.log(`[Admin] Created new job for ${industry.name} - ${patents.length} patents - Job ID: ${newJob.id}`);
          createdJobs.push({ industry: industry.name, jobId: newJob.id, action: "created", patentCount: patents.length });
        }
      }
      
      res.json({
        success: true,
        created: createdJobs,
        skipped: skippedIndustries,
        message: `Successfully processed ${createdJobs.length} industry jobs`
      });
    } catch (error) {
      console.error("Error in POST /api/admin/regenerate-industry-jobs:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to regenerate industry jobs" 
      });
    }
  });

  // POST /api/admin/generate-all-jobs - Admin endpoint to bulk generate jobs for ALL patents
  app.post("/api/admin/generate-all-jobs", isAuthenticated, async (req, res) => {
    try {
      const isAdminUser = (req.session as any).isAdmin === true;
      
      if (!isAdminUser) {
        res.status(403).json({ error: "Admin access required" });
        return;
      }
      
      // Get ALL patents in the system (no userId filter)
      const allPatents = await storage.getPatents();
      
      if (allPatents.length === 0) {
        res.status(400).json({ error: "No patents found in the system" });
        return;
      }

      // Get all industries for mapping
      const industries = await storage.getIndustries();
      const industryMap = new Map(industries.map((i: any) => [i.name, i.id]));

      const createdJobs = [];
      const skippedJobs = [];
      const errors = [];

      console.log(`[Admin Bulk Job Generation] Processing ${allPatents.length} patents...`);

      // Process each patent
      for (const patent of allPatents) {
        try {
          // Check if job already exists for this patent
          const existingJob = await storage.getJobPostingByPatentId(patent.id);
          if (existingJob) {
            skippedJobs.push(patent.id);
            continue;
          }

          // Parse patent ideas to get the first one
          const ideas = typeof patent.ideas === 'string' 
            ? JSON.parse(patent.ideas) 
            : patent.ideas;
          
          if (!Array.isArray(ideas) || ideas.length === 0) {
            errors.push({ patentId: patent.id, error: "No ideas found in patent" });
            continue;
          }

          const idea = ideas[0];
          const industry = patent.request?.industry || idea.industry || "Technology";
          const subdomain = patent.request?.subdomain || idea.application || "";
          
          // Get industry ID
          let industryId = industryMap.get(industry);
          if (!industryId) {
            const firstIndustry = industries[0];
            industryId = firstIndustry?.id || "default-industry";
          }

          // Calculate complexity and pay (aligned with real-world expert rates)
          const complexityScore = Math.min(
            Math.max(idea.scores?.defensibility || 5, 3),
            10
          );
          
          // Realistic market rates for expert consulting ($25-60/hr range)
          const baseRate = 5;
          const payMin = Math.round(baseRate * complexityScore * 0.9);
          const payMax = Math.round(baseRate * complexityScore * 1.2);

          // Generate vague job description using AI
          const jobData = await generateVagueJobDescription(
            industry,
            subdomain,
            patent.request?.problem || "industry challenges",
            idea.market?.totalValue || "$10M+",
            complexityScore
          );

          // Create HTML content
          const htmlContent = `
            <div style="font-family: system-ui, -apple-system, sans-serif;">
              <p style="margin-bottom: 12px; line-height: 1.5;">${jobData.description}</p>
              <h4 style="margin-top: 20px; margin-bottom: 8px; font-weight: 600;">Required Expertise:</h4>
              <ul style="margin: 0; padding-left: 20px; line-height: 1.6;">
                ${jobData.requiredExpertise.map((exp: string) => `<li>${exp}</li>`).join('')}
              </ul>
            </div>
          `.trim();

          const jobNumber = `JOB-${Date.now()}-${Math.random().toString(36).substring(7)}`;
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + 45);

          const job = await storage.createJobPosting({
            jobNumber,
            patentId: patent.id,
            industryId,
            title: jobData.title,
            htmlContent,
            payMin,
            payMax,
            estimatedHours: 15 + (complexityScore * 2),
            yearsExperience: Math.min(Math.floor(complexityScore / 2), 10),
            complexityScore,
            complexityMultiplier: 100,
            confidenceScore: Math.min(idea.scores?.novelty || 70, 90),
            expiresAt,
            status: "open" as const,
          });

          createdJobs.push(job);
          console.log(`[Admin Bulk] Created job ${job.id} for patent ${patent.id}`);

        } catch (error) {
          console.error(`[Admin Bulk] Error processing patent ${patent.id}:`, error);
          errors.push({ 
            patentId: patent.id, 
            error: error instanceof Error ? error.message : "Unknown error" 
          });
        }
      }

      console.log(`[Admin Bulk Job Generation] Complete: ${createdJobs.length} created, ${skippedJobs.length} skipped, ${errors.length} errors`);

      res.json({
        success: true,
        totalPatents: allPatents.length,
        created: createdJobs.length,
        skipped: skippedJobs.length,
        errors: errors.length,
        jobs: createdJobs.slice(0, 10), // Return first 10 for preview
        errorDetails: errors.length > 0 ? errors.slice(0, 5) : undefined
      });

    } catch (error) {
      console.error("Error in POST /api/admin/generate-all-jobs:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to generate jobs" 
      });
    }
  });

  // INTERNAL ENDPOINT

  // 12. POST /api/internal/process-patent - Trigger job creation automation
  app.post("/api/internal/process-patent", async (req, res) => {
    try {
      const { patentId } = req.body;

      if (!patentId) {
        res.status(400).json({ error: "patentId is required" });
        return;
      }

      // Validate patentId exists
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Call processPatentForJobBoard from jobBoardAutomation
      const result = await processPatentForJobBoard(patentId, patent, storage);

      res.json(result);
    } catch (error) {
      console.error("Error in POST /api/internal/process-patent:", error);
      res.status(500).json({ 
        success: false, 
        error: error instanceof Error ? error.message : "Failed to process patent" 
      });
    }
  });

  // =============================================================================
  // ANALYTICS & COMPETITIVE FEATURES
  // =============================================================================

  // Art Unit Predictor
  app.post("/api/analytics/predict-art-unit", isAuthenticated, async (req, res) => {
    try {
      const { title, abstract, claims, ipcCodes } = req.body;

      if (!title || !abstract) {
        res.status(400).json({ error: "Title and abstract are required" });
        return;
      }

      const { predictArtUnit } = await import("./analytics/art-unit-predictor");
      const prediction = await predictArtUnit(title, abstract, claims || [], ipcCodes || []);

      res.json(prediction);
    } catch (error) {
      console.error("Error in POST /api/analytics/predict-art-unit:", error);
      res.status(500).json({ error: "Failed to predict art unit" });
    }
  });

  // Examiner Analytics
  app.get("/api/analytics/examiner/:examinerId", isAuthenticated, async (req, res) => {
    try {
      const { getExaminerAnalytics } = await import("./analytics/examiner-analytics");
      const profile = await getExaminerAnalytics(req.params.examinerId);

      if (!profile) {
        res.status(404).json({ error: "Examiner not found" });
        return;
      }

      res.json(profile);
    } catch (error) {
      console.error("Error in GET /api/analytics/examiner/:examinerId:", error);
      res.status(500).json({ error: "Failed to fetch examiner profile" });
    }
  });

  app.get("/api/analytics/examiners/art-unit/:artUnit", isAuthenticated, async (req, res) => {
    try {
      const { getExaminersForArtUnit } = await import("./analytics/examiner-analytics");
      const examiners = await getExaminersForArtUnit(req.params.artUnit);

      res.json({ examiners });
    } catch (error) {
      console.error("Error in GET /api/analytics/examiners/art-unit/:artUnit:", error);
      res.status(500).json({ error: "Failed to fetch examiners" });
    }
  });

  app.get("/api/analytics/examiners/search", isAuthenticated, async (req, res) => {
    try {
      const { searchExaminers } = await import("./analytics/examiner-analytics");
      const query = req.query.q as string;

      if (!query) {
        res.status(400).json({ error: "Search query is required" });
        return;
      }

      const examiners = await searchExaminers(query);
      res.json({ examiners });
    } catch (error) {
      console.error("Error in GET /api/analytics/examiners/search:", error);
      res.status(500).json({ error: "Failed to search examiners" });
    }
  });

  // Cost Calculator
  app.post("/api/analytics/calculate-cost", isAuthenticated, async (req, res) => {
    try {
      const {
        independentClaimCount,
        totalClaimCount,
        entityStatus,
        industry,
        includeProvisional,
        includeTrackOne,
        internationalStrategy,
      } = req.body;

      const { calculateLifetimeCost } = await import("./analytics/cost-calculator");
      const estimate = calculateLifetimeCost({
        entityStatus: entityStatus || "small",
        claimCount: {
          independent: independentClaimCount || 3,
          total: totalClaimCount || 20,
        },
        industry: industry,
        includeProvisional: includeProvisional !== false,
        includeTrackOne: includeTrackOne || false,
        internationalStrategy: internationalStrategy || [],
      });

      res.json(estimate);
    } catch (error) {
      console.error("Error in POST /api/analytics/calculate-cost:", error);
      res.status(500).json({ error: "Failed to calculate cost" });
    }
  });

  // USPTO Application Tracking
  app.get("/api/uspto/applications", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const applications = await storage.getUsptoApplications(userId);
      res.json({ applications });
    } catch (error) {
      console.error("Error in GET /api/uspto/applications:", error);
      res.status(500).json({ error: "Failed to fetch USPTO applications" });
    }
  });

  app.post("/api/uspto/applications", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { applicationNumber } = req.body;

      if (!applicationNumber) {
        res.status(400).json({ error: "Application number is required" });
        return;
      }

      const { syncUSPTOStatus } = await import("./integrations/uspto-sync");
      const result = await syncUSPTOStatus(applicationNumber);

      if (!result.success || !result.application) {
        res.status(400).json({ error: result.error || "Failed to fetch application" });
        return;
      }

      // Save to database
      const saved = await storage.createUsptoApplication({
        userId,
        applicationNumber: result.application.applicationNumber,
        patentNumber: result.application.patentNumber,
        status: result.application.status,
        statusDescription: result.application.statusDescription,
        filingDate: new Date(result.application.filingDate),
        statusDate: new Date(result.application.statusDate),
        examinerName: result.application.examinerName,
        artUnit: result.application.artUnit,
        title: result.application.title,
        inventors: result.application.inventors,
        pendingActions: result.application.pendingActions,
        prosecutionHistory: result.application.prosecutionHistory,
        maintenanceFees: result.application.maintenanceFees,
      });

      res.status(201).json(saved);
    } catch (error) {
      console.error("Error in POST /api/uspto/applications:", error);
      res.status(500).json({ error: "Failed to add USPTO application" });
    }
  });

  app.post("/api/uspto/applications/:id/sync", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const application = await storage.getUsptoApplicationById(req.params.id, userId);

      if (!application) {
        res.status(404).json({ error: "Application not found" });
        return;
      }

      const { syncUSPTOStatus } = await import("./integrations/uspto-sync");
      const result = await syncUSPTOStatus(application.applicationNumber);

      if (!result.success || !result.application) {
        res.status(400).json({ error: result.error || "Failed to sync application" });
        return;
      }

      // Update in database
      const updated = await storage.updateUsptoApplication(req.params.id, userId, {
        status: result.application.status,
        statusDescription: result.application.statusDescription,
        statusDate: new Date(result.application.statusDate),
        patentNumber: result.application.patentNumber,
        examinerName: result.application.examinerName,
        artUnit: result.application.artUnit,
        title: result.application.title,
        inventors: result.application.inventors,
        pendingActions: result.application.pendingActions,
        prosecutionHistory: result.application.prosecutionHistory,
        maintenanceFees: result.application.maintenanceFees,
      });

      res.json(updated);
    } catch (error) {
      console.error("Error in POST /api/uspto/applications/:id/sync:", error);
      res.status(500).json({ error: "Failed to sync USPTO application" });
    }
  });

  app.delete("/api/uspto/applications/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      await storage.deleteUsptoApplication(req.params.id, userId);
      res.status(204).send();
    } catch (error) {
      console.error("Error in DELETE /api/uspto/applications/:id:", error);
      res.status(500).json({ error: "Failed to delete USPTO application" });
    }
  });

  app.get("/api/uspto/alerts", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const applications = await storage.getUsptoApplications(userId);

      const { getDeadlineAlerts } = await import("./integrations/uspto-sync");
      const alerts = getDeadlineAlerts(applications as any);

      res.json({ alerts });
    } catch (error) {
      console.error("Error in GET /api/uspto/alerts:", error);
      res.status(500).json({ error: "Failed to fetch deadline alerts" });
    }
  });

  // Competitor Monitoring
  app.get("/api/competitors/alerts", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const alerts = await storage.getCompetitorAlerts(userId);
      res.json({ alerts });
    } catch (error) {
      console.error("Error in GET /api/competitors/alerts:", error);
      res.status(500).json({ error: "Failed to fetch competitor alerts" });
    }
  });

  app.post("/api/competitors/alerts", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { alertType, target, frequency, keywords, ipcCodes } = req.body;

      if (!alertType || !target) {
        res.status(400).json({ error: "Alert type and target are required" });
        return;
      }

      const alert = await storage.createCompetitorAlert({
        userId,
        alertType,
        target,
        frequency: frequency || "weekly",
        keywords,
        ipcCodes,
        isActive: true,
      });

      res.status(201).json(alert);
    } catch (error) {
      console.error("Error in POST /api/competitors/alerts:", error);
      res.status(500).json({ error: "Failed to create competitor alert" });
    }
  });

  app.post("/api/competitors/alerts/:id/check", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const alert = await storage.getCompetitorAlertById(req.params.id, userId);

      if (!alert) {
        res.status(404).json({ error: "Alert not found" });
        return;
      }

      const { checkAlert } = await import("./analytics/competitor-monitor");
      const result = await checkAlert(alert as any);

      // Save new filings
      for (const filing of result.newFilings) {
        await storage.createCompetitorFiling({
          alertId: alert.id,
          patentNumber: filing.patentNumber,
          applicationNumber: filing.applicationNumber,
          title: filing.title,
          abstract: filing.abstract,
          filingDate: new Date(filing.filingDate),
          publicationDate: filing.publicationDate ? new Date(filing.publicationDate) : undefined,
          assignee: filing.assignee,
          inventors: filing.inventors,
          ipcCodes: filing.ipcCodes,
          relevanceScore: filing.relevanceScore,
          matchedKeywords: filing.matchedKeywords,
          matchedIpcCodes: filing.matchedIpcCodes,
          status: "new",
        });
      }

      // Update last checked timestamp
      await storage.updateCompetitorAlertLastChecked(alert.id, userId);

      res.json(result);
    } catch (error) {
      console.error("Error in POST /api/competitors/alerts/:id/check:", error);
      res.status(500).json({ error: "Failed to check competitor alert" });
    }
  });

  app.delete("/api/competitors/alerts/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      await storage.deleteCompetitorAlert(req.params.id, userId);
      res.status(204).send();
    } catch (error) {
      console.error("Error in DELETE /api/competitors/alerts/:id:", error);
      res.status(500).json({ error: "Failed to delete competitor alert" });
    }
  });

  app.get("/api/competitors/filings/recent", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const filings = await storage.getRecentCompetitorFilings(userId);
      res.json({ filings });
    } catch (error) {
      console.error("Error in GET /api/competitors/filings/recent:", error);
      res.status(500).json({ error: "Failed to fetch recent filings" });
    }
  });

  app.patch("/api/competitors/filings/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const { status } = req.body;

      if (!status) {
        res.status(400).json({ error: "Status is required" });
        return;
      }

      const filing = await storage.updateCompetitorFilingStatus(req.params.id, userId, status);
      res.json(filing);
    } catch (error) {
      console.error("Error in PATCH /api/competitors/filings/:id:", error);
      res.status(500).json({ error: "Failed to update filing status" });
    }
  });

  // ============================================
  // PATENT EXPERT ANALYSIS ROUTES
  // ============================================

  // Section 101 Eligibility Analysis
  app.post("/api/patents/:patentId/ideas/:ideaId/eligibility-101", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      const { analyzeEligibility } = await import("./analytics/eligibility-101");
      const result = await analyzeEligibility({
        title: idea.title,
        claims: claimsToArray(idea.claims),
        abstract: idea.solution || "",
        industry: patent.request?.industry || "software",
        subdomain: patent.request?.subdomain || "",
      });

      res.json(result);
    } catch (error) {
      console.error("Error in POST /api/patents/:patentId/ideas/:ideaId/eligibility-101:", error);
      res.status(500).json({ error: "Failed to analyze 101 eligibility" });
    }
  });

  // Claim Chart Generator
  app.post("/api/patents/:patentId/ideas/:ideaId/claim-chart", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      const { generateClaimChart } = await import("./analytics/claim-chart");
      // generateClaimChart expects (patentTitle, claims object, detectabilityScore)
      const detectabilityScore = idea.scores?.detectability || 5;
      const result = await generateClaimChart(
        idea.title,
        idea.claims as { [key: string]: string },
        detectabilityScore
      );

      res.json(result);
    } catch (error) {
      console.error("Error in POST /api/patents/:patentId/ideas/:ideaId/claim-chart:", error);
      res.status(500).json({ error: "Failed to generate claim chart" });
    }
  });

  // Means-Plus-Function Analysis
  app.post("/api/patents/:patentId/ideas/:ideaId/mpf-analysis", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      const { analyzeMPF } = await import("./analytics/mpf-analyzer");
      const result = analyzeMPF(claimsToArray(idea.claims));

      res.json(result);
    } catch (error) {
      console.error("Error in POST /api/patents/:patentId/ideas/:ideaId/mpf-analysis:", error);
      res.status(500).json({ error: "Failed to analyze means-plus-function language" });
    }
  });

  // Track One Recommendation
  app.post("/api/patents/:patentId/ideas/:ideaId/track-one", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;
      const {
        competitorLaunchTimeline,
        investorRequiresPatent,
        licensingOpportunityPending,
        technologyLifecycle,
        marketValue
      } = req.body;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      const { evaluateTrackOne } = await import("./analytics/track-one-advisor");
      const claimsArray = claimsToArray(idea.claims);
      const result = evaluateTrackOne({
        industry: patent.request?.industry || "software",
        independentClaimsCount: claimsArray.filter((c: string) => c.toLowerCase().includes('claim 1') || c.toLowerCase().includes('independent')).length || 3,
        totalClaimsCount: claimsArray.length || 3,
        entityStatus: req.body.entityStatus || "small",
        competitorLaunchTimeline,
        investorRequiresPatent,
        licensingOpportunityPending,
        technologyLifecycle,
        marketValue,
      });

      res.json(result);
    } catch (error) {
      console.error("Error in POST /api/patents/:patentId/ideas/:ideaId/track-one:", error);
      res.status(500).json({ error: "Failed to evaluate Track One" });
    }
  });

  // International Filing Strategy
  app.post("/api/patents/:patentId/ideas/:ideaId/international", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;
      const { priorityDate, targetMarkets, budget, entityStatus } = req.body;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      const { getInternationalStrategy } = await import("./analytics/international-strategy");
      const result = getInternationalStrategy({
        industry: patent.request?.industry || "software",
        marketValue: req.body.marketValue || "$5M",
        priorityDate: priorityDate || new Date().toISOString().split('T')[0],
        entityStatus: entityStatus || "small",
        targetMarkets,
        budget,
      });

      res.json(result);
    } catch (error) {
      console.error("Error in POST /api/patents/:patentId/ideas/:ideaId/international:", error);
      res.status(500).json({ error: "Failed to generate international strategy" });
    }
  });

  // Filing Timeline Generator
  app.post("/api/patents/:patentId/ideas/:ideaId/timeline", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;
      const { provisionalFilingDate, filingStrategy, entityStatus, targetCountries } = req.body;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      const { generateTimeline } = await import("./analytics/filing-timeline");
      const result = generateTimeline({
        provisionalFilingDate: provisionalFilingDate || new Date().toISOString().split('T')[0],
        inventionTitle: idea.title,
        entityStatus: entityStatus || "small",
        filingStrategy: filingStrategy || "us_only",
        targetCountries,
      });

      res.json(result);
    } catch (error) {
      console.error("Error in POST /api/patents/:patentId/ideas/:ideaId/timeline:", error);
      res.status(500).json({ error: "Failed to generate filing timeline" });
    }
  });

  // Enablement Checker
  app.post("/api/patents/:patentId/ideas/:ideaId/enablement", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      const { checkEnablement } = await import("./analytics/enablement-checker");
      const result = await checkEnablement({
        title: idea.title,
        claims: claimsToArray(idea.claims),
        specification: idea.solution || "",
        abstract: idea.solution?.substring(0, 300) || "",
        industry: patent.request?.industry || "software",
      });

      res.json(result);
    } catch (error) {
      console.error("Error in POST /api/patents/:patentId/ideas/:ideaId/enablement:", error);
      res.status(500).json({ error: "Failed to check enablement" });
    }
  });

  // Cost Calculator
  app.post("/api/patents/:patentId/ideas/:ideaId/cost-estimate", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;
      const { entityStatus, internationalStrategy, includeProvisional, includeTrackOne } = req.body;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      const { calculateLifetimeCost } = await import("./analytics/cost-calculator");
      const claimsArray = claimsToArray(idea.claims);
      const result = calculateLifetimeCost({
        entityStatus: entityStatus || "small",
        claimCount: {
          independent: claimsArray.filter((c: string) => c.toLowerCase().includes('claim 1')).length || 3,
          total: claimsArray.length || 3,
        },
        industry: patent.request?.industry,
        internationalStrategy,
        includeProvisional: includeProvisional ?? true,
        includeTrackOne: includeTrackOne ?? false,
      });

      res.json(result);
    } catch (error) {
      console.error("Error in POST /api/patents/:patentId/ideas/:ideaId/cost-estimate:", error);
      res.status(500).json({ error: "Failed to calculate cost estimate" });
    }
  });

  // Continuation Advisor
  app.post("/api/patents/:patentId/ideas/:ideaId/continuation", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;
      const {
        parentApplicationNumber,
        parentFilingDate,
        restrictionRequirementReceived,
        newMatterToAdd,
        claimsAllowed,
        currentClaimsFocus,
        desiredClaimsFocus,
        entityStatus
      } = req.body;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const { getContinuationRecommendation } = await import("./analytics/continuation-advisor");
      const result = getContinuationRecommendation({
        parentApplicationNumber: parentApplicationNumber || "63/000,000",
        parentFilingDate: parentFilingDate || new Date().toISOString().split('T')[0],
        parentType: "provisional",
        restrictionRequirementReceived,
        newMatterToAdd,
        claimsAllowed,
        currentClaimsFocus,
        desiredClaimsFocus,
      }, entityStatus || "small");

      res.json(result);
    } catch (error) {
      console.error("Error in POST /api/patents/:patentId/ideas/:ideaId/continuation:", error);
      res.status(500).json({ error: "Failed to get continuation recommendation" });
    }
  });

  // ============================================
  // DEEP RESEARCH ROUTES (Gemini-powered)
  // ============================================

  // Trigger deep research for a patent idea
  app.post("/api/patents/:patentId/ideas/:ideaId/deep-research", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      const ideas = patent.ideas as any[];
      const idea = ideas.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      const { generateDeepResearch } = await import("./gemini-research");
      const researchId = await generateDeepResearch({
        patentId,
        ideaId,
        idea,
        industry: patent.request.industry,
        subdomain: patent.request.subdomain,
        userId,
      });

      res.json({ success: true, researchId });
    } catch (error) {
      console.error("Error triggering deep research:", error);
      res.status(500).json({ error: "Failed to trigger deep research" });
    }
  });

  // Get deep research for a patent idea
  app.get("/api/patents/:patentId/ideas/:ideaId/deep-research", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;

      const research = await storage.getDeepResearchByPatentIdea(patentId, ideaId);
      if (!research) {
        res.status(404).json({ error: "No research found for this idea" });
        return;
      }

      res.json(research);
    } catch (error) {
      console.error("Error fetching deep research:", error);
      res.status(500).json({ error: "Failed to fetch deep research" });
    }
  });

  // Get deep research by ID
  app.get("/api/deep-research/:researchId", isAuthenticated, async (req, res) => {
    try {
      const { researchId } = req.params;
      const research = await storage.getDeepResearchById(researchId);
      if (!research) {
        res.status(404).json({ error: "Research not found" });
        return;
      }
      res.json(research);
    } catch (error) {
      console.error("Error fetching deep research by ID:", error);
      res.status(500).json({ error: "Failed to fetch deep research" });
    }
  });

  // Get all deep research for a patent
  app.get("/api/patents/:patentId/deep-research", isAuthenticated, async (req, res) => {
    try {
      const { patentId } = req.params;
      const research = await storage.getDeepResearchByPatent(patentId);
      res.json(research);
    } catch (error) {
      console.error("Error fetching deep research for patent:", error);
      res.status(500).json({ error: "Failed to fetch deep research" });
    }
  });

  // Update next step completion status
  app.patch("/api/deep-research/:researchId/next-steps/:stepId", isAuthenticated, async (req, res) => {
    try {
      const { researchId, stepId } = req.params;
      const { completed } = req.body;

      const research = await storage.getDeepResearchById(researchId);
      if (!research) {
        res.status(404).json({ error: "Research not found" });
        return;
      }

      const nextSteps = (research.nextSteps as any[]) || [];
      const updatedSteps = nextSteps.map((step: any) => 
        step.id === stepId ? { ...step, completed } : step
      );

      const updated = await storage.updateDeepResearch(researchId, {
        nextSteps: updatedSteps,
      });

      res.json(updated);
    } catch (error) {
      console.error("Error updating next step:", error);
      res.status(500).json({ error: "Failed to update next step" });
    }
  });

  // ============================================
  // PERPLEXITY AI - SOLUTION ELABORATION
  // ============================================

  // Elaborate on a solution using Perplexity AI
  app.post("/api/patents/:patentId/ideas/:ideaIndex/elaborate-solution", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaIndex } = req.params;
      const ideaIdx = parseInt(ideaIndex, 10);

      // Fetch the patent
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      const ideas = patent.ideas || [];
      if (ideaIdx < 0 || ideaIdx >= ideas.length) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      const idea = ideas[ideaIdx];
      const problem = idea.problem || "";
      const solution = idea.solution || "";
      const industry = patent.request?.industry || "Healthcare";

      // Call Perplexity API
      const { elaborateSolution } = await import("./perplexity");
      const elaboration = await elaborateSolution(problem, solution, industry);

      // Store the elaboration in the idea
      const updatedIdeas = [...ideas];
      updatedIdeas[ideaIdx] = {
        ...updatedIdeas[ideaIdx],
        solutionElaboration: elaboration,
      };

      await storage.updatePatent(patentId, { ideas: updatedIdeas });

      res.json({ success: true, elaboration });
    } catch (error) {
      console.error("Error elaborating solution:", error);
      const message = error instanceof Error ? error.message : "Failed to elaborate solution";
      res.status(500).json({ error: message });
    }
  });

  // ============================================
  // ADMIN MIGRATION ROUTES
  // ============================================

  // Rescore all patents - ADMIN ONLY
  app.post("/api/admin/rescore-all", isAdmin, async (req, res) => {
    try {
      const { type = "all" } = req.body; // "cpps", "roi", "detectability", or "all"

      console.log(`[RESCORE] Starting ${type} rescoring migration...`);

      // Import scoring engines
      const { calculateQuickCPPS, SCORING_VERSION: CPPS_VERSION } = await import("./scoring/cpps-engine");
      const { calculateROIScore, isGoldenPatent } = await import("./scoring/roi-scoring-engine");

      // Fetch all patents
      const allPatents = await storage.getAllPatents();
      console.log(`[RESCORE] Found ${allPatents.length} patents to process`);

      const stats = {
        totalPatents: allPatents.length,
        totalIdeas: 0,
        cppsUpdated: 0,
        roiUpdated: 0,
        detectabilityUpdated: 0,
        errors: 0,
        startTime: Date.now(),
        duration: 0,
      };

      for (const patent of allPatents) {
        try {
          const ideas = patent.ideas as any[];
          if (!Array.isArray(ideas) || ideas.length === 0) continue;

          let updated = false;
          const updatedIdeas = ideas.map((idea: any) => {
            stats.totalIdeas++;
            const scores = idea.scores || {};

            // CPPS Scoring
            if (type === "cpps" || type === "all") {
              try {
                const cppsResult = calculateQuickCPPS(
                  {
                    novelty: scores.novelty || 5,
                    defensibility: scores.defensibility || 5,
                    marketValue: scores.marketValue || "$5M",
                  },
                  patent.request?.industry || "software"
                );
                idea.cppsScores = cppsResult;
                idea.cppsInputData = {
                  ...idea.cppsInputData,
                  trlLevel: idea.cppsInputData?.trlLevel || 5,
                  regulatoryPathway: idea.cppsInputData?.regulatoryPathway || "none",
                  competitiveDensity: idea.cppsInputData?.competitiveDensity || "moderate",
                };
                stats.cppsUpdated++;
                updated = true;
              } catch (e) {
                console.error(`[RESCORE] CPPS error for idea ${idea.id}:`, e);
              }
            }

            // Detectability Calculation
            if (type === "detectability" || type === "all") {
              if (!scores.detectability) {
                // Auto-calculate detectability
                let detectability = 5; // Base score
                const industry = (patent.request?.industry || "").toLowerCase();
                const title = (idea.title || "").toLowerCase();

                // Industry modifiers
                if (industry.includes("electronics") || industry.includes("hardware")) detectability += 2;
                if (industry.includes("software")) detectability -= 0.5;
                if (industry.includes("pharma") || industry.includes("biotech")) detectability -= 1;
                if (industry.includes("defense") || industry.includes("aerospace")) detectability -= 1.5;

                // Title keyword analysis
                if (title.includes("device") || title.includes("sensor") || title.includes("display")) detectability += 1;
                if (title.includes("algorithm") || title.includes("method")) detectability -= 0.5;
                if (title.includes("ai") || title.includes("neural") || title.includes("machine learning")) detectability -= 1;
                if (title.includes("interface") || title.includes("ui") || title.includes("app")) detectability += 1;

                // Defensibility correlation
                if (scores.defensibility >= 8) detectability += 0.5;
                if (scores.defensibility <= 4) detectability -= 0.5;

                // Clamp to 1-10
                detectability = Math.max(1, Math.min(10, Math.round(detectability)));

                scores.detectability = detectability;
                idea.scores = scores;

                if (idea.cppsInputData) {
                  idea.cppsInputData.detectability = detectability;
                  idea.cppsInputData.detectabilityRationale = "Auto-calculated based on industry and title analysis";
                }

                stats.detectabilityUpdated++;
                updated = true;
              }
            }

            // ROI Scoring
            if (type === "roi" || type === "all") {
              try {
                const detectability = scores.detectability || idea.cppsInputData?.detectability || 5;

                // Parse market value
                let marketSizeValue = 50000000;
                const mvStr = scores.marketValue || "$50M";
                const mvMatch = mvStr.match(/\$?([\d.]+)\s*(K|M|B)?/i);
                if (mvMatch) {
                  let num = parseFloat(mvMatch[1]);
                  const suffix = (mvMatch[2] || "M").toUpperCase();
                  if (suffix === "K") num *= 1000;
                  else if (suffix === "M") num *= 1000000;
                  else if (suffix === "B") num *= 1000000000;
                  marketSizeValue = num;
                }

                // Parse monetization potential
                let monetizationValue = 500000;
                const mpStr = idea.monetizationPotential || scores.monetizationPotential || "$500K";
                const mpMatch = mpStr.match(/\$?([\d.]+)\s*(K|M|B)?/i);
                if (mpMatch) {
                  let num = parseFloat(mpMatch[1]);
                  const suffix = (mpMatch[2] || "K").toUpperCase();
                  if (suffix === "K") num *= 1000;
                  else if (suffix === "M") num *= 1000000;
                  else if (suffix === "B") num *= 1000000000;
                  monetizationValue = num;
                }

                const roiInput = {
                  novelty: scores.novelty || 5,
                  defensibility: scores.defensibility || 5,
                  detectability,
                  speedToMarket: scores.speedToClaim ? (10 - scores.speedToClaim) : 5,
                  developmentCost: 50000,
                  filingCost: 8000,
                  marketSize: marketSizeValue,
                  monetizationPotential: monetizationValue,
                };

                const roiResult = calculateROIScore(roiInput);
                const goldenCheck = isGoldenPatent(roiResult);

                idea.roiScores = {
                  ...roiResult,
                  isGoldenPatent: goldenCheck.isGolden,
                  goldenPatentMet: goldenCheck.met,
                  goldenPatentNotMet: goldenCheck.notMet,
                };

                stats.roiUpdated++;
                updated = true;
              } catch (e) {
                console.error(`[RESCORE] ROI error for idea ${idea.id}:`, e);
              }
            }

            return idea;
          });

          if (updated) {
            // Update patent in database
            await storage.updatePatent(patent.id, { ideas: updatedIdeas });
          }
        } catch (e) {
          console.error(`[RESCORE] Error processing patent ${patent.id}:`, e);
          stats.errors++;
        }
      }

      stats.duration = Date.now() - stats.startTime;

      console.log(`[RESCORE] Complete!`);
      console.log(`[RESCORE] Stats:`, JSON.stringify(stats, null, 2));

      res.json({
        success: true,
        message: `Rescored ${stats.totalIdeas} ideas across ${stats.totalPatents} patents`,
        stats,
      });
    } catch (error) {
      console.error("[RESCORE] Migration failed:", error);
      res.status(500).json({
        error: "Rescoring migration failed",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Get rescoring status/stats - ADMIN ONLY
  app.get("/api/admin/scoring-stats", isAdmin, async (req, res) => {
    try {
      const allPatents = await storage.getAllPatents();

      const stats = {
        totalPatents: allPatents.length,
        totalIdeas: 0,
        withCPPS: 0,
        withROI: 0,
        withDetectability: 0,
        goldenPatents: 0,
        fileWorthy: 0,
        avgCPPS: 0,
        avgROI: 0,
        byTier: { elite: 0, excellent: 0, very_good: 0, good: 0, moderate: 0, poor: 0 },
      };

      let cppsSum = 0;
      let roiSum = 0;

      for (const patent of allPatents) {
        const ideas = patent.ideas as any[];
        if (!Array.isArray(ideas)) continue;

        for (const idea of ideas) {
          stats.totalIdeas++;

          if (idea.cppsScores?.cppsScore) {
            stats.withCPPS++;
            cppsSum += idea.cppsScores.cppsScore;
          }

          if (idea.roiScores?.roiScore) {
            stats.withROI++;
            roiSum += idea.roiScores.roiScore;

            if (idea.roiScores.isFileWorthy) stats.fileWorthy++;
            if (idea.roiScores.isGoldenPatent) stats.goldenPatents++;

            const tier = idea.roiScores.tier?.toLowerCase().replace(" ", "_") || "moderate";
            if (stats.byTier[tier as keyof typeof stats.byTier] !== undefined) {
              stats.byTier[tier as keyof typeof stats.byTier]++;
            }
          }

          if (idea.scores?.detectability || idea.cppsInputData?.detectability) {
            stats.withDetectability++;
          }
        }
      }

      stats.avgCPPS = stats.withCPPS > 0 ? Math.round(cppsSum / stats.withCPPS) : 0;
      stats.avgROI = stats.withROI > 0 ? Math.round(roiSum / stats.withROI) : 0;

      res.json(stats);
    } catch (error) {
      console.error("Error getting scoring stats:", error);
      res.status(500).json({ error: "Failed to get scoring stats" });
    }
  });

  // Comprehensive PatentHunt Analysis Report (Markdown)
  app.get("/api/patents/:patentId/ideas/:ideaId/patenthunt-report", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;
      const userRole = (req.session as any).role;
      const sessionIsAdmin = (req.session as any).isAdmin;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Allow admin users to access any patent
      const isAdmin = sessionIsAdmin === true || userRole === "admin";
      if (!isAdmin && patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      // Get inventor profile
      const defaultProfile = await storage.getDefaultInventorProfile(userId);
      const inventorName = defaultProfile?.inventorName || "Michael J. Morgan";

      // Generate comprehensive report
      const { generateComprehensivePatentReport, formatReportAsMarkdown } = await import("./patenthunt-report");
      
      const report = await generateComprehensivePatentReport({
        title: idea.title || "Untitled Invention",
        solution: idea.solution || "",
        industry: patent.request?.industry || "Technology",
        subdomain: patent.request?.subdomain || undefined,
        problem: idea.problem || undefined,
        marketOpportunity: idea.marketOpportunity || undefined,
        claims: idea.claims || undefined,
        cppsScores: idea.cppsScores as any || undefined,
      }, {
        name: inventorName,
      });

      const markdown = formatReportAsMarkdown(report);
      
      // Create filename from title
      const safeTitle = (idea.title || "patent-report")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .substring(0, 50);
      
      res.setHeader('Content-Type', 'text/markdown');
      res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}_patent_application.md"`);
      res.send(markdown);
    } catch (error) {
      console.error("Error in GET /api/patents/:patentId/ideas/:ideaId/patenthunt-report:", error);
      res.status(500).json({ error: "Failed to generate PatentHunt report" });
    }
  });

  // PatentHunt Report JSON (for preview/display)
  app.get("/api/patents/:patentId/ideas/:ideaId/patenthunt-report-json", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;
      const userRole = (req.session as any).role;
      const sessionIsAdmin = (req.session as any).isAdmin;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Allow admin users to access any patent
      const isAdmin = sessionIsAdmin === true || userRole === "admin";
      if (!isAdmin && patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      // Get inventor profile
      const defaultProfile = await storage.getDefaultInventorProfile(userId);
      const inventorName = defaultProfile?.inventorName || "Michael J. Morgan";

      // Generate comprehensive report
      const { generateComprehensivePatentReport } = await import("./patenthunt-report");
      
      const report = await generateComprehensivePatentReport({
        title: idea.title || "Untitled Invention",
        solution: idea.solution || "",
        industry: patent.request?.industry || "Technology",
        subdomain: patent.request?.subdomain || undefined,
        problem: idea.problem || undefined,
        marketOpportunity: idea.marketOpportunity || undefined,
        claims: idea.claims || undefined,
        cppsScores: idea.cppsScores as any || undefined,
      }, {
        name: inventorName,
      });

      res.json(report);
    } catch (error) {
      console.error("Error in GET /api/patents/:patentId/ideas/:ideaId/patenthunt-report-json:", error);
      res.status(500).json({ error: "Failed to generate PatentHunt report" });
    }
  });

  // Deep Research using Gemini AI
  app.post("/api/deep-research", isAuthenticated, async (req, res) => {
    try {
      const { title, problem, solution, marketOpportunity, claims } = req.body;

      if (!title || !solution) {
        res.status(400).json({ error: "Title and solution are required" });
        return;
      }

      // Set up SSE
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const { GoogleGenAI } = await import("@google/genai");
      
      const ai = new GoogleGenAI({
        apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
        httpOptions: {
          apiVersion: "",
          baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
        },
      });

      const prompt = `You are an expert patent analyst and technology researcher. Conduct a comprehensive deep research analysis on the following patent idea.

Patent Title: ${title}
Problem Being Solved: ${problem || 'Not specified'}
Proposed Solution: ${solution}
Market Opportunity: ${marketOpportunity || 'Not specified'}
Patent Claims: ${claims ? JSON.stringify(claims) : 'Not specified'}

Provide a detailed analysis in the following JSON structure:
{
  "summary": "A comprehensive executive summary of the patent idea and its potential (2-3 paragraphs)",
  "keyInsights": ["Array of 5-7 key insights about this technology and its applications"],
  "technicalAnalysis": "Detailed technical feasibility analysis covering implementation challenges, required technologies, and innovation aspects (2-3 paragraphs)",
  "marketOpportunities": ["Array of 4-6 specific market opportunities with potential applications"],
  "competitorLandscape": "Analysis of existing competitors, similar technologies, and market positioning (2 paragraphs)",
  "patentabilityStrength": "Assessment of the patent's strength, novelty, non-obviousness, and potential for approval (1-2 paragraphs)",
  "recommendations": ["Array of 5-7 actionable recommendations for improving or commercializing this patent"],
  "relatedResearch": [
    {"title": "Related research area 1", "relevance": "How it relates to this patent"},
    {"title": "Related research area 2", "relevance": "How it relates to this patent"}
  ],
  "riskFactors": ["Array of 4-6 potential risks or challenges to consider"]
}

Respond ONLY with valid JSON. No markdown, no code blocks, just the JSON object.`;

      const stream = await ai.models.generateContentStream({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      });

      let fullResponse = "";

      for await (const chunk of stream) {
        const content = chunk.text || "";
        if (content) {
          fullResponse += content;
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      // Parse the final result
      try {
        // Clean up the response - remove any markdown code blocks
        let cleanedResponse = fullResponse.trim();
        if (cleanedResponse.startsWith("```json")) {
          cleanedResponse = cleanedResponse.slice(7);
        }
        if (cleanedResponse.startsWith("```")) {
          cleanedResponse = cleanedResponse.slice(3);
        }
        if (cleanedResponse.endsWith("```")) {
          cleanedResponse = cleanedResponse.slice(0, -3);
        }
        
        const result = JSON.parse(cleanedResponse.trim());
        res.write(`data: ${JSON.stringify({ done: true, result })}\n\n`);
      } catch (parseError) {
        console.error("Failed to parse deep research result:", parseError);
        res.write(`data: ${JSON.stringify({ error: "Failed to parse research results" })}\n\n`);
      }

      res.end();
    } catch (error) {
      console.error("Error in POST /api/deep-research:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to perform deep research" });
      } else {
        res.write(`data: ${JSON.stringify({ error: "Research failed" })}\n\n`);
        res.end();
      }
    }
  });

  // Patent-specific AI Chat endpoint
  app.post("/api/patent-chat", isAuthenticated, async (req, res) => {
    try {
      const { idea, message, conversationHistory } = req.body;

      if (!idea || !message) {
        res.status(400).json({ error: "Patent idea and message are required" });
        return;
      }

      // Set up SSE
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const { GoogleGenAI } = await import("@google/genai");
      
      const ai = new GoogleGenAI({
        apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
        httpOptions: {
          apiVersion: "",
          baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
        },
      });

      // Build the system instruction with patent context
      const systemInstruction = `You are an expert AI research assistant specializing in patent analysis, technology research, and intellectual property strategy. You are helping a user explore and research a specific patent idea.

PATENT CONTEXT:
- Title: ${idea.title}
- Problem: ${idea.problem || 'Not specified'}
- Solution: ${idea.solution || 'Not specified'}
- Novelty Score: ${idea.scores?.novelty || 'N/A'}/10
- Defensibility Score: ${idea.scores?.defensibility || 'N/A'}/10
- Market Value: ${idea.scores?.marketValue || 'N/A'}
- MVP Cost: ${idea.mvpCost || 'N/A'}
- MVP Timeframe: ${idea.mvpTimeframe || 'N/A'}
- ROI Estimate: ${idea.roi || 'N/A'}
${idea.claims ? `- Claims: ${JSON.stringify(idea.claims)}` : ''}
${idea.risks ? `- Identified Risks: ${idea.risks.join(', ')}` : ''}
${idea.nextSteps ? `- Next Steps: ${idea.nextSteps.join(', ')}` : ''}

YOUR CAPABILITIES:
1. Research competitors and existing solutions in the market
2. Analyze prior art and patent landscape
3. Identify market opportunities and potential licensing targets
4. Suggest improvements to strengthen novelty and defensibility
5. Explain technical concepts and patent terminology
6. Provide strategic recommendations for commercialization
7. Analyze technical feasibility and implementation challenges
8. Research industry trends and emerging technologies

RESPONSE GUIDELINES:
- Be thorough but concise in your responses
- Use bullet points for lists when appropriate
- Provide specific, actionable insights when possible
- Reference the patent context when relevant to the user's question
- If asked to research something, provide detailed findings
- Be conversational and helpful`;

      // Build conversation messages using proper roles (user/model for Gemini)
      const messages: Array<{role: string; parts: Array<{text: string}>}> = [];

      // Add conversation history (map assistant -> model for Gemini)
      if (conversationHistory && Array.isArray(conversationHistory)) {
        for (const msg of conversationHistory) {
          messages.push({
            role: msg.role === "user" ? "user" : "model",
            parts: [{ text: msg.content }]
          });
        }
      }

      // Add the current message
      messages.push({
        role: "user",
        parts: [{ text: message }]
      });

      const stream = await ai.models.generateContentStream({
        model: "gemini-2.5-flash",
        contents: messages,
        config: {
          systemInstruction: systemInstruction,
        },
      });

      for await (const chunk of stream) {
        const content = chunk.text || "";
        if (content) {
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error in POST /api/patent-chat:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to process chat message" });
      } else {
        res.write(`data: ${JSON.stringify({ error: "Chat failed" })}\n\n`);
        res.end();
      }
    }
  });

  // Generate Full Patent Draft from Patent Idea (Admin Only)
  app.post("/api/patents/:patentId/ideas/:ideaId/generate-draft", isAdmin, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      // Admin can access any patent (route already protected by isAdmin middleware)

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      // Set up SSE for streaming
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const { GoogleGenAI } = await import("@google/genai");
      
      const ai = new GoogleGenAI({
        apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
        httpOptions: {
          apiVersion: "",
          baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
        },
      });

      const systemInstruction = `You are a senior patent attorney and technical writer specializing in drafting comprehensive USPTO-compliant patent applications. You must transform the given patent idea into a complete, professional patent application draft.

REQUIREMENTS:
- Write in formal patent language appropriate for USPTO submission
- Include all standard patent sections
- Be thorough and technically precise
- Use proper patent claim formatting
- Include detailed technical descriptions

OUTPUT FORMAT - Generate a complete patent application with these sections:

# TITLE OF THE INVENTION
[Concise, descriptive title]

# CROSS-REFERENCE TO RELATED APPLICATIONS
[Standard placeholder text or None]

# FIELD OF THE INVENTION
[Technical field description - 1-2 paragraphs]

# BACKGROUND OF THE INVENTION
[Prior art discussion, problems with existing solutions - 3-5 paragraphs]

# SUMMARY OF THE INVENTION
[Brief description of the invention and its advantages - 2-3 paragraphs]

# BRIEF DESCRIPTION OF THE DRAWINGS
[List of figures to be included]

# DETAILED DESCRIPTION OF THE INVENTION
[Comprehensive technical description - multiple paragraphs covering all aspects]

# CLAIMS
[Formal patent claims - include at least 10 claims with proper dependencies]
- Independent claims (method, system, apparatus)
- Dependent claims with proper references

# ABSTRACT
[Single paragraph summary - max 150 words]`;

      const prompt = `Generate a complete patent application draft based on this patent idea:

TITLE: ${idea.title}

PROBLEM: ${idea.problem}

SOLUTION: ${idea.solution}

MARKET OPPORTUNITY: ${idea.marketOpportunity || 'Not specified'}

EXISTING CLAIMS:
- Method: ${idea.claims?.method || 'Not specified'}
- Device: ${idea.claims?.device || 'Not specified'}
- System: ${idea.claims?.system || 'Not specified'}

RISKS: ${idea.risks?.join(', ') || 'Not specified'}

NEXT STEPS: ${idea.nextSteps?.join(', ') || 'Not specified'}

Generate a comprehensive, USPTO-compliant patent application draft. Be thorough and technically detailed.`;

      let fullDraft = "";

      const stream = await ai.models.generateContentStream({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          systemInstruction: systemInstruction,
        },
      });

      for await (const chunk of stream) {
        const content = chunk.text || "";
        if (content) {
          fullDraft += content;
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      // Save the draft to the patent idea
      await storage.updatePatentIdea(patentId, ideaId, {
        draft: fullDraft,
        draftGeneratedAt: new Date().toISOString(),
      });

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error in POST /api/patents/:patentId/ideas/:ideaId/generate-draft:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to generate patent draft" });
      } else {
        res.write(`data: ${JSON.stringify({ error: "Draft generation failed" })}\n\n`);
        res.end();
      }
    }
  });

  // Save/Update Patent Draft (Admin Only)
  app.put("/api/patents/:patentId/ideas/:ideaId/draft", isAdmin, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const { draft } = req.body;
      const userId = (req.session as any).userId;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      await storage.updatePatentIdea(patentId, ideaId, {
        draft: draft,
      });

      res.json({ success: true, message: "Draft saved successfully" });
    } catch (error) {
      console.error("Error in PUT /api/patents/:patentId/ideas/:ideaId/draft:", error);
      res.status(500).json({ error: "Failed to save draft" });
    }
  });

  // IDS PDF Download
  app.get("/api/patents/:patentId/ideas/:ideaId/ids-pdf", isAuthenticated, async (req, res) => {
    try {
      const { patentId, ideaId } = req.params;
      const userId = (req.session as any).userId;

      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      if (patent.userId !== userId) {
        res.status(403).json({ error: "Not authorized to access this patent" });
        return;
      }

      const idea = patent.ideas?.find((i: any) => i.id === ideaId);
      if (!idea) {
        res.status(404).json({ error: "Idea not found" });
        return;
      }

      // Get saved IDS for this patent
      const savedIDS = await storage.getIDSDocuments(patentId);
      if (!savedIDS || savedIDS.length === 0) {
        res.status(404).json({ error: "No IDS found for this patent. Generate IDS first." });
        return;
      }

      // Get inventor profile
      const defaultProfile = await storage.getDefaultInventorProfile(userId);

      const { generateIDSPDF } = await import("./prior-art/ids-pdf-generator");
      const pdf = generateIDSPDF(savedIDS[0] as any, defaultProfile as any || {
        fullName: "Inventor Name",
        address: "123 Main St",
        city: "City",
        state: "ST",
        zip: "12345",
        country: "US",
        phone: "555-555-5555",
        email: "inventor@example.com",
      });

      const pdfBuffer = Buffer.from(pdf.output('arraybuffer'));

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="IDS-${patentId.substring(0, 8)}.pdf"`);
      res.send(pdfBuffer);
    } catch (error) {
      console.error("Error in GET /api/patents/:patentId/ideas/:ideaId/ids-pdf:", error);
      res.status(500).json({ error: "Failed to generate IDS PDF" });
    }
  });

  // ========================================
  // EXPERT REVIEW PORTAL ROUTES
  // ========================================

  // Create a new expert review session (admin only)
  app.post("/api/expert-review/sessions", isAdmin, async (req, res) => {
    try {
      const { name, assignedExpert, patentIds, password, expiresInDays } = req.body;
      const userId = (req.session as any).userId;

      if (!name || !patentIds || !Array.isArray(patentIds) || patentIds.length === 0) {
        res.status(400).json({ error: "Name and at least one patent ID required" });
        return;
      }

      if (!password || password.length < 6) {
        res.status(400).json({ error: "Password must be at least 6 characters" });
        return;
      }

      // Generate access token
      const accessToken = randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, '').substring(0, 32);
      const passwordHash = await hashPassword(password);

      // Calculate expiration if specified
      const expiresAt = expiresInDays ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000) : null;

      const session = await storage.createExpertReviewSession({
        accessToken,
        passwordHash,
        name,
        createdBy: userId,
        assignedExpert: assignedExpert || null,
        patentIds,
        expiresAt,
        isActive: true,
      });

      // Return the shareable URL
      const shareableUrl = `/expert-review/${accessToken}`;
      
      res.json({
        success: true,
        session,
        shareableUrl,
        accessToken,
      });
    } catch (error) {
      console.error("Error creating expert review session:", error);
      res.status(500).json({ error: "Failed to create review session" });
    }
  });

  // List all expert review sessions (admin only)
  app.get("/api/expert-review/sessions", isAdmin, async (req, res) => {
    try {
      const sessions = await storage.getExpertReviewSessions();
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching review sessions:", error);
      res.status(500).json({ error: "Failed to fetch sessions" });
    }
  });

  // Authenticate to an expert review session (public - password required)
  app.post("/api/expert-review/:accessToken/auth", async (req, res) => {
    try {
      const { accessToken } = req.params;
      const { password, expertName } = req.body;

      if (!password) {
        res.status(400).json({ error: "Password required" });
        return;
      }

      const session = await storage.getExpertReviewSessionByToken(accessToken);
      if (!session) {
        res.status(404).json({ error: "Review session not found" });
        return;
      }

      if (!session.isActive) {
        res.status(403).json({ error: "This review session has been deactivated" });
        return;
      }

      if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
        res.status(403).json({ error: "This review session has expired" });
        return;
      }

      const passwordValid = await verifyPassword(password, session.passwordHash);
      if (!passwordValid) {
        res.status(401).json({ error: "Invalid password" });
        return;
      }

      // Update last accessed
      await storage.updateExpertReviewSessionAccess(session.id);

      // Create a review session token in the request session
      (req.session as any).expertReviewSession = {
        sessionId: session.id,
        accessToken,
        expertName: expertName || session.assignedExpert || "Expert",
        authenticatedAt: new Date().toISOString(),
      };

      res.json({
        success: true,
        sessionName: session.name,
        expertName: expertName || session.assignedExpert || "Expert",
      });
    } catch (error) {
      console.error("Error authenticating to review session:", error);
      res.status(500).json({ error: "Authentication failed" });
    }
  });

  // Get review session data (authenticated experts only)
  app.get("/api/expert-review/:accessToken/data", async (req, res) => {
    try {
      const { accessToken } = req.params;
      const expertSession = (req.session as any).expertReviewSession;

      if (!expertSession || expertSession.accessToken !== accessToken) {
        res.status(401).json({ error: "Please authenticate first" });
        return;
      }

      const session = await storage.getExpertReviewSessionByToken(accessToken);
      if (!session || !session.isActive) {
        res.status(404).json({ error: "Session not found or inactive" });
        return;
      }

      // Get patents for this session
      const patents = await storage.getPatentsByIds(session.patentIds);

      // Get comments for these patents in this session
      const comments = await storage.getExpertReviewComments(session.id);

      // Get requests (only those shared with expert)
      const requests = await storage.getExpertReviewRequests(session.id);
      const visibleRequests = requests.filter(r => r.sharedWithExpert || r.status === 'pending');

      res.json({
        session: {
          id: session.id,
          name: session.name,
          createdAt: session.createdAt,
        },
        patents: patents.map(p => ({
          id: p.id,
          industry: p.request.industry,
          subdomain: p.request.subdomain,
          problem: p.request.problem,
          status: p.status || 'cold',
          ideas: p.ideas,
          generatedAt: p.generatedAt,
        })),
        comments,
        requests: visibleRequests,
        expertName: expertSession.expertName,
      });
    } catch (error) {
      console.error("Error fetching review data:", error);
      res.status(500).json({ error: "Failed to fetch review data" });
    }
  });

  // Add comment to a patent idea (authenticated experts)
  app.post("/api/expert-review/:accessToken/comments", async (req, res) => {
    try {
      const { accessToken } = req.params;
      const { patentId, ideaId, content } = req.body;
      const expertSession = (req.session as any).expertReviewSession;

      if (!expertSession || expertSession.accessToken !== accessToken) {
        res.status(401).json({ error: "Please authenticate first" });
        return;
      }

      if (!patentId || !ideaId || !content) {
        res.status(400).json({ error: "Patent ID, idea ID, and content required" });
        return;
      }

      const session = await storage.getExpertReviewSessionByToken(accessToken);
      if (!session || !session.isActive) {
        res.status(404).json({ error: "Session not found or inactive" });
        return;
      }

      // Verify patent is in session
      if (!session.patentIds.includes(patentId)) {
        res.status(403).json({ error: "Patent not in this review session" });
        return;
      }

      const comment = await storage.createExpertReviewComment({
        sessionId: session.id,
        patentId,
        ideaId,
        authorName: expertSession.expertName,
        content,
      });

      // Create notification for admin
      await storage.createAdminNotification({
        type: "expert_comment",
        title: "New Expert Comment",
        message: `${expertSession.expertName} commented on a patent idea in session "${session.name}"`,
        relatedSessionId: session.id,
        relatedPatentId: patentId,
      });

      res.json(comment);
    } catch (error) {
      console.error("Error adding comment:", error);
      res.status(500).json({ error: "Failed to add comment" });
    }
  });

  // Update patent status (authenticated experts)
  app.patch("/api/expert-review/:accessToken/patents/:patentId/status", async (req, res) => {
    try {
      const { accessToken, patentId } = req.params;
      const { status, reason } = req.body;
      const expertSession = (req.session as any).expertReviewSession;

      if (!expertSession || expertSession.accessToken !== accessToken) {
        res.status(401).json({ error: "Please authenticate first" });
        return;
      }

      const validStatuses = ["cold", "warm", "hot", "rejected"];
      if (!validStatuses.includes(status)) {
        res.status(400).json({ error: "Invalid status. Must be cold, warm, hot, or rejected" });
        return;
      }

      const session = await storage.getExpertReviewSessionByToken(accessToken);
      if (!session || !session.isActive) {
        res.status(404).json({ error: "Session not found or inactive" });
        return;
      }

      if (!session.patentIds.includes(patentId)) {
        res.status(403).json({ error: "Patent not in this review session" });
        return;
      }

      // Get current patent status
      const patent = await storage.getPatentById(patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      const previousStatus = patent.status || "cold";

      // Update patent status (expert name as updatedBy)
      await storage.updatePatentStatus(patentId, status, expertSession.expertName);

      // Record the status update
      await storage.createExpertStatusUpdate({
        sessionId: session.id,
        patentId,
        previousStatus,
        newStatus: status,
        updatedBy: expertSession.expertName,
        reason: reason || null,
      });

      // Create notification for admin
      await storage.createAdminNotification({
        type: "status_update",
        title: "Patent Status Updated",
        message: `${expertSession.expertName} changed patent status from ${previousStatus} to ${status}`,
        relatedSessionId: session.id,
        relatedPatentId: patentId,
      });

      res.json({ success: true, previousStatus, newStatus: status });
    } catch (error) {
      console.error("Error updating patent status:", error);
      res.status(500).json({ error: "Failed to update status" });
    }
  });

  // Create a request (prior art search, full review, etc.) (authenticated experts)
  app.post("/api/expert-review/:accessToken/requests", async (req, res) => {
    try {
      const { accessToken } = req.params;
      const { patentId, ideaId, requestType, requestDetails } = req.body;
      const expertSession = (req.session as any).expertReviewSession;

      if (!expertSession || expertSession.accessToken !== accessToken) {
        res.status(401).json({ error: "Please authenticate first" });
        return;
      }

      const validTypes = ["prior_art_search", "full_review", "additional_info", "question"];
      if (!validTypes.includes(requestType)) {
        res.status(400).json({ error: "Invalid request type" });
        return;
      }

      if (!patentId || !requestDetails) {
        res.status(400).json({ error: "Patent ID and request details required" });
        return;
      }

      const session = await storage.getExpertReviewSessionByToken(accessToken);
      if (!session || !session.isActive) {
        res.status(404).json({ error: "Session not found or inactive" });
        return;
      }

      if (!session.patentIds.includes(patentId)) {
        res.status(403).json({ error: "Patent not in this review session" });
        return;
      }

      const request = await storage.createExpertReviewRequest({
        sessionId: session.id,
        patentId,
        ideaId: ideaId || null,
        requestType,
        requestorName: expertSession.expertName,
        requestDetails,
      });

      // Create high-priority notification for admin
      await storage.createAdminNotification({
        type: "expert_request",
        title: `Expert Request: ${requestType.replace(/_/g, ' ').toUpperCase()}`,
        message: `${expertSession.expertName} requested ${requestType.replace(/_/g, ' ')} for a patent in "${session.name}"`,
        relatedSessionId: session.id,
        relatedRequestId: request.id,
        relatedPatentId: patentId,
      });

      res.json(request);
    } catch (error) {
      console.error("Error creating request:", error);
      res.status(500).json({ error: "Failed to create request" });
    }
  });

  // ========================================
  // ADMIN NOTIFICATION & APPROVAL ROUTES
  // ========================================

  // Get all admin notifications
  app.get("/api/admin/notifications", isAdmin, async (req, res) => {
    try {
      const unreadOnly = req.query.unreadOnly === 'true';
      const notifications = await storage.getAdminNotifications(unreadOnly);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  // Mark notification as read
  app.patch("/api/admin/notifications/:id/read", isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.markNotificationRead(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notification read:", error);
      res.status(500).json({ error: "Failed to update notification" });
    }
  });

  // Get pending expert requests for admin approval
  app.get("/api/admin/expert-requests", isAdmin, async (req, res) => {
    try {
      const requests = await storage.getPendingExpertRequests();
      res.json(requests);
    } catch (error) {
      console.error("Error fetching expert requests:", error);
      res.status(500).json({ error: "Failed to fetch requests" });
    }
  });

  // Process an expert request (trigger AI, then require approval)
  app.post("/api/admin/expert-requests/:id/process", isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = (req.session as any).userId;

      const request = await storage.getExpertReviewRequestById(id);
      if (!request) {
        res.status(404).json({ error: "Request not found" });
        return;
      }

      // Update status to processing
      await storage.updateExpertReviewRequestStatus(id, "processing");

      // Get patent data
      const patent = await storage.getPatentById(request.patentId);
      if (!patent) {
        res.status(404).json({ error: "Patent not found" });
        return;
      }

      let aiResponse = "";

      // Trigger AI based on request type
      if (request.requestType === "prior_art_search") {
        const idea = patent.ideas?.find((i: any) => i.id === request.ideaId);
        if (idea) {
          try {
            const claims = idea.claims || { method: idea.solution, device: idea.solution, system: idea.solution };
            const priorArt = await searchPriorArtBasic(idea.title, idea.solution, claims);
            aiResponse = `Prior Art Search Results:\n\n${priorArt.summary}\n\nSimilar Patents:\n${priorArt.similarPatents.map((p: any) => `- ${p.title} (${p.similarity} similarity)`).join('\n')}\n\nPatentability Score: ${priorArt.patentabilityScore}/100\n\nRecommendations:\n${priorArt.recommendations.join('\n')}`;
          } catch (e) {
            aiResponse = "Prior art search encountered an error. Please try again.";
          }
        }
      } else if (request.requestType === "full_review") {
        const idea = patent.ideas?.find((i: any) => i.id === request.ideaId);
        if (idea) {
          aiResponse = `Full Patent Review for: ${idea.title}\n\n` +
            `Problem: ${idea.problem}\n\n` +
            `Solution: ${idea.solution}\n\n` +
            `Market Opportunity: ${idea.marketOpportunity}\n\n` +
            `Claims:\n- Method: ${idea.claims?.method || 'N/A'}\n- Device: ${idea.claims?.device || 'N/A'}\n- System: ${idea.claims?.system || 'N/A'}\n\n` +
            `Prior Art Gaps:\n${(idea.priorArtGaps || []).map((g: string) => `- ${g}`).join('\n')}\n\n` +
            `Risks:\n${(idea.risks || []).map((r: string) => `- ${r}`).join('\n')}\n\n` +
            `Next Steps:\n${(idea.nextSteps || []).map((s: string) => `- ${s}`).join('\n')}`;
        }
      } else {
        aiResponse = `Response to question: "${request.requestDetails}"\n\nThis request requires admin review before sharing additional information.`;
      }

      // Save AI response but don't share yet (human-in-loop)
      await storage.updateExpertReviewRequestAIResponse(id, aiResponse, userId);

      res.json({
        success: true,
        request: await storage.getExpertReviewRequestById(id),
        aiResponse,
        message: "AI response generated. Review and approve to share with expert.",
      });
    } catch (error) {
      console.error("Error processing request:", error);
      res.status(500).json({ error: "Failed to process request" });
    }
  });

  // Approve and share response with expert (human-in-loop approval)
  app.post("/api/admin/expert-requests/:id/approve", isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { adminNotes, modifiedResponse } = req.body;
      const userId = (req.session as any).userId;

      const request = await storage.getExpertReviewRequestById(id);
      if (!request) {
        res.status(404).json({ error: "Request not found" });
        return;
      }

      // Update with approval
      await storage.approveExpertReviewRequest(id, userId, adminNotes, modifiedResponse);

      res.json({ success: true, message: "Response approved and shared with expert" });
    } catch (error) {
      console.error("Error approving request:", error);
      res.status(500).json({ error: "Failed to approve request" });
    }
  });

  // Reject expert request
  app.post("/api/admin/expert-requests/:id/reject", isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { adminNotes } = req.body;
      const userId = (req.session as any).userId;

      await storage.rejectExpertReviewRequest(id, userId, adminNotes);

      res.json({ success: true, message: "Request rejected" });
    } catch (error) {
      console.error("Error rejecting request:", error);
      res.status(500).json({ error: "Failed to reject request" });
    }
  });

  // Deactivate an expert review session (admin only)
  app.patch("/api/expert-review/sessions/:id/deactivate", isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deactivateExpertReviewSession(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deactivating session:", error);
      res.status(500).json({ error: "Failed to deactivate session" });
    }
  });

  // ============================================
  // SOLUTION ELABORATION BACKFILL ENDPOINTS
  // ============================================

  // Start backfill for solution elaborations (admin only)
  app.post("/api/admin/backfill-elaborations", isAdmin, async (req, res) => {
    try {
      const { batchSize = 10, delayMs = 2000, maxPatents, topPerIndustry = 5 } = req.body;

      const result = await runBackfillElaborations(
        Number(batchSize),
        Number(delayMs),
        maxPatents ? Number(maxPatents) : undefined,
        Number(topPerIndustry)
      );

      if (result.success) {
        res.json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error("Error starting backfill:", error);
      res.status(500).json({ error: "Failed to start backfill" });
    }
  });

  // Get backfill progress (admin only)
  app.get("/api/admin/backfill-progress", isAdmin, async (req, res) => {
    try {
      const progress = getBackfillProgress();
      res.json(progress);
    } catch (error) {
      console.error("Error getting backfill progress:", error);
      res.status(500).json({ error: "Failed to get backfill progress" });
    }
  });

  // Stop backfill (admin only)
  app.post("/api/admin/backfill-stop", isAdmin, async (req, res) => {
    try {
      const result = stopBackfill();
      res.json(result);
    } catch (error) {
      console.error("Error stopping backfill:", error);
      res.status(500).json({ error: "Failed to stop backfill" });
    }
  });

  // Routes registered - no need to return httpServer, created in index.ts
}
