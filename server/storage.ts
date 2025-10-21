import { 
  users, 
  patents, 
  inventorProfiles,
  type User, 
  type InsertUser, 
  type SavedPatent, 
  type PatentIdea,
  type InventorProfile,
  type InsertInventorProfile,
  type UpdateInventorProfile,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  savePatent(patent: SavedPatent, userId?: string): Promise<SavedPatent>;
  getPatents(userId?: string): Promise<SavedPatent[]>;
  getPatentById(id: string): Promise<SavedPatent | undefined>;
  generateShareToken(patentId: string): Promise<string>;
  getPatentByShareToken(shareToken: string): Promise<SavedPatent | undefined>;
  
  getInventorProfile(userId: string): Promise<InventorProfile | undefined>;
  createInventorProfile(profile: InsertInventorProfile, userId: string): Promise<InventorProfile>;
  updateInventorProfile(profile: UpdateInventorProfile, userId: string): Promise<InventorProfile | undefined>;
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

  async savePatent(patent: SavedPatent, userId?: string): Promise<SavedPatent> {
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

  async getInventorProfile(userId: string): Promise<InventorProfile | undefined> {
    const [profile] = await db
      .select()
      .from(inventorProfiles)
      .where(eq(inventorProfiles.userId, userId));
    
    return profile || undefined;
  }

  async createInventorProfile(profile: InsertInventorProfile, userId: string): Promise<InventorProfile> {
    const [created] = await db
      .insert(inventorProfiles)
      .values({
        ...profile,
        userId,
      })
      .returning();
    
    return created;
  }

  async updateInventorProfile(profile: UpdateInventorProfile, userId: string): Promise<InventorProfile | undefined> {
    const [updated] = await db
      .update(inventorProfiles)
      .set({
        ...profile,
        updatedAt: new Date(),
      })
      .where(eq(inventorProfiles.userId, userId))
      .returning();
    
    return updated || undefined;
  }
}

export const storage = new DatabaseStorage();
