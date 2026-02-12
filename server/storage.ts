import {
  users,
  patents,
  inventorProfiles,
  batchJobs,
  feedback,
  industries,
  jobPostings,
  expertApplications,
  expertProfiles,
  pdfShareHistory,
  priorArtSearches,
  idsDocuments,
  usptoApplications,
  competitorAlerts,
  competitorFilings,
  patentChatHistory,
  expertReviewSessions,
  expertReviewComments,
  expertReviewRequests,
  adminNotifications,
  expertStatusUpdates,
  patentDeepResearch,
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
  type Industry,
  type JobPosting,
  type ExpertApplication,
  type InsertJobPosting,
  type InsertExpertApplication,
  type ExpertProfile,
  type InsertExpertProfile,
  type UpdateExpertProfile,
  type PdfShareHistory,
  type UsptoApplication,
  type InsertUsptoApplication,
  type CompetitorAlert,
  type InsertCompetitorAlert,
  type CompetitorFiling,
  type InsertCompetitorFiling,
  type PatentChatMessage,
  type InsertPatentChatMessage,
  type ExpertReviewSession,
  type InsertExpertReviewSession,
  type ExpertReviewComment,
  type InsertExpertReviewComment,
  type ExpertReviewRequest,
  type InsertExpertReviewRequest,
  type AdminNotification,
  type InsertAdminNotification,
  type ExpertStatusUpdate,
  type InsertExpertStatusUpdate,
  type PatentDeepResearch,
  type InsertPatentDeepResearch,
  type UpdatePatentDeepResearch,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, ne, inArray } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserById(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  getPendingUsers(): Promise<User[]>;
  updateUserApproval(userId: string, isApproved: boolean, role?: string): Promise<User | undefined>;
  
  savePatent(patent: SavedPatent, userId?: string, batchJobId?: string): Promise<SavedPatent>;
  getPatents(userId?: string): Promise<SavedPatent[]>;
  getPatentById(id: string): Promise<SavedPatent | undefined>;
  generateShareToken(patentId: string): Promise<string>;
  getPatentByShareToken(shareToken: string): Promise<SavedPatent | undefined>;
  updatePatentIdea(patentId: string, ideaId: string, updates: Partial<PatentIdea>): Promise<SavedPatent | undefined>;
  updatePatent(patentId: string, updates: { ideas?: PatentIdea[] }): Promise<void>;
  getAllPatents(): Promise<SavedPatent[]>;
  assignPatentToExpert(patentId: string, expertUserId: string, expertName: string): Promise<void>;
  unassignPatentFromExpert(patentId: string): Promise<void>;
  getApprovedExperts(): Promise<User[]>;
  // Status workflow: cold (new) → warm (assigned/in review) → hot (validated) → won (filed)
  updatePatentStatus(patentId: string, status: "cold" | "warm" | "hot" | "won" | "rejected", updatedBy: string, validationNotes?: string): Promise<void>;
  getPatentsByExpert(expertUserId: string): Promise<SavedPatent[]>;
  getPatentsByStatus(status: "cold" | "warm" | "hot" | "won" | "rejected"): Promise<SavedPatent[]>;
  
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
  getBatchJobById(id: string, userId?: string): Promise<BatchJob | undefined>;
  updateBatchJobProgress(id: string, completedJobs: number, status?: "pending" | "processing" | "completed" | "failed" | "cancelled"): Promise<void>;
  getBatchJobPatents(batchJobId: string): Promise<SavedPatent[]>;
  
  createFeedback(feedback: InsertFeedback): Promise<Feedback>;
  getAllFeedback(): Promise<Feedback[]>;
  getFeedbackByPatentIdea(patentId: string, ideaId: string): Promise<Feedback[]>;
  updateFeedbackStatus(id: string, reviewed: boolean): Promise<void>;
  
  // Industries
  getIndustries(): Promise<Industry[]>;
  getIndustryById(id: string): Promise<Industry | null>;
  getIndustryBySlug(slug: string): Promise<Industry | null>;
  
  // Job Postings
  createJobPosting(data: Omit<InsertJobPosting, "id" | "postedAt" | "applicantCount">): Promise<JobPosting>;
  createManualJobPosting(data: Omit<InsertJobPosting, "id" | "postedAt" | "applicantCount" | "patentId"> & { patentId?: string }): Promise<JobPosting>;
  getJobPostingById(id: string): Promise<JobPosting | null>;
  getJobPostingByPatentId(patentId: string): Promise<JobPosting | null>;
  listJobPostings(filters: {
    industryId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<JobPosting[]>;
  updateJobPostingStatus(id: string, status: "draft" | "open" | "closed" | "filled"): Promise<void>;
  updateJobPosting(id: string, updates: { title?: string; htmlContent?: string; patentCount?: number; updatedAt?: Date }): Promise<void>;
  incrementApplicantCount(jobPostingId: string): Promise<void>;
  incrementJobViewCount(jobPostingId: string): Promise<void>;
  deleteJobPosting(id: string): Promise<void>;
  
  // Expert Applications
  createExpertApplication(data: Omit<InsertExpertApplication, "id" | "createdAt">): Promise<ExpertApplication>;
  getExpertApplicationById(id: string): Promise<ExpertApplication | null>;
  getExpertApplicationByJobAndEmail(jobPostingId: string, email: string): Promise<ExpertApplication | null>;
  listExpertApplications(filters: {
    jobPostingId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<ExpertApplication[]>;
  updateExpertApplicationStatus(id: string, status: "submitted" | "reviewing" | "accepted" | "rejected", adminNotes?: string): Promise<void>;
  
  // Expert Profiles
  getExpertProfileByUserId(userId: string): Promise<ExpertProfile | null>;
  createExpertProfile(data: InsertExpertProfile, userId: string): Promise<ExpertProfile>;
  updateExpertProfile(userId: string, data: UpdateExpertProfile): Promise<ExpertProfile>;
  
  // Visitor Patents (Public Pool)
  createVisitorPatent(patent: SavedPatent, visitorContact: { name: string; email: string }): Promise<SavedPatent>;
  getPublicPoolPatents(): Promise<SavedPatent[]>;
  reviewPublicPoolPatent(patentId: string, status: "approved" | "rejected", adminUserId: string): Promise<void>;
  deletePublicPoolPatent(patentId: string): Promise<void>;
  
  // PDF Share History
  createPdfShareHistory(data: { userId: string; industry: string; sharedWith: string; shareMethod: "email" | "link" | "download"; shareToken?: string }): Promise<void>;
  getPdfShareHistory(userId: string, industry: string): Promise<any[]>;
  getAllPdfShareHistory(userId: string): Promise<any[]>;

  // Prior Art Searches
  savePriorArtSearch(data: {
    patentId: string;
    ideaIndex: number;
    userId: string;
    searchDepth: "quick" | "standard" | "comprehensive";
    searchParams: any;
    results: any;
    searchDurationMs?: number;
    sourcesSearched?: string[];
    totalResultsFound?: number;
    noveltyScore?: number;
    recommendation?: "proceed" | "modify_claims" | "narrow_scope" | "abandon";
  }): Promise<any>;
  getPriorArtSearchHistory(patentId: string, ideaIndex: number): Promise<any[]>;

  // IDS Documents
  saveIDSDocument(data: {
    patentId: string;
    userId: string;
    searchId?: string;
    firstNamedInventor: string;
    applicationNumber?: string;
    filingDate?: Date | null;
    idsData: any;
    totalCitations: number;
  }): Promise<any>;
  getIDSDocuments(patentId: string): Promise<any[]>;
  
  // Patent Chat History - stores AI research conversations for each patent idea
  saveChatMessage(data: InsertPatentChatMessage): Promise<PatentChatMessage>;
  getChatHistory(patentId: string, ideaId: string): Promise<PatentChatMessage[]>;
  clearChatHistory(patentId: string, ideaId: string): Promise<void>;
  
  // Patent Deep Research - Gemini-powered deep research for patent ideas
  createDeepResearch(data: InsertPatentDeepResearch): Promise<PatentDeepResearch>;
  getDeepResearchByPatentIdea(patentId: string, ideaId: string): Promise<PatentDeepResearch | undefined>;
  getDeepResearchById(id: string): Promise<PatentDeepResearch | undefined>;
  updateDeepResearch(id: string, data: UpdatePatentDeepResearch): Promise<PatentDeepResearch | undefined>;
  getDeepResearchByPatent(patentId: string): Promise<PatentDeepResearch[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserById(id: string): Promise<User | undefined> {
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

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getPendingUsers(): Promise<User[]> {
    return db.select().from(users).where(eq(users.isApproved, false)).orderBy(desc(users.createdAt));
  }

  async updateUserApproval(userId: string, isApproved: boolean, role?: string): Promise<User | undefined> {
    const updateData: any = { isApproved };
    if (role) {
      updateData.role = role;
    }
    const [user] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, userId))
      .returning();
    return user || undefined;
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
      userId: savedPatent.userId,
      generatedAt: (savedPatent.generatedAt instanceof Date && !isNaN(savedPatent.generatedAt.getTime())) ? savedPatent.generatedAt.toISOString() : new Date().toISOString(),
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
    
    const safeToISOString = (date: Date | null | undefined): string | undefined => {
      if (!date) return undefined;
      if (date instanceof Date && !isNaN(date.getTime())) {
        return date.toISOString();
      }
      return undefined;
    };

    return patentRecords.map(p => ({
      id: p.id,
      userId: p.userId,
      generatedAt: safeToISOString(p.generatedAt) || new Date().toISOString(),
      request: {
        industry: p.industry,
        subdomain: p.subdomain,
        problem: p.problem,
        numIdeas: p.numIdeas,
      },
      ideas: p.ideas as PatentIdea[],
      assignedToExpert: p.assignedToExpert,
      assignedExpertName: p.assignedExpertName,
      assignedAt: safeToISOString(p.assignedAt),
      estimatedCompletionDate: safeToISOString(p.estimatedCompletionDate),
      status: p.status,
      statusUpdatedAt: safeToISOString(p.statusUpdatedAt),
      validatedAt: safeToISOString(p.validatedAt),
      validationNotes: p.validationNotes,
    }));
  }

  async getPatentById(id: string): Promise<SavedPatent | undefined> {
    const [patent] = await db.select().from(patents).where(eq(patents.id, id));
    
    if (!patent) {
      return undefined;
    }

    const safeToISOString = (date: Date | null | undefined): string | undefined => {
      if (!date) return undefined;
      if (date instanceof Date && !isNaN(date.getTime())) {
        return date.toISOString();
      }
      return undefined;
    };

    return {
      id: patent.id,
      userId: patent.userId,
      generatedAt: safeToISOString(patent.generatedAt) || new Date().toISOString(),
      request: {
        industry: patent.industry,
        subdomain: patent.subdomain,
        problem: patent.problem,
        numIdeas: patent.numIdeas,
      },
      ideas: patent.ideas as PatentIdea[],
      shareToken: patent.shareToken,
      assignedToExpert: patent.assignedToExpert,
      assignedExpertName: patent.assignedExpertName,
      assignedAt: safeToISOString(patent.assignedAt),
      estimatedCompletionDate: safeToISOString(patent.estimatedCompletionDate),
      status: patent.status,
      statusUpdatedAt: safeToISOString(patent.statusUpdatedAt),
      validatedAt: safeToISOString(patent.validatedAt),
      validationNotes: patent.validationNotes,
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

    const safeDate = (date: Date | null | undefined): string | undefined => {
      if (!date) return undefined;
      if (date instanceof Date && !isNaN(date.getTime())) return date.toISOString();
      return undefined;
    };

    return {
      id: patent.id,
      userId: patent.userId,
      generatedAt: safeDate(patent.generatedAt) || new Date().toISOString(),
      request: {
        industry: patent.industry,
        subdomain: patent.subdomain,
        problem: patent.problem,
        numIdeas: patent.numIdeas,
      },
      ideas: patent.ideas as PatentIdea[],
      shareToken: patent.shareToken,
      assignedToExpert: patent.assignedToExpert,
      assignedExpertName: patent.assignedExpertName,
      assignedAt: safeDate(patent.assignedAt),
      estimatedCompletionDate: safeDate(patent.estimatedCompletionDate),
      status: patent.status,
      statusUpdatedAt: safeDate(patent.statusUpdatedAt),
      validatedAt: safeDate(patent.validatedAt),
      validationNotes: patent.validationNotes,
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

  async updatePatent(patentId: string, updates: { ideas?: PatentIdea[] }): Promise<void> {
    await db
      .update(patents)
      .set({ ideas: updates.ideas as any })
      .where(eq(patents.id, patentId));
  }

  async getAllPatents(): Promise<SavedPatent[]> {
    return this.getPatents();
  }

  async assignPatentToExpert(patentId: string, expertUserId: string, expertName: string): Promise<void> {
    const assignedDate = new Date();
    // Calculate estimated completion date (7 days from assignment)
    const estimatedCompletion = new Date(assignedDate);
    estimatedCompletion.setDate(estimatedCompletion.getDate() + 7);

    await db
      .update(patents)
      .set({
        assignedToExpert: expertUserId,
        assignedExpertName: expertName,
        assignedAt: assignedDate,
        estimatedCompletionDate: estimatedCompletion,
        status: "warm", // warm = assigned/in review
        statusUpdatedAt: assignedDate,
      })
      .where(eq(patents.id, patentId));
  }

  async unassignPatentFromExpert(patentId: string): Promise<void> {
    await db
      .update(patents)
      .set({
        assignedToExpert: null,
        assignedExpertName: null,
        assignedAt: null,
        estimatedCompletionDate: null,
        status: "cold", // cold = new/unassigned
        statusUpdatedAt: new Date(),
      })
      .where(eq(patents.id, patentId));
  }

  async getApprovedExperts(): Promise<User[]> {
    const experts = await db
      .select()
      .from(users)
      .where(and(eq(users.role, "expert"), eq(users.isApproved, true)));
    
    return experts;
  }

  async updatePatentStatus(
    patentId: string,
    status: "cold" | "warm" | "hot" | "won" | "rejected",
    updatedBy: string,
    validationNotes?: string
  ): Promise<void> {
    const updateData: any = {
      status,
      statusUpdatedAt: new Date(),
      statusUpdatedBy: updatedBy,
    };

    // hot = validated
    if (status === "hot") {
      updateData.validatedAt = new Date();
      if (validationNotes) {
        updateData.validationNotes = validationNotes;
      }
    }

    await db
      .update(patents)
      .set(updateData)
      .where(eq(patents.id, patentId));
  }

  async getPatentsByExpert(expertUserId: string): Promise<SavedPatent[]> {
    const results = await db
      .select()
      .from(patents)
      .where(eq(patents.assignedToExpert, expertUserId))
      .orderBy(desc(patents.assignedAt));
    
    const safeDate = (date: Date | null | undefined): string | undefined => {
      if (!date) return undefined;
      if (date instanceof Date && !isNaN(date.getTime())) return date.toISOString();
      return undefined;
    };

    return results.map(patent => ({
      id: patent.id,
      userId: patent.userId,
      generatedAt: safeDate(patent.generatedAt) || new Date().toISOString(),
      request: {
        industry: patent.industry,
        subdomain: patent.subdomain,
        problem: patent.problem,
        numIdeas: patent.numIdeas,
      },
      ideas: patent.ideas as PatentIdea[],
      shareToken: patent.shareToken,
      assignedToExpert: patent.assignedToExpert,
      assignedExpertName: patent.assignedExpertName,
      assignedAt: safeDate(patent.assignedAt),
      estimatedCompletionDate: safeDate(patent.estimatedCompletionDate),
      status: patent.status,
      statusUpdatedAt: safeDate(patent.statusUpdatedAt),
      validatedAt: safeDate(patent.validatedAt),
      validationNotes: patent.validationNotes,
    }));
  }

  async getPatentsByStatus(status: "cold" | "warm" | "hot" | "won" | "rejected"): Promise<SavedPatent[]> {
    const results = await db
      .select()
      .from(patents)
      .where(eq(patents.status, status))
      .orderBy(desc(patents.generatedAt));
    
    const safeDate = (date: Date | null | undefined): string | undefined => {
      if (!date) return undefined;
      if (date instanceof Date && !isNaN(date.getTime())) return date.toISOString();
      return undefined;
    };

    return results.map(patent => ({
      id: patent.id,
      userId: patent.userId,
      generatedAt: safeDate(patent.generatedAt) || new Date().toISOString(),
      request: {
        industry: patent.industry,
        subdomain: patent.subdomain,
        problem: patent.problem,
        numIdeas: patent.numIdeas,
      },
      ideas: patent.ideas as PatentIdea[],
      shareToken: patent.shareToken,
      assignedToExpert: patent.assignedToExpert,
      assignedExpertName: patent.assignedExpertName,
      assignedAt: safeDate(patent.assignedAt),
      estimatedCompletionDate: safeDate(patent.estimatedCompletionDate),
      status: patent.status,
      statusUpdatedAt: safeDate(patent.statusUpdatedAt),
      validatedAt: safeDate(patent.validatedAt),
      validationNotes: patent.validationNotes,
    }));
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
    const id = crypto.randomUUID();
    const now = new Date();
    
    const insertValues = {
      id,
      userId,
      name: batchJob.name || null,
      status: "pending" as const,
      totalJobs: batchJob.totalJobs,
      completedJobs: 0,
      queries: batchJob.queries as any,
      contextNotes: batchJob.contextNotes || null,
      createdAt: now,
      updatedAt: now,
    };
    
    await db.insert(batchJobs).values(insertValues);
    
    return {
      id,
      userId,
      name: insertValues.name,
      status: insertValues.status,
      totalJobs: insertValues.totalJobs,
      completedJobs: insertValues.completedJobs,
      queries: batchJob.queries as any,
      contextNotes: insertValues.contextNotes,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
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
      contextNotes: job.contextNotes,
      createdAt: job.createdAt instanceof Date && !isNaN(job.createdAt.getTime()) 
        ? job.createdAt.toISOString() 
        : new Date().toISOString(),
      updatedAt: job.updatedAt instanceof Date && !isNaN(job.updatedAt.getTime()) 
        ? job.updatedAt.toISOString() 
        : new Date().toISOString(),
    }));
  }

  async getBatchJobById(id: string, userId?: string): Promise<BatchJob | undefined> {
    const [job] = await db
      .select()
      .from(batchJobs)
      .where(eq(batchJobs.id, id));
    
    if (!job) {
      return undefined;
    }
    
    // If userId is provided, verify ownership
    if (userId && job.userId !== userId) {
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
      contextNotes: job.contextNotes,
      createdAt: job.createdAt instanceof Date && !isNaN(job.createdAt.getTime()) 
        ? job.createdAt.toISOString() 
        : new Date().toISOString(),
      updatedAt: job.updatedAt instanceof Date && !isNaN(job.updatedAt.getTime()) 
        ? job.updatedAt.toISOString() 
        : new Date().toISOString(),
    };
  }

  async updateBatchJobProgress(id: string, completedJobs: number, status?: "pending" | "processing" | "completed" | "failed" | "cancelled"): Promise<void> {
    // Atomic safeguard: prevent overwriting "cancelled" status with "completed"
    // If trying to set status to "completed", also check that current status is not "cancelled"
    const whereConditions = status === "completed" 
      ? and(eq(batchJobs.id, id), ne(batchJobs.status, "cancelled"))
      : eq(batchJobs.id, id);
    
    await db
      .update(batchJobs)
      .set({
        completedJobs,
        ...(status && { status }),
        updatedAt: new Date(),
      })
      .where(whereConditions);
  }

  async getBatchJobPatents(batchJobId: string): Promise<SavedPatent[]> {
    const batchPatents = await db
      .select()
      .from(patents)
      .where(eq(patents.batchJobId, batchJobId))
      .orderBy(desc(patents.generatedAt));
    
    const safeDate = (date: Date | null | undefined): string | undefined => {
      if (!date) return undefined;
      if (date instanceof Date && !isNaN(date.getTime())) return date.toISOString();
      return undefined;
    };

    return batchPatents.map(patent => ({
      id: patent.id,
      userId: patent.userId,
      generatedAt: safeDate(patent.generatedAt) || new Date().toISOString(),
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

  async getIndustries(): Promise<Industry[]> {
    try {
      const industryList = await db
        .select()
        .from(industries)
        .orderBy(desc(industries.createdAt));
      
      return industryList;
    } catch (error) {
      console.error("Error fetching industries:", error);
      throw error;
    }
  }

  async getIndustryById(id: string): Promise<Industry | null> {
    try {
      const [industry] = await db
        .select()
        .from(industries)
        .where(eq(industries.id, id));
      
      return industry || null;
    } catch (error) {
      console.error("Error fetching industry by ID:", error);
      throw error;
    }
  }

  async getIndustryBySlug(slug: string): Promise<Industry | null> {
    try {
      const [industry] = await db
        .select()
        .from(industries)
        .where(eq(industries.slug, slug));
      
      return industry || null;
    } catch (error) {
      console.error("Error fetching industry by slug:", error);
      throw error;
    }
  }

  async createJobPosting(data: Omit<InsertJobPosting, "id" | "postedAt" | "applicantCount">): Promise<JobPosting> {
    try {
      const [created] = await db
        .insert(jobPostings)
        .values(data)
        .returning();
      
      return created;
    } catch (error) {
      console.error("Error creating job posting:", error);
      throw error;
    }
  }

  async getJobPostingById(id: string): Promise<JobPosting | null> {
    try {
      const [jobPosting] = await db
        .select()
        .from(jobPostings)
        .where(eq(jobPostings.id, id));
      
      return jobPosting || null;
    } catch (error) {
      console.error("Error fetching job posting by ID:", error);
      throw error;
    }
  }

  async getJobPostingByPatentId(patentId: string): Promise<JobPosting | null> {
    try {
      const [jobPosting] = await db
        .select()
        .from(jobPostings)
        .where(eq(jobPostings.patentId, patentId));
      
      return jobPosting || null;
    } catch (error) {
      console.error("Error fetching job posting by patent ID:", error);
      throw error;
    }
  }

  async listJobPostings(filters: {
    industryId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<JobPosting[]> {
    try {
      let query = db.select().from(jobPostings);
      
      const conditions = [];
      if (filters.industryId) {
        conditions.push(eq(jobPostings.industryId, filters.industryId));
      }
      if (filters.status) {
        conditions.push(eq(jobPostings.status, filters.status as any));
      }
      
      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }
      
      query = query.orderBy(desc(jobPostings.postedAt)) as any;
      
      if (filters.limit) {
        query = query.limit(filters.limit) as any;
      }
      if (filters.offset) {
        query = query.offset(filters.offset) as any;
      }
      
      const results = await query;
      return results;
    } catch (error) {
      console.error("Error listing job postings:", error);
      throw error;
    }
  }

  async updateJobPostingStatus(id: string, status: "draft" | "open" | "closed" | "filled"): Promise<void> {
    try {
      const updates: any = { status };
      
      if (status === "closed" || status === "filled") {
        updates.closedAt = new Date();
      }
      
      await db
        .update(jobPostings)
        .set(updates)
        .where(eq(jobPostings.id, id));
    } catch (error) {
      console.error("Error updating job posting status:", error);
      throw error;
    }
  }

  async updateJobPosting(id: string, updates: { title?: string; htmlContent?: string; patentCount?: number; updatedAt?: Date }): Promise<void> {
    try {
      await db
        .update(jobPostings)
        .set(updates)
        .where(eq(jobPostings.id, id));
    } catch (error) {
      console.error("Error updating job posting:", error);
      throw error;
    }
  }

  async incrementApplicantCount(jobPostingId: string): Promise<void> {
    try {
      const [currentPosting] = await db
        .select()
        .from(jobPostings)
        .where(eq(jobPostings.id, jobPostingId));
      
      if (currentPosting) {
        await db
          .update(jobPostings)
          .set({ applicantCount: currentPosting.applicantCount + 1 })
          .where(eq(jobPostings.id, jobPostingId));
      }
    } catch (error) {
      console.error("Error incrementing applicant count:", error);
      throw error;
    }
  }

  async incrementJobViewCount(jobPostingId: string): Promise<void> {
    try {
      const [currentPosting] = await db
        .select()
        .from(jobPostings)
        .where(eq(jobPostings.id, jobPostingId));
      
      if (currentPosting) {
        await db
          .update(jobPostings)
          .set({ viewCount: currentPosting.viewCount + 1 })
          .where(eq(jobPostings.id, jobPostingId));
      }
    } catch (error) {
      console.error("Error incrementing view count:", error);
      throw error;
    }
  }

  async createManualJobPosting(data: Omit<InsertJobPosting, "id" | "postedAt" | "applicantCount" | "patentId"> & { patentId?: string }): Promise<JobPosting> {
    try {
      // For manual jobs, we need to create a dummy patent record
      // Or we could make patentId nullable - for now, we'll require it to be provided or create a dummy
      const jobData = {
        ...data,
        patentId: data.patentId || null as any, // This will fail if patentId is NOT NULL in schema
      };
      
      const [created] = await db
        .insert(jobPostings)
        .values(jobData)
        .returning();
      
      return created;
    } catch (error) {
      console.error("Error creating manual job posting:", error);
      throw new Error("Manual job creation requires patentId to be nullable in the schema, or a dummy patent must be created");
    }
  }

  async deleteJobPosting(id: string): Promise<void> {
    try {
      // First delete all related applications
      await db
        .delete(expertApplications)
        .where(eq(expertApplications.jobPostingId, id));
      
      // Then delete the job posting
      await db
        .delete(jobPostings)
        .where(eq(jobPostings.id, id));
    } catch (error) {
      console.error("Error deleting job posting:", error);
      throw error;
    }
  }

  async createExpertApplication(data: Omit<InsertExpertApplication, "id" | "createdAt">): Promise<ExpertApplication> {
    try {
      const [created] = await db
        .insert(expertApplications)
        .values(data)
        .returning();
      
      await this.incrementApplicantCount(data.jobPostingId);
      
      return created;
    } catch (error) {
      console.error("Error creating expert application:", error);
      throw error;
    }
  }

  async getExpertApplicationById(id: string): Promise<ExpertApplication | null> {
    try {
      const [application] = await db
        .select()
        .from(expertApplications)
        .where(eq(expertApplications.id, id));
      
      return application || null;
    } catch (error) {
      console.error("Error fetching expert application by ID:", error);
      throw error;
    }
  }

  async getExpertApplicationByJobAndEmail(jobPostingId: string, email: string): Promise<ExpertApplication | null> {
    try {
      const [application] = await db
        .select()
        .from(expertApplications)
        .where(
          and(
            eq(expertApplications.jobPostingId, jobPostingId),
            eq(expertApplications.email, email)
          )
        );
      
      return application || null;
    } catch (error) {
      console.error("Error checking for duplicate application:", error);
      throw error;
    }
  }

  async listExpertApplications(filters: {
    jobPostingId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<ExpertApplication[]> {
    try {
      let query = db.select().from(expertApplications);
      
      const conditions = [];
      if (filters.jobPostingId) {
        conditions.push(eq(expertApplications.jobPostingId, filters.jobPostingId));
      }
      if (filters.status) {
        conditions.push(eq(expertApplications.status, filters.status as any));
      }
      
      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }
      
      query = query.orderBy(desc(expertApplications.createdAt)) as any;
      
      if (filters.limit) {
        query = query.limit(filters.limit) as any;
      }
      if (filters.offset) {
        query = query.offset(filters.offset) as any;
      }
      
      const results = await query;
      return results;
    } catch (error) {
      console.error("Error listing expert applications:", error);
      throw error;
    }
  }

  async updateExpertApplicationStatus(
    id: string, 
    status: "submitted" | "reviewing" | "accepted" | "rejected", 
    adminNotes?: string
  ): Promise<void> {
    try {
      const updates: any = { 
        status,
        reviewedAt: new Date()
      };
      
      if (adminNotes !== undefined) {
        updates.adminNotes = adminNotes;
      }
      
      await db
        .update(expertApplications)
        .set(updates)
        .where(eq(expertApplications.id, id));
    } catch (error) {
      console.error("Error updating expert application status:", error);
      throw error;
    }
  }

  async getExpertProfileByUserId(userId: string): Promise<ExpertProfile | null> {
    try {
      const [profile] = await db
        .select()
        .from(expertProfiles)
        .where(eq(expertProfiles.userId, userId));
      
      return profile || null;
    } catch (error) {
      console.error("Error fetching expert profile by userId:", error);
      throw error;
    }
  }

  async createExpertProfile(data: InsertExpertProfile, userId: string): Promise<ExpertProfile> {
    try {
      const [created] = await db
        .insert(expertProfiles)
        .values({
          ...data,
          userId,
        })
        .returning();
      
      return created;
    } catch (error) {
      console.error("Error creating expert profile:", error);
      throw error;
    }
  }

  async updateExpertProfile(userId: string, data: UpdateExpertProfile): Promise<ExpertProfile> {
    try {
      const updates = {
        ...data,
        updatedAt: new Date()
      };
      
      const [updated] = await db
        .update(expertProfiles)
        .set(updates)
        .where(eq(expertProfiles.userId, userId))
        .returning();
      
      if (!updated) {
        throw new Error(`Expert profile not found for userId: ${userId}`);
      }
      
      return updated;
    } catch (error) {
      console.error("Error updating expert profile:", error);
      throw error;
    }
  }

  // Visitor Patents (Public Pool) Methods
  async createVisitorPatent(patent: SavedPatent, visitorContact: { name: string; email: string }): Promise<SavedPatent> {
    try {
      const [savedPatent] = await db
        .insert(patents)
        .values({
          id: patent.id,
          userId: null, // No user ID for visitor patents
          generatedAt: new Date(patent.generatedAt),
          industry: patent.request.industry,
          subdomain: patent.request.subdomain,
          problem: patent.request.problem,
          numIdeas: patent.request.numIdeas,
          ideas: patent.ideas as any,
          isPublicPool: true, // Mark as public pool
          publicPoolStatus: "pending", // Start as pending review
          visitorContact: visitorContact as any, // Store visitor contact info
          generationSource: "visitor", // Mark as visitor-generated
        })
        .returning();

      return {
        id: savedPatent.id,
        userId: savedPatent.userId,
        generatedAt: (savedPatent.generatedAt instanceof Date && !isNaN(savedPatent.generatedAt.getTime())) ? savedPatent.generatedAt.toISOString() : new Date().toISOString(),
        request: {
          industry: savedPatent.industry,
          subdomain: savedPatent.subdomain,
          problem: savedPatent.problem,
          numIdeas: savedPatent.numIdeas,
        },
        ideas: savedPatent.ideas as PatentIdea[],
      };
    } catch (error) {
      console.error("Error creating visitor patent:", error);
      throw error;
    }
  }

  async getPublicPoolPatents(): Promise<any[]> {
    try {
      const patentRecords = await db
        .select()
        .from(patents)
        .where(eq(patents.isPublicPool, true))
        .orderBy(desc(patents.generatedAt));

      return patentRecords.map(p => {
        const safeDate = (date: Date | null | undefined): string | undefined => {
          if (!date) return undefined;
          if (date instanceof Date && !isNaN(date.getTime())) return date.toISOString();
          return undefined;
        };
        return {
          id: p.id,
          userId: p.userId,
          generatedAt: safeDate(p.generatedAt) || new Date().toISOString(),
          request: {
            industry: p.industry,
            subdomain: p.subdomain,
            problem: p.problem,
            numIdeas: p.numIdeas,
          },
          ideas: p.ideas as PatentIdea[],
          visitorContact: p.visitorContact as any,
          publicPoolStatus: p.publicPoolStatus,
          publicPoolReviewedBy: p.publicPoolReviewedBy,
          publicPoolReviewedAt: safeDate(p.publicPoolReviewedAt),
        };
      });
    } catch (error) {
      console.error("Error fetching public pool patents:", error);
      throw error;
    }
  }

  async reviewPublicPoolPatent(patentId: string, status: "approved" | "rejected", adminUserId: string): Promise<void> {
    try {
      await db
        .update(patents)
        .set({
          publicPoolStatus: status,
          publicPoolReviewedBy: adminUserId,
          publicPoolReviewedAt: new Date(),
        })
        .where(eq(patents.id, patentId));
    } catch (error) {
      console.error("Error reviewing public pool patent:", error);
      throw error;
    }
  }

  async deletePublicPoolPatent(patentId: string): Promise<void> {
    try {
      await db
        .delete(patents)
        .where(eq(patents.id, patentId));
    } catch (error) {
      console.error("Error deleting public pool patent:", error);
      throw error;
    }
  }

  async createPdfShareHistory(data: { userId: string; industry: string; sharedWith: string; shareMethod: "email" | "link" | "download"; shareToken?: string }): Promise<void> {
    try {
      await db.insert(pdfShareHistory).values({
        userId: data.userId,
        industry: data.industry,
        sharedWith: data.sharedWith,
        shareMethod: data.shareMethod,
        shareToken: data.shareToken || null,
      });
    } catch (error) {
      console.error("Error creating PDF share history:", error);
      throw error;
    }
  }

  async getPdfShareHistory(userId: string, industry: string): Promise<PdfShareHistory[]> {
    try {
      const history = await db
        .select()
        .from(pdfShareHistory)
        .where(and(eq(pdfShareHistory.userId, userId), eq(pdfShareHistory.industry, industry)))
        .orderBy(desc(pdfShareHistory.sharedAt));
      
      return history;
    } catch (error) {
      console.error("Error fetching PDF share history:", error);
      throw error;
    }
  }

  async getAllPdfShareHistory(userId: string): Promise<PdfShareHistory[]> {
    try {
      const history = await db
        .select()
        .from(pdfShareHistory)
        .where(eq(pdfShareHistory.userId, userId))
        .orderBy(desc(pdfShareHistory.sharedAt));

      return history;
    } catch (error) {
      console.error("Error fetching all PDF share history:", error);
      throw error;
    }
  }

  // Prior Art Search methods
  async savePriorArtSearch(data: {
    patentId: string;
    ideaIndex: number;
    userId: string;
    searchDepth: "quick" | "standard" | "comprehensive";
    searchParams: any;
    results: any;
    searchDurationMs?: number;
    sourcesSearched?: string[];
    totalResultsFound?: number;
    noveltyScore?: number;
    recommendation?: "proceed" | "modify_claims" | "narrow_scope" | "abandon";
  }): Promise<any> {
    try {
      const [search] = await db
        .insert(priorArtSearches)
        .values({
          patentId: data.patentId,
          ideaIndex: data.ideaIndex,
          userId: data.userId,
          searchDepth: data.searchDepth,
          searchParams: data.searchParams,
          results: data.results,
          searchDurationMs: data.searchDurationMs,
          sourcesSearched: data.sourcesSearched,
          totalResultsFound: data.totalResultsFound,
          noveltyScore: data.noveltyScore,
          recommendation: data.recommendation,
        })
        .returning();

      return search;
    } catch (error) {
      console.error("Error saving prior art search:", error);
      throw error;
    }
  }

  async getPriorArtSearchHistory(patentId: string, ideaIndex: number): Promise<any[]> {
    try {
      const searches = await db
        .select()
        .from(priorArtSearches)
        .where(
          and(
            eq(priorArtSearches.patentId, patentId),
            eq(priorArtSearches.ideaIndex, ideaIndex)
          )
        )
        .orderBy(desc(priorArtSearches.searchedAt));

      return searches;
    } catch (error) {
      console.error("Error fetching prior art search history:", error);
      throw error;
    }
  }

  // IDS Document methods
  async saveIDSDocument(data: {
    patentId: string;
    userId: string;
    searchId?: string;
    firstNamedInventor: string;
    applicationNumber?: string;
    filingDate?: Date | null;
    idsData: any;
    totalCitations: number;
  }): Promise<any> {
    try {
      const [idsDoc] = await db
        .insert(idsDocuments)
        .values({
          patentId: data.patentId,
          userId: data.userId,
          searchId: data.searchId,
          firstNamedInventor: data.firstNamedInventor,
          applicationNumber: data.applicationNumber,
          filingDate: data.filingDate,
          idsData: data.idsData,
          totalCitations: data.totalCitations,
        })
        .returning();

      return idsDoc;
    } catch (error) {
      console.error("Error saving IDS document:", error);
      throw error;
    }
  }

  async getIDSDocuments(patentId: string): Promise<any[]> {
    try {
      const documents = await db
        .select()
        .from(idsDocuments)
        .where(eq(idsDocuments.patentId, patentId))
        .orderBy(desc(idsDocuments.generatedAt));

      return documents;
    } catch (error) {
      console.error("Error fetching IDS documents:", error);
      throw error;
    }
  }

  // =============================================================================
  // USPTO Applications
  // =============================================================================

  async getUsptoApplications(userId: string): Promise<UsptoApplication[]> {
    try {
      const apps = await db
        .select()
        .from(usptoApplications)
        .where(eq(usptoApplications.userId, userId))
        .orderBy(desc(usptoApplications.lastSyncedAt));

      return apps;
    } catch (error) {
      console.error("Error fetching USPTO applications:", error);
      throw error;
    }
  }

  async getUsptoApplicationById(id: string, userId: string): Promise<UsptoApplication | undefined> {
    try {
      const [app] = await db
        .select()
        .from(usptoApplications)
        .where(and(eq(usptoApplications.id, id), eq(usptoApplications.userId, userId)));

      return app;
    } catch (error) {
      console.error("Error fetching USPTO application:", error);
      throw error;
    }
  }

  async createUsptoApplication(data: Omit<InsertUsptoApplication, "id">): Promise<UsptoApplication> {
    try {
      const [app] = await db
        .insert(usptoApplications)
        .values(data)
        .returning();

      return app;
    } catch (error) {
      console.error("Error creating USPTO application:", error);
      throw error;
    }
  }

  async updateUsptoApplication(id: string, userId: string, data: Partial<InsertUsptoApplication>): Promise<UsptoApplication | undefined> {
    try {
      const [app] = await db
        .update(usptoApplications)
        .set({ ...data, lastSyncedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(usptoApplications.id, id), eq(usptoApplications.userId, userId)))
        .returning();

      return app;
    } catch (error) {
      console.error("Error updating USPTO application:", error);
      throw error;
    }
  }

  async deleteUsptoApplication(id: string, userId: string): Promise<void> {
    try {
      await db
        .delete(usptoApplications)
        .where(and(eq(usptoApplications.id, id), eq(usptoApplications.userId, userId)));
    } catch (error) {
      console.error("Error deleting USPTO application:", error);
      throw error;
    }
  }

  // =============================================================================
  // Competitor Alerts
  // =============================================================================

  async getCompetitorAlerts(userId: string): Promise<CompetitorAlert[]> {
    try {
      const alerts = await db
        .select()
        .from(competitorAlerts)
        .where(eq(competitorAlerts.userId, userId))
        .orderBy(desc(competitorAlerts.createdAt));

      return alerts;
    } catch (error) {
      console.error("Error fetching competitor alerts:", error);
      throw error;
    }
  }

  async getCompetitorAlertById(id: string, userId: string): Promise<CompetitorAlert | undefined> {
    try {
      const [alert] = await db
        .select()
        .from(competitorAlerts)
        .where(and(eq(competitorAlerts.id, id), eq(competitorAlerts.userId, userId)));

      return alert;
    } catch (error) {
      console.error("Error fetching competitor alert:", error);
      throw error;
    }
  }

  async createCompetitorAlert(data: Omit<InsertCompetitorAlert, "id">): Promise<CompetitorAlert> {
    try {
      const [alert] = await db
        .insert(competitorAlerts)
        .values(data)
        .returning();

      return alert;
    } catch (error) {
      console.error("Error creating competitor alert:", error);
      throw error;
    }
  }

  async updateCompetitorAlertLastChecked(id: string, userId: string): Promise<void> {
    try {
      await db
        .update(competitorAlerts)
        .set({ lastChecked: new Date(), updatedAt: new Date() })
        .where(and(eq(competitorAlerts.id, id), eq(competitorAlerts.userId, userId)));
    } catch (error) {
      console.error("Error updating competitor alert:", error);
      throw error;
    }
  }

  async deleteCompetitorAlert(id: string, userId: string): Promise<void> {
    try {
      // First delete related filings
      await db
        .delete(competitorFilings)
        .where(eq(competitorFilings.alertId, id));

      // Then delete the alert
      await db
        .delete(competitorAlerts)
        .where(and(eq(competitorAlerts.id, id), eq(competitorAlerts.userId, userId)));
    } catch (error) {
      console.error("Error deleting competitor alert:", error);
      throw error;
    }
  }

  // =============================================================================
  // Competitor Filings
  // =============================================================================

  async createCompetitorFiling(data: Omit<InsertCompetitorFiling, "id">): Promise<CompetitorFiling> {
    try {
      const [filing] = await db
        .insert(competitorFilings)
        .values(data)
        .returning();

      return filing;
    } catch (error) {
      console.error("Error creating competitor filing:", error);
      throw error;
    }
  }

  async getRecentCompetitorFilings(userId: string): Promise<CompetitorFiling[]> {
    try {
      // Get all alerts for this user first
      const userAlerts = await db
        .select({ id: competitorAlerts.id })
        .from(competitorAlerts)
        .where(eq(competitorAlerts.userId, userId));

      const alertIds = userAlerts.map((a) => a.id);

      if (alertIds.length === 0) {
        return [];
      }

      // Get recent filings for those alerts
      const filings = await db
        .select()
        .from(competitorFilings)
        .orderBy(desc(competitorFilings.discoveredAt))
        .limit(50);

      // Filter to only filings belonging to user's alerts
      return filings.filter((f) => alertIds.includes(f.alertId));
    } catch (error) {
      console.error("Error fetching competitor filings:", error);
      throw error;
    }
  }

  async updateCompetitorFilingStatus(id: string, userId: string, status: string): Promise<CompetitorFiling | undefined> {
    try {
      // Verify the filing belongs to a user's alert
      const userAlerts = await db
        .select({ id: competitorAlerts.id })
        .from(competitorAlerts)
        .where(eq(competitorAlerts.userId, userId));

      const alertIds = userAlerts.map((a) => a.id);

      const [filing] = await db
        .update(competitorFilings)
        .set({
          status: status as "new" | "viewed" | "dismissed" | "flagged",
          viewedAt: status === "viewed" ? new Date() : undefined,
        })
        .where(eq(competitorFilings.id, id))
        .returning();

      // Check if this filing belongs to user
      if (filing && !alertIds.includes(filing.alertId)) {
        return undefined;
      }

      return filing;
    } catch (error) {
      console.error("Error updating competitor filing status:", error);
      throw error;
    }
  }

  // =============================================================================
  // Patent Chat History - AI Research Conversations
  // =============================================================================

  async saveChatMessage(data: InsertPatentChatMessage): Promise<PatentChatMessage> {
    try {
      const [message] = await db
        .insert(patentChatHistory)
        .values(data)
        .returning();
      return message;
    } catch (error) {
      console.error("Error saving chat message:", error);
      throw error;
    }
  }

  async getChatHistory(patentId: string, ideaId: string): Promise<PatentChatMessage[]> {
    try {
      return db
        .select()
        .from(patentChatHistory)
        .where(
          and(
            eq(patentChatHistory.patentId, patentId),
            eq(patentChatHistory.ideaId, ideaId)
          )
        )
        .orderBy(patentChatHistory.createdAt);
    } catch (error) {
      console.error("Error fetching chat history:", error);
      throw error;
    }
  }

  async clearChatHistory(patentId: string, ideaId: string): Promise<void> {
    try {
      await db
        .delete(patentChatHistory)
        .where(
          and(
            eq(patentChatHistory.patentId, patentId),
            eq(patentChatHistory.ideaId, ideaId)
          )
        );
    } catch (error) {
      console.error("Error clearing chat history:", error);
      throw error;
    }
  }

  // =============================================================================
  // Expert Review Portal - Password-protected review sessions
  // =============================================================================

  async createExpertReviewSession(data: InsertExpertReviewSession): Promise<ExpertReviewSession> {
    try {
      const [session] = await db
        .insert(expertReviewSessions)
        .values(data)
        .returning();
      return session;
    } catch (error) {
      console.error("Error creating expert review session:", error);
      throw error;
    }
  }

  async getExpertReviewSessions(): Promise<ExpertReviewSession[]> {
    try {
      return db
        .select()
        .from(expertReviewSessions)
        .orderBy(desc(expertReviewSessions.createdAt));
    } catch (error) {
      console.error("Error fetching expert review sessions:", error);
      throw error;
    }
  }

  async getExpertReviewSessionByToken(accessToken: string): Promise<ExpertReviewSession | undefined> {
    try {
      const [session] = await db
        .select()
        .from(expertReviewSessions)
        .where(eq(expertReviewSessions.accessToken, accessToken));
      return session;
    } catch (error) {
      console.error("Error fetching expert review session:", error);
      throw error;
    }
  }

  async updateExpertReviewSessionAccess(sessionId: string): Promise<void> {
    try {
      const [session] = await db
        .select()
        .from(expertReviewSessions)
        .where(eq(expertReviewSessions.id, sessionId));
      
      await db
        .update(expertReviewSessions)
        .set({
          lastAccessedAt: new Date(),
          accessCount: (session?.accessCount || 0) + 1,
        })
        .where(eq(expertReviewSessions.id, sessionId));
    } catch (error) {
      console.error("Error updating session access:", error);
      throw error;
    }
  }

  async deactivateExpertReviewSession(sessionId: string): Promise<void> {
    try {
      await db
        .update(expertReviewSessions)
        .set({ isActive: false })
        .where(eq(expertReviewSessions.id, sessionId));
    } catch (error) {
      console.error("Error deactivating session:", error);
      throw error;
    }
  }

  async getPatentsByIds(patentIds: string[]): Promise<SavedPatent[]> {
    try {
      if (!patentIds || patentIds.length === 0) return [];
      
      const results = await db
        .select()
        .from(patents)
        .where(inArray(patents.id, patentIds));
      
      return results.map(row => ({
        id: row.id,
        userId: row.userId,
        generatedAt: (row.generatedAt instanceof Date && !isNaN(row.generatedAt.getTime())) ? row.generatedAt.toISOString() : new Date().toISOString(),
        request: {
          industry: row.industry,
          subdomain: row.subdomain,
          problem: row.problem,
          numIdeas: row.numIdeas,
        },
        ideas: row.ideas as PatentIdea[],
        shareToken: row.shareToken,
        status: row.status as "cold" | "warm" | "hot" | "won" | "rejected",
        industry: row.industry,
        subdomain: row.subdomain,
        problem: row.problem,
      }));
    } catch (error) {
      console.error("Error fetching patents by IDs:", error);
      throw error;
    }
  }

  // Expert Review Comments
  async createExpertReviewComment(data: InsertExpertReviewComment): Promise<ExpertReviewComment> {
    try {
      const [comment] = await db
        .insert(expertReviewComments)
        .values(data)
        .returning();
      return comment;
    } catch (error) {
      console.error("Error creating comment:", error);
      throw error;
    }
  }

  async getExpertReviewComments(sessionId: string): Promise<ExpertReviewComment[]> {
    try {
      return db
        .select()
        .from(expertReviewComments)
        .where(eq(expertReviewComments.sessionId, sessionId))
        .orderBy(desc(expertReviewComments.createdAt));
    } catch (error) {
      console.error("Error fetching comments:", error);
      throw error;
    }
  }

  // Expert Review Requests
  async createExpertReviewRequest(data: InsertExpertReviewRequest): Promise<ExpertReviewRequest> {
    try {
      const [request] = await db
        .insert(expertReviewRequests)
        .values(data)
        .returning();
      return request;
    } catch (error) {
      console.error("Error creating request:", error);
      throw error;
    }
  }

  async getExpertReviewRequests(sessionId: string): Promise<ExpertReviewRequest[]> {
    try {
      return db
        .select()
        .from(expertReviewRequests)
        .where(eq(expertReviewRequests.sessionId, sessionId))
        .orderBy(desc(expertReviewRequests.createdAt));
    } catch (error) {
      console.error("Error fetching requests:", error);
      throw error;
    }
  }

  async getExpertReviewRequestById(requestId: string): Promise<ExpertReviewRequest | undefined> {
    try {
      const [request] = await db
        .select()
        .from(expertReviewRequests)
        .where(eq(expertReviewRequests.id, requestId));
      return request;
    } catch (error) {
      console.error("Error fetching request:", error);
      throw error;
    }
  }

  async getPendingExpertRequests(): Promise<ExpertReviewRequest[]> {
    try {
      return db
        .select()
        .from(expertReviewRequests)
        .where(eq(expertReviewRequests.status, "pending"))
        .orderBy(desc(expertReviewRequests.createdAt));
    } catch (error) {
      console.error("Error fetching pending requests:", error);
      throw error;
    }
  }

  async updateExpertReviewRequestStatus(requestId: string, status: string): Promise<void> {
    try {
      await db
        .update(expertReviewRequests)
        .set({ 
          status: status as "pending" | "processing" | "approved" | "rejected" | "completed",
          updatedAt: new Date(),
        })
        .where(eq(expertReviewRequests.id, requestId));
    } catch (error) {
      console.error("Error updating request status:", error);
      throw error;
    }
  }

  async updateExpertReviewRequestAIResponse(requestId: string, aiResponse: string, adminUserId: string): Promise<void> {
    try {
      await db
        .update(expertReviewRequests)
        .set({
          aiResponse,
          adminReviewedBy: adminUserId,
          adminReviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(expertReviewRequests.id, requestId));
    } catch (error) {
      console.error("Error updating AI response:", error);
      throw error;
    }
  }

  async approveExpertReviewRequest(requestId: string, adminUserId: string, adminNotes?: string, modifiedResponse?: string): Promise<void> {
    try {
      await db
        .update(expertReviewRequests)
        .set({
          status: "approved",
          adminReviewedBy: adminUserId,
          adminReviewedAt: new Date(),
          adminNotes: adminNotes || null,
          aiResponse: modifiedResponse || undefined,
          sharedWithExpert: true,
          sharedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(expertReviewRequests.id, requestId));
    } catch (error) {
      console.error("Error approving request:", error);
      throw error;
    }
  }

  async rejectExpertReviewRequest(requestId: string, adminUserId: string, adminNotes?: string): Promise<void> {
    try {
      await db
        .update(expertReviewRequests)
        .set({
          status: "rejected",
          adminReviewedBy: adminUserId,
          adminReviewedAt: new Date(),
          adminNotes: adminNotes || null,
          updatedAt: new Date(),
        })
        .where(eq(expertReviewRequests.id, requestId));
    } catch (error) {
      console.error("Error rejecting request:", error);
      throw error;
    }
  }

  // Admin Notifications
  async createAdminNotification(data: InsertAdminNotification): Promise<AdminNotification> {
    try {
      const [notification] = await db
        .insert(adminNotifications)
        .values(data)
        .returning();
      return notification;
    } catch (error) {
      console.error("Error creating notification:", error);
      throw error;
    }
  }

  async getAdminNotifications(unreadOnly: boolean = false): Promise<AdminNotification[]> {
    try {
      if (unreadOnly) {
        return db
          .select()
          .from(adminNotifications)
          .where(eq(adminNotifications.isRead, false))
          .orderBy(desc(adminNotifications.createdAt));
      }
      return db
        .select()
        .from(adminNotifications)
        .orderBy(desc(adminNotifications.createdAt));
    } catch (error) {
      console.error("Error fetching notifications:", error);
      throw error;
    }
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    try {
      await db
        .update(adminNotifications)
        .set({ isRead: true })
        .where(eq(adminNotifications.id, notificationId));
    } catch (error) {
      console.error("Error marking notification read:", error);
      throw error;
    }
  }

  // Expert Status Updates
  async createExpertStatusUpdate(data: InsertExpertStatusUpdate): Promise<ExpertStatusUpdate> {
    try {
      const [update] = await db
        .insert(expertStatusUpdates)
        .values(data)
        .returning();
      return update;
    } catch (error) {
      console.error("Error creating status update:", error);
      throw error;
    }
  }

  // =============================================================================
  // Patent Deep Research - Gemini-powered deep research for patent ideas
  // =============================================================================

  async createDeepResearch(data: InsertPatentDeepResearch): Promise<PatentDeepResearch> {
    try {
      const [research] = await db
        .insert(patentDeepResearch)
        .values(data)
        .returning();
      return research;
    } catch (error) {
      console.error("Error creating deep research:", error);
      throw error;
    }
  }

  async getDeepResearchByPatentIdea(patentId: string, ideaId: string): Promise<PatentDeepResearch | undefined> {
    try {
      const [research] = await db
        .select()
        .from(patentDeepResearch)
        .where(
          and(
            eq(patentDeepResearch.patentId, patentId),
            eq(patentDeepResearch.ideaId, ideaId)
          )
        )
        .orderBy(desc(patentDeepResearch.createdAt))
        .limit(1);
      return research;
    } catch (error) {
      console.error("Error fetching deep research:", error);
      throw error;
    }
  }

  async getDeepResearchById(id: string): Promise<PatentDeepResearch | undefined> {
    try {
      const [research] = await db
        .select()
        .from(patentDeepResearch)
        .where(eq(patentDeepResearch.id, id));
      return research;
    } catch (error) {
      console.error("Error fetching deep research by ID:", error);
      throw error;
    }
  }

  async updateDeepResearch(id: string, data: UpdatePatentDeepResearch): Promise<PatentDeepResearch | undefined> {
    try {
      const updateData: any = { ...data, updatedAt: new Date() };
      if (data.status === "completed") {
        updateData.completedAt = new Date();
      }
      const [research] = await db
        .update(patentDeepResearch)
        .set(updateData)
        .where(eq(patentDeepResearch.id, id))
        .returning();
      return research;
    } catch (error) {
      console.error("Error updating deep research:", error);
      throw error;
    }
  }

  async getDeepResearchByPatent(patentId: string): Promise<PatentDeepResearch[]> {
    try {
      return db
        .select()
        .from(patentDeepResearch)
        .where(eq(patentDeepResearch.patentId, patentId))
        .orderBy(desc(patentDeepResearch.createdAt));
    } catch (error) {
      console.error("Error fetching deep research for patent:", error);
      throw error;
    }
  }
}

export const storage = new DatabaseStorage();
