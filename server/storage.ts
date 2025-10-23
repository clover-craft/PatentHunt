import { 
  users, 
  patents, 
  inventorProfiles,
  batchJobs,
  feedback,
  type User, 
  type InsertUser, 
  type SavedPatent, 
  type PatentIdea,
  type InventorProfile,
  type InsertInventorProfile,
  type UpdateInventorProfile,
  type BatchJob,
  type InsertBatchJob,
  type Feedback,
  type InsertFeedback,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  savePatent(patent: SavedPatent, userId?: string, batchJobId?: string): Promise<SavedPatent>;
  getPatents(userId?: string): Promise<SavedPatent[]>;
  getPatentById(id: string): Promise<SavedPatent | undefined>;
  generateShareToken(patentId: string): Promise<string>;
  getPatentByShareToken(shareToken: string): Promise<SavedPatent | undefined>;
  updatePatentIdea(patentId: string, ideaId: string, updates: Partial<PatentIdea>): Promise<SavedPatent | undefined>;
  
  // Inventor Profile Management - Multiple profiles per user
  getInventorProfiles(userId: string): Promise<InventorProfile[]>;
  getInventorProfileById(id: string, userId: string): Promise<InventorProfile | undefined>;
  getDefaultInventorProfile(userId: string): Promise<InventorProfile | undefined>;
  createInventorProfile(profile: InsertInventorProfile, userId: string): Promise<InventorProfile>;
  updateInventorProfile(id: string, profile: UpdateInventorProfile, userId: string): Promise<InventorProfile | undefined>;
  deleteInventorProfile(id: string, userId: string): Promise<void>;
  setDefaultProfile(id: string, userId: string): Promise<void>;
  
  createBatchJob(batchJob: InsertBatchJob, userId: string): Promise<BatchJob>;
  getBatchJobs(userId: string): Promise<BatchJob[]>;
  getBatchJobById(id: string, userId: string): Promise<BatchJob | undefined>;
  updateBatchJobProgress(id: string, completedJobs: number, status?: "pending" | "processing" | "completed" | "failed"): Promise<void>;
  getBatchJobPatents(batchJobId: string): Promise<SavedPatent[]>;
  
  createFeedback(feedback: InsertFeedback): Promise<Feedback>;
  getAllFeedback(): Promise<Feedback[]>;
  getFeedbackByPatentIdea(patentId: string, ideaId: string): Promise<Feedback[]>;
  updateFeedbackStatus(id: string, reviewed: boolean): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async savePatent(patent: SavedPatent, userId?: string, batchJobId?: string): Promise<SavedPatent> {
    const [savedPatent] = await db
      .insert(patents)
      .values({
        id: patent.id,
        userId: userId || null,
        generatedAt: new Date(patent.generatedAt),
        industry: patent.request.industry,
        subdomain: patent.request.subdomain,
        problem: patent.request.problem,
        numIdeas: patent.request.numIdeas,
        ideas: patent.ideas as any,
        batchJobId: batchJobId || null,
      })
      .returning();

    return {
      id: savedPatent.id,
      generatedAt: savedPatent.generatedAt.toISOString(),
      request: {
        industry: savedPatent.industry,
        subdomain: savedPatent.subdomain,
        problem: savedPatent.problem,
        numIdeas: savedPatent.numIdeas,
      },
      ideas: savedPatent.ideas as PatentIdea[],
    };
  }

  async getPatents(userId?: string): Promise<SavedPatent[]> {
    const query = userId 
      ? db.select().from(patents).where(eq(patents.userId, userId)).orderBy(desc(patents.generatedAt))
      : db.select().from(patents).orderBy(desc(patents.generatedAt));
    
    const patentRecords = await query;
    
    return patentRecords.map(p => ({
      id: p.id,
      generatedAt: p.generatedAt.toISOString(),
      request: {
        industry: p.industry,
        subdomain: p.subdomain,
        problem: p.problem,
        numIdeas: p.numIdeas,
      },
      ideas: p.ideas as PatentIdea[],
    }));
  }

  async getPatentById(id: string): Promise<SavedPatent | undefined> {
    const [patent] = await db.select().from(patents).where(eq(patents.id, id));
    
    if (!patent) {
      return undefined;
    }

    return {
      id: patent.id,
      generatedAt: patent.generatedAt.toISOString(),
      request: {
        industry: patent.industry,
        subdomain: patent.subdomain,
        problem: patent.problem,
        numIdeas: patent.numIdeas,
      },
      ideas: patent.ideas as PatentIdea[],
      shareToken: patent.shareToken,
    };
  }

  async generateShareToken(patentId: string): Promise<string> {
    // Generate a cryptographically secure token (32 bytes = 43 characters base64url)
    const { randomBytes } = await import('crypto');
    const shareToken = randomBytes(32).toString('base64url');
    
    await db
      .update(patents)
      .set({ shareToken })
      .where(eq(patents.id, patentId));
    
    return shareToken;
  }

  async getPatentByShareToken(shareToken: string): Promise<SavedPatent | undefined> {
    const [patent] = await db.select().from(patents).where(eq(patents.shareToken, shareToken));
    
    if (!patent) {
      return undefined;
    }

    return {
      id: patent.id,
      generatedAt: patent.generatedAt.toISOString(),
      request: {
        industry: patent.industry,
        subdomain: patent.subdomain,
        problem: patent.problem,
        numIdeas: patent.numIdeas,
      },
      ideas: patent.ideas as PatentIdea[],
      shareToken: patent.shareToken,
    };
  }

  async updatePatentIdea(patentId: string, ideaId: string, updates: Partial<PatentIdea>): Promise<SavedPatent | undefined> {
    const patent = await this.getPatentById(patentId);
    if (!patent) {
      return undefined;
    }

    const updatedIdeas = patent.ideas.map(idea => 
      idea.id === ideaId ? { ...idea, ...updates } : idea
    );

    await db
      .update(patents)
      .set({ ideas: updatedIdeas as any })
      .where(eq(patents.id, patentId));

    return this.getPatentById(patentId);
  }

  async getInventorProfiles(userId: string): Promise<InventorProfile[]> {
    const profiles = await db
      .select()
      .from(inventorProfiles)
      .where(eq(inventorProfiles.userId, userId))
      .orderBy(desc(inventorProfiles.isDefault), desc(inventorProfiles.createdAt));
    
    return profiles;
  }

  async getInventorProfileById(id: string, userId: string): Promise<InventorProfile | undefined> {
    const [profile] = await db
      .select()
      .from(inventorProfiles)
      .where(and(eq(inventorProfiles.id, id), eq(inventorProfiles.userId, userId)));
    
    return profile || undefined;
  }

  async getDefaultInventorProfile(userId: string): Promise<InventorProfile | undefined> {
    const [profile] = await db
      .select()
      .from(inventorProfiles)
      .where(and(eq(inventorProfiles.userId, userId), eq(inventorProfiles.isDefault, true)));
    
    return profile || undefined;
  }

  async createInventorProfile(profile: InsertInventorProfile, userId: string): Promise<InventorProfile> {
    // If this is the first profile, make it default
    const existingProfiles = await this.getInventorProfiles(userId);
    const isFirstProfile = existingProfiles.length === 0;
    
    const [created] = await db
      .insert(inventorProfiles)
      .values({
        ...profile,
        userId,
        isDefault: isFirstProfile,
      })
      .returning();
    
    return created;
  }

  async updateInventorProfile(id: string, profile: UpdateInventorProfile, userId: string): Promise<InventorProfile | undefined> {
    const [updated] = await db
      .update(inventorProfiles)
      .set({
        ...profile,
        updatedAt: new Date(),
      })
      .where(and(eq(inventorProfiles.id, id), eq(inventorProfiles.userId, userId)))
      .returning();
    
    return updated || undefined;
  }

  async deleteInventorProfile(id: string, userId: string): Promise<void> {
    await db
      .delete(inventorProfiles)
      .where(and(eq(inventorProfiles.id, id), eq(inventorProfiles.userId, userId)));
  }

  async setDefaultProfile(id: string, userId: string): Promise<void> {
    // First, unset all other defaults for this user
    await db
      .update(inventorProfiles)
      .set({ isDefault: false, updatedAt: new Date() })
      .where(eq(inventorProfiles.userId, userId));
    
    // Then set this profile as default
    await db
      .update(inventorProfiles)
      .set({ isDefault: true, updatedAt: new Date() })
      .where(and(eq(inventorProfiles.id, id), eq(inventorProfiles.userId, userId)));
  }

  async createBatchJob(batchJob: InsertBatchJob, userId: string): Promise<BatchJob> {
    const [created] = await db
      .insert(batchJobs)
      .values({
        ...batchJob,
        userId,
        queries: batchJob.queries as any,
      })
      .returning();
    
    return {
      id: created.id,
      userId: created.userId,
      name: created.name,
      status: created.status,
      totalJobs: created.totalJobs,
      completedJobs: created.completedJobs,
      queries: created.queries as any,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };
  }

  async getBatchJobs(userId: string): Promise<BatchJob[]> {
    // If userId is empty, return all batch jobs (auth disabled)
    const query = userId 
      ? db.select().from(batchJobs).where(eq(batchJobs.userId, userId)).orderBy(desc(batchJobs.createdAt))
      : db.select().from(batchJobs).orderBy(desc(batchJobs.createdAt));
    
    const jobs = await query;
    
    return jobs.map(job => ({
      id: job.id,
      userId: job.userId,
      name: job.name,
      status: job.status,
      totalJobs: job.totalJobs,
      completedJobs: job.completedJobs,
      queries: job.queries as any,
      createdAt: job.createdAt.toISOString(),
      updatedAt: job.updatedAt.toISOString(),
    }));
  }

  async getBatchJobById(id: string, userId: string): Promise<BatchJob | undefined> {
    const [job] = await db
      .select()
      .from(batchJobs)
      .where(eq(batchJobs.id, id));
    
    if (!job || job.userId !== userId) {
      return undefined;
    }
    
    return {
      id: job.id,
      userId: job.userId,
      name: job.name,
      status: job.status,
      totalJobs: job.totalJobs,
      completedJobs: job.completedJobs,
      queries: job.queries as any,
      createdAt: job.createdAt.toISOString(),
      updatedAt: job.updatedAt.toISOString(),
    };
  }

  async updateBatchJobProgress(id: string, completedJobs: number, status?: "pending" | "processing" | "completed" | "failed"): Promise<void> {
    await db
      .update(batchJobs)
      .set({
        completedJobs,
        ...(status && { status }),
        updatedAt: new Date(),
      })
      .where(eq(batchJobs.id, id));
  }

  async getBatchJobPatents(batchJobId: string): Promise<SavedPatent[]> {
    const batchPatents = await db
      .select()
      .from(patents)
      .where(eq(patents.batchJobId, batchJobId))
      .orderBy(desc(patents.generatedAt));
    
    return batchPatents.map(patent => ({
      id: patent.id,
      generatedAt: patent.generatedAt.toISOString(),
      request: {
        industry: patent.industry,
        subdomain: patent.subdomain,
        problem: patent.problem,
        numIdeas: patent.numIdeas,
      },
      ideas: patent.ideas as PatentIdea[],
      shareToken: patent.shareToken,
    }));
  }

  async createFeedback(insertFeedback: InsertFeedback): Promise<Feedback> {
    const [created] = await db
      .insert(feedback)
      .values(insertFeedback)
      .returning();
    
    return created;
  }

  async getAllFeedback(): Promise<Feedback[]> {
    const feedbackRecords = await db
      .select()
      .from(feedback)
      .orderBy(desc(feedback.createdAt));
    
    return feedbackRecords;
  }

  async getFeedbackByPatentIdea(patentId: string, ideaId: string): Promise<Feedback[]> {
    const feedbackRecords = await db
      .select()
      .from(feedback)
      .where(and(eq(feedback.patentId, patentId), eq(feedback.ideaId, ideaId)))
      .orderBy(desc(feedback.createdAt));
    
    return feedbackRecords;
  }

  async updateFeedbackStatus(id: string, reviewed: boolean): Promise<void> {
    await db
      .update(feedback)
      .set({ 
        status: reviewed ? "reviewed" : "pending",
        reviewedAt: reviewed ? new Date() : null,
      })
      .where(eq(feedback.id, id));
  }
}

export const storage = new DatabaseStorage();
