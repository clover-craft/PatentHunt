import { type User, type InsertUser, type SavedPatent } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  savePatent(patent: SavedPatent): Promise<SavedPatent>;
  getPatents(): Promise<SavedPatent[]>;
  getPatentById(id: string): Promise<SavedPatent | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private patents: Map<string, SavedPatent>;

  constructor() {
    this.users = new Map();
    this.patents = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async savePatent(patent: SavedPatent): Promise<SavedPatent> {
    this.patents.set(patent.id, patent);
    return patent;
  }

  async getPatents(): Promise<SavedPatent[]> {
    return Array.from(this.patents.values()).sort((a, b) => 
      new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime()
    );
  }

  async getPatentById(id: string): Promise<SavedPatent | undefined> {
    return this.patents.get(id);
  }
}

export const storage = new MemStorage();
