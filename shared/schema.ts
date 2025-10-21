import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, timestamp, integer, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const patents = pgTable("patents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  generatedAt: timestamp("generated_at").notNull().defaultNow(),
  industry: text("industry").notNull(),
  subdomain: text("subdomain").notNull(),
  problem: text("problem").notNull(),
  numIdeas: integer("num_ideas").notNull(),
  ideas: jsonb("ideas").notNull(),
  shareToken: varchar("share_token").unique(),
});

export const usersRelations = relations(users, ({ many }) => ({
  patents: many(patents),
}));

export const patentsRelations = relations(patents, ({ one }) => ({
  user: one(users, {
    fields: [patents.userId],
    references: [users.id],
  }),
}));

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const patentClaimSchema = z.object({
  method: z.string(),
  device: z.string(),
  system: z.string().optional(),
});

export const patentScoresSchema = z.object({
  novelty: z.number().min(0).max(10),
  defensibility: z.number().min(0).max(10),
  marketValue: z.string(),
});

export const patentIdeaSchema = z.object({
  id: z.string(),
  title: z.string(),
  problem: z.string(),
  solution: z.string(),
  marketOpportunity: z.string(),
  claims: patentClaimSchema,
  scores: patentScoresSchema,
  priorArtGaps: z.array(z.string()),
  risks: z.array(z.string()),
  nextSteps: z.array(z.string()),
  roi: z.string().optional(),
});

export const patentGenerationRequestSchema = z.object({
  industry: z.string().min(1, "Industry is required"),
  subdomain: z.string().min(1, "Subdomain is required"),
  problem: z.string().min(10, "Problem description must be at least 10 characters"),
  numIdeas: z.number().min(1).max(5).default(5),
});

export const savedPatentSchema = z.object({
  id: z.string(),
  generatedAt: z.string(),
  request: patentGenerationRequestSchema,
  ideas: z.array(patentIdeaSchema),
  shareToken: z.string().nullable().optional(),
});

export type PatentClaim = z.infer<typeof patentClaimSchema>;
export type PatentScores = z.infer<typeof patentScoresSchema>;
export type PatentIdea = z.infer<typeof patentIdeaSchema>;
export type PatentGenerationRequest = z.infer<typeof patentGenerationRequestSchema>;
export type SavedPatent = z.infer<typeof savedPatentSchema>;

export type InsertPatentGenerationRequest = z.infer<typeof patentGenerationRequestSchema>;
