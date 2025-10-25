import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, timestamp, integer, index, boolean } from "drizzle-orm/pg-core";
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

export const inventorProfiles = pgTable("inventor_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  profileName: text("profile_name").notNull(), // e.g., "Personal", "Business LLC", etc.
  inventorName: text("inventor_name").notNull(),
  residence: text("residence").notNull(),
  correspondenceAddress: text("correspondence_address").notNull(),
  email: text("email"),
  phone: text("phone"),
  entityStatus: varchar("entity_status", { enum: ["individual", "small", "micro"] }).notNull().default("individual"),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const batchJobs = pgTable("batch_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  name: text("name"),
  status: varchar("status", { enum: ["pending", "processing", "completed", "failed"] }).notNull().default("pending"),
  totalJobs: integer("total_jobs").notNull(),
  completedJobs: integer("completed_jobs").notNull().default(0),
  queries: jsonb("queries").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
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
  batchJobId: varchar("batch_job_id").references(() => batchJobs.id),
  linkedinUrl: text("linkedin_url"),
  linkedinProfileData: jsonb("linkedin_profile_data"),
});

export const feedback = pgTable("feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patentId: varchar("patent_id").references(() => patents.id).notNull(),
  ideaId: varchar("idea_id").notNull(),
  submitterName: text("submitter_name"),
  submitterEmail: text("submitter_email"),
  viability: varchar("viability", { enum: ["viable", "not-viable", "needs-modification"] }).notNull(),
  feedbackText: text("feedback_text").notNull(),
  status: varchar("status", { enum: ["pending", "reviewed", "resolved"] }).notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  adminNotes: text("admin_notes"),
});

export const usersRelations = relations(users, ({ many }) => ({
  patents: many(patents),
  batchJobs: many(batchJobs),
  inventorProfiles: many(inventorProfiles),
}));

export const inventorProfilesRelations = relations(inventorProfiles, ({ one }) => ({
  user: one(users, {
    fields: [inventorProfiles.userId],
    references: [users.id],
  }),
}));

export const patentsRelations = relations(patents, ({ one, many }) => ({
  user: one(users, {
    fields: [patents.userId],
    references: [users.id],
  }),
  batchJob: one(batchJobs, {
    fields: [patents.batchJobId],
    references: [batchJobs.id],
  }),
  feedback: many(feedback),
}));

export const feedbackRelations = relations(feedback, ({ one }) => ({
  patent: one(patents, {
    fields: [feedback.patentId],
    references: [patents.id],
  }),
}));

export const batchJobsRelations = relations(batchJobs, ({ one, many }) => ({
  user: one(users, {
    fields: [batchJobs.userId],
    references: [users.id],
  }),
  patents: many(patents),
}));

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const insertInventorProfileSchema = createInsertSchema(inventorProfiles).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const updateInventorProfileSchema = insertInventorProfileSchema.partial();

export type InsertInventorProfile = z.infer<typeof insertInventorProfileSchema>;
export type UpdateInventorProfile = z.infer<typeof updateInventorProfileSchema>;
export type InventorProfile = typeof inventorProfiles.$inferSelect;

export const patentClaimSchema = z.object({
  method: z.string(),
  device: z.string(),
  system: z.string().optional(),
});

export const patentScoresSchema = z.object({
  novelty: z.number().min(0).max(10),
  defensibility: z.number().min(0).max(10),
  marketValue: z.string(), // Dollar amount only (e.g., "$5M", "$20M") - NOT a score
  speedToClaim: z.number().min(0).max(10).optional(),
});

export const priorArtResultSchema = z.object({
  searchedAt: z.string(),
  summary: z.string(),
  similarPatents: z.array(z.object({
    title: z.string(),
    number: z.string().optional(),
    similarity: z.string(),
    differentiators: z.array(z.string()),
  })),
  patentabilityAssessment: z.string(),
  recommendations: z.array(z.string()),
});

// USPTO document configuration schemas
export const usptoFigureSchema = z.object({
  number: z.number(),
  title: z.string(),
  description: z.string(),
});

export const usptoIndependentClaimSchema = z.object({
  number: z.number(),
  preamble: z.string(),
  elements: z.array(z.string()),
  wherein: z.string().optional(),
});

export const usptoDependentClaimSchema = z.object({
  number: z.number(),
  dependsOn: z.number(),
  limitation: z.string(),
});

export const usptoSpecificationSectionSchema = z.object({
  title: z.string(),
  paragraphs: z.array(z.string()),
});

export const usptoDocumentsSchema = z.object({
  classification: z.string().optional(), // e.g., "H04N 19/00"
  priority: z.object({
    applicationNumber: z.string(),
    filingDate: z.string(),
    title: z.string(),
  }).optional(),
  fieldOfInvention: z.string(),
  background: z.object({
    currentState: z.string().optional(),
    problems: z.array(z.string()).optional(),
    limitations: z.array(z.string()).optional(),
    need: z.string().optional(),
  }),
  summary: z.object({
    overview: z.string().optional(),
    keyFeatures: z.array(z.string()).optional(),
    advantages: z.string().optional(),
  }),
  detailedSections: z.array(usptoSpecificationSectionSchema),
  claims: z.object({
    independent: z.array(usptoIndependentClaimSchema),
    dependent: z.array(usptoDependentClaimSchema),
  }),
  figures: z.array(usptoFigureSchema),
  abstract: z.string(), // 150 words max
}).optional();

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
  priorArt: priorArtResultSchema.optional(),
  mvpCost: z.string(),
  mvpTimeframe: z.string(),
  provisionalPatentCost: z.string(),
  usptoDocuments: usptoDocumentsSchema, // USPTO document configuration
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
export type PriorArtResult = z.infer<typeof priorArtResultSchema>;
export type USPTOFigure = z.infer<typeof usptoFigureSchema>;
export type USPTOIndependentClaim = z.infer<typeof usptoIndependentClaimSchema>;
export type USPTODependentClaim = z.infer<typeof usptoDependentClaimSchema>;
export type USPTOSpecificationSection = z.infer<typeof usptoSpecificationSectionSchema>;
export type USPTODocuments = z.infer<typeof usptoDocumentsSchema>;
export type PatentIdea = z.infer<typeof patentIdeaSchema>;
export type PatentGenerationRequest = z.infer<typeof patentGenerationRequestSchema>;
export type SavedPatent = z.infer<typeof savedPatentSchema>;

export type InsertPatentGenerationRequest = z.infer<typeof patentGenerationRequestSchema>;

export const batchQuerySchema = patentGenerationRequestSchema;

export const insertBatchJobSchema = createInsertSchema(batchJobs).omit({
  id: true,
  userId: true,
  status: true,
  completedJobs: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  queries: z.array(batchQuerySchema),
});

export const batchJobSchema = z.object({
  id: z.string(),
  userId: z.string(),
  name: z.string().nullable().optional(),
  status: z.enum(["pending", "processing", "completed", "failed"]),
  totalJobs: z.number(),
  completedJobs: z.number(),
  queries: z.array(batchQuerySchema),
  createdAt: z.string(),
  updatedAt: z.string(),
  patentIds: z.array(z.string()).optional(),
});

export type InsertBatchJob = z.infer<typeof insertBatchJobSchema>;
export type BatchJob = z.infer<typeof batchJobSchema>;
export type BatchQuery = z.infer<typeof batchQuerySchema>;

// Feedback schemas
export const insertFeedbackSchema = createInsertSchema(feedback).omit({
  id: true,
  createdAt: true,
  reviewedAt: true,
  adminNotes: true,
});

export const updateFeedbackSchema = z.object({
  status: z.enum(["pending", "reviewed", "resolved"]).optional(),
  reviewedAt: z.string().optional(),
  adminNotes: z.string().optional(),
});

export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type UpdateFeedback = z.infer<typeof updateFeedbackSchema>;
export type Feedback = typeof feedback.$inferSelect;
