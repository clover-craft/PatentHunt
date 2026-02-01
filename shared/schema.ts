import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, timestamp, integer, index, boolean, uniqueIndex, decimal } from "drizzle-orm/pg-core";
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
  
  // Role-based access control
  role: varchar("role", { enum: ["visitor", "inventor", "expert", "investor", "admin"] }).notNull().default("visitor"),
  isApproved: boolean("is_approved").notNull().default(false), // Experts require admin approval, defaults to false
  
  // Registration fields
  industry: text("industry"), // For inventors, experts, and investors
  linkedinBio: text("linkedin_bio"), // For inventors
  linkedinUrl: text("linkedin_url"), // For experts and investors (optional)
  referralSource: text("referral_source"), // How they heard about us
  referredBy: text("referred_by"), // Who referred them (team member name)
  patentCount: varchar("patent_count", { enum: ["0", "1-5", "6-10", "11+"] }), // For inventors - categorical ranges
  patentFamiliarity: varchar("patent_familiarity", { enum: ["beginner", "intermediate", "expert"] }), // For inventors
  investmentFocus: text("investment_focus"), // For investors - their investment thesis and areas of interest
  
  // Subscription and payment
  hasActiveSubscription: boolean("has_active_subscription").notNull().default(false),
  subscriptionType: varchar("subscription_type", { enum: ["none", "inventor", "expert", "enterprise"] }).default("none"),
  subscriptionStartDate: timestamp("subscription_start_date"),
  subscriptionEndDate: timestamp("subscription_end_date"),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("idx_users_role").on(table.role),
  index("idx_users_is_approved").on(table.isApproved),
]);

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
}, (table) => [
  index("idx_inventor_profiles_user_id").on(table.userId),
]);

export const batchJobs = pgTable("batch_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  name: text("name"),
  status: varchar("status", { enum: ["pending", "processing", "completed", "failed", "cancelled"] }).notNull().default("pending"),
  totalJobs: integer("total_jobs").notNull(),
  completedJobs: integer("completed_jobs").notNull().default(0),
  queries: jsonb("queries").notNull(),
  contextNotes: text("context_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("idx_batch_jobs_user_id").on(table.userId),
  index("idx_batch_jobs_created_at").on(table.createdAt),
  index("idx_batch_jobs_status").on(table.status),
]);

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
  linkedinUrl: text("linkedin_url"), // Legacy column - preserved to avoid data loss
  linkedinProfileData: jsonb("linkedin_profile_data"), // Legacy column - preserved to avoid data loss
  
  // Public pool flag for visitor-generated patents
  isPublicPool: boolean("is_public_pool").notNull().default(false),
  publicPoolReviewedBy: varchar("public_pool_reviewed_by").references(() => users.id), // Admin who reviewed it
  publicPoolReviewedAt: timestamp("public_pool_reviewed_at"),
  publicPoolStatus: varchar("public_pool_status", { enum: ["pending", "approved", "rejected"] }).default("pending"),
  
  // Visitor patent fields
  visitorContact: jsonb("visitor_contact"), // Stores {name: string, email: string} for visitor-generated patents
  generationSource: varchar("generation_source", { enum: ["visitor", "authenticated", "admin"] }).notNull().default("authenticated"),
  
  // Expert assignment fields
  assignedToExpert: varchar("assigned_to_expert").references(() => users.id), // Expert user ID
  assignedExpertName: text("assigned_expert_name"), // Expert name for display
  assignedAt: timestamp("assigned_at"), // When the patent was assigned
  estimatedCompletionDate: timestamp("estimated_completion_date"), // Expected review completion date (default 7 days from assignment)
  
  // Patent status workflow: cold (new idea) → warm (assigned/in review) → hot (validated) → won (filed)
  status: varchar("status", { enum: ["cold", "warm", "hot", "won", "rejected"] }).notNull().default("cold"),
  statusUpdatedAt: timestamp("status_updated_at"),
  statusUpdatedBy: varchar("status_updated_by").references(() => users.id), // Who updated the status (admin or expert)
  validatedAt: timestamp("validated_at"), // When expert marked as validated
  validationNotes: text("validation_notes"), // Expert's validation notes
  filedAt: timestamp("filed_at"), // When patent was filed with USPTO
  filingReference: text("filing_reference"), // USPTO filing reference number or confirmation
}, (table) => [
  index("idx_patents_user_id").on(table.userId),
  index("idx_patents_generated_at").on(table.generatedAt),
  index("idx_patents_industry").on(table.industry),
  index("idx_patents_batch_job_id").on(table.batchJobId),
  index("idx_patents_is_public_pool").on(table.isPublicPool),
  index("idx_patents_public_pool_status").on(table.publicPoolStatus),
  index("idx_patents_assigned_to_expert").on(table.assignedToExpert),
  index("idx_patents_status").on(table.status),
]);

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
}, (table) => [
  index("idx_feedback_patent_id").on(table.patentId),
  index("idx_feedback_status").on(table.status),
]);

// Patent chat history - stores AI research conversations for each patent idea
export const patentChatHistory = pgTable("patent_chat_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patentId: varchar("patent_id").references(() => patents.id).notNull(),
  ideaId: varchar("idea_id").notNull(),
  role: varchar("role", { enum: ["user", "assistant"] }).notNull(),
  content: text("content").notNull(),
  userId: varchar("user_id").references(() => users.id), // Who sent the message (null for anonymous)
  userName: text("user_name"), // Display name for the message sender
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("idx_patent_chat_history_patent_id").on(table.patentId),
  index("idx_patent_chat_history_idea_id").on(table.ideaId),
  index("idx_patent_chat_history_created_at").on(table.createdAt),
]);

export const industries = pgTable("industries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  basePayMin: integer("base_pay_min").notNull(),
  basePayMax: integer("base_pay_max").notNull(),
  keywords: jsonb("keywords").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("idx_industries_slug").on(table.slug),
]);

export const jobPostings = pgTable("job_postings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobNumber: text("job_number").notNull().unique(),
  patentId: varchar("patent_id").references(() => patents.id), // Nullable - industry jobs aren't tied to specific patents
  industryId: varchar("industry_id").references(() => industries.id).notNull(),
  status: varchar("status", { enum: ["draft", "open", "closed", "filled"] }).notNull().default("open"),
  title: text("title").notNull(),
  htmlContent: text("html_content").notNull(),
  payMin: integer("pay_min").notNull(),
  payMax: integer("pay_max").notNull(),
  estimatedHours: integer("estimated_hours"),
  yearsExperience: integer("years_experience").notNull(),
  complexityScore: integer("complexity_score").notNull(),
  complexityMultiplier: integer("complexity_multiplier").notNull(),
  confidenceScore: integer("confidence_score").notNull(),
  applicantCount: integer("applicant_count").notNull().default(0),
  baseApplicantCount: integer("base_applicant_count").notNull().default(0), // Fake applicant count for engagement metrics (0-10)
  viewCount: integer("view_count").notNull().default(0),
  patentCount: integer("patent_count").notNull().default(1), // Track how many patents this industry job represents
  postedAt: timestamp("posted_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),
  closedAt: timestamp("closed_at"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(), // Track when job was last updated
}, (table) => [
  index("idx_job_postings_industry_id").on(table.industryId),
  index("idx_job_postings_status").on(table.status),
  index("idx_job_postings_posted_at").on(table.postedAt),
  index("idx_job_postings_view_count").on(table.viewCount),
  index("idx_job_postings_applicant_count").on(table.applicantCount),
  index("idx_job_postings_patent_id").on(table.patentId),
]);

export const expertApplications = pgTable("expert_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobPostingId: varchar("job_posting_id").references(() => jobPostings.id).notNull(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  linkedinUrl: text("linkedin_url"),
  location: text("location"),
  highestDegree: text("highest_degree").notNull(),
  yearsExperience: integer("years_experience").notNull(),
  currentPosition: text("current_position"),
  specializations: text("specializations").notNull(),
  patentExperience: text("patent_experience").notNull(),
  whyInterested: text("why_interested").notNull(),
  resumeUrl: text("resume_url"),
  status: varchar("status", { enum: ["submitted", "reviewing", "interview", "accepted", "rejected"] }).notNull().default("submitted"),
  reviewedAt: timestamp("reviewed_at"),
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("idx_expert_applications_job_posting_email").on(table.jobPostingId, table.email),
  index("idx_expert_applications_job_posting_id").on(table.jobPostingId),
  index("idx_expert_applications_status").on(table.status),
  index("idx_expert_applications_created_at").on(table.createdAt),
]);

export const pdfShareHistory = pgTable("pdf_share_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  industry: text("industry").notNull(), // Which industry PDF was shared
  sharedWith: text("shared_with").notNull(), // Email or name of recipient
  shareMethod: varchar("share_method", { enum: ["email", "link", "download"] }).notNull().default("download"),
  shareToken: varchar("share_token"), // Token used for sharing (if applicable)
  sharedAt: timestamp("shared_at").notNull().defaultNow(),
}, (table) => [
  index("idx_pdf_share_history_user_id").on(table.userId),
  index("idx_pdf_share_history_industry").on(table.industry),
  index("idx_pdf_share_history_shared_at").on(table.sharedAt),
]);

export const expertProfiles = pgTable("expert_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).unique(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  industries: integer("industries").array(),
  verified: boolean("verified").notNull().default(false),
  rating: decimal("rating", { precision: 3, scale: 2 }),
  completedProjects: integer("completed_projects").notNull().default(0),
  notificationPreferences: jsonb("notification_preferences"),
  
  // Resume tab fields
  phone: text("phone"),
  city: text("city"),
  country: text("country"),
  linkedinUrl: text("linkedin_url"),
  resumeUrl: text("resume_url"),
  summary: text("summary"),
  
  // Availability tab fields
  availabilityToStart: varchar("availability_to_start", { enum: ["immediately", "1-week", "2-weeks", "1-month"] }),
  preferredTimeCommitment: integer("preferred_time_commitment"), // hours per week
  timezone: text("timezone"),
  workingHours: jsonb("working_hours"), // { monday: { enabled: true, start: "09:00", end: "17:00" }, ... }
  dateSpecificHours: jsonb("date_specific_hours"), // array of { date: "2024-01-01", start: "09:00", end: "17:00" }
  
  // Work preferences tab fields
  domainInterests: text("domain_interests").array(), // ["Software Engineering", "Legal", ...]
  otherInterests: text("other_interests"),
  minCompensationFullTime: integer("min_compensation_full_time"), // $/year
  minCompensationPartTime: integer("min_compensation_part_time"), // $/hour
  
  // Communications tab fields
  emailNotifications: boolean("email_notifications").notNull().default(true),
  smsNotifications: boolean("sms_notifications").notNull().default(false),
  fullTimeOpportunities: boolean("full_time_opportunities").notNull().default(true),
  partTimeOpportunities: boolean("part_time_opportunities").notNull().default(true),
  referralOpportunities: boolean("referral_opportunities").notNull().default(true),
  jobOpportunities: boolean("job_opportunities").notNull().default(true),
  workUpdates: boolean("work_updates").notNull().default(true),
  unsubscribeAll: boolean("unsubscribe_all").notNull().default(false),
  
  // Account tab fields
  profilePictureUrl: text("profile_picture_url"),
  generateProfilePicture: boolean("generate_profile_picture").notNull().default(false),
  payoutPreferencesSetup: boolean("payout_preferences_setup").notNull().default(false),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("idx_expert_profiles_user_id").on(table.userId),
  index("idx_expert_profiles_email").on(table.email),
  index("idx_expert_profiles_verified").on(table.verified),
]);

export const referrals = pgTable("referrals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  referrerExpertId: varchar("referrer_expert_id").references(() => expertProfiles.id).notNull(),
  referralCode: varchar("referral_code", { length: 50 }).notNull().unique(),
  refereeApplicationId: varchar("referee_application_id").references(() => expertApplications.id),
  status: varchar("status", { enum: ["pending", "qualified", "paid"] }).notNull().default("pending"),
  bonusAmount: decimal("bonus_amount", { precision: 10, scale: 2 }).notNull().default("750.00"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("idx_referrals_referral_code").on(table.referralCode),
  index("idx_referrals_status").on(table.status),
  index("idx_referrals_referrer_expert_id").on(table.referrerExpertId),
]);

// NDA Agreements - tracks signed NDAs for expert access to patents
export const ndaAgreements = pgTable("nda_agreements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  expertUserId: varchar("expert_user_id").references(() => users.id).notNull(),
  documentUrl: text("document_url").notNull(), // S3 or local path to signed NDA PDF
  signedAt: timestamp("signed_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at"), // Optional expiration date
  status: varchar("status", { enum: ["active", "expired", "revoked"] }).notNull().default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("idx_nda_agreements_expert_user_id").on(table.expertUserId),
  index("idx_nda_agreements_status").on(table.status),
]);

// Patent Assignments - Mike assigns specific patents to experts after NDA is signed
export const patentAssignments = pgTable("patent_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patentId: varchar("patent_id").references(() => patents.id).notNull(),
  expertUserId: varchar("expert_user_id").references(() => users.id).notNull(),
  assignedBy: varchar("assigned_by").references(() => users.id).notNull(), // Admin who assigned it
  ndaAgreementId: varchar("nda_agreement_id").references(() => ndaAgreements.id), // Link to NDA
  status: varchar("status", { enum: ["active", "completed", "revoked"] }).notNull().default("active"),
  assignedAt: timestamp("assigned_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
  adminNotes: text("admin_notes"),
}, (table) => [
  index("idx_patent_assignments_patent_id").on(table.patentId),
  index("idx_patent_assignments_expert_user_id").on(table.expertUserId),
  index("idx_patent_assignments_status").on(table.status),
  uniqueIndex("idx_patent_assignments_unique").on(table.patentId, table.expertUserId), // One assignment per expert per patent
]);

// Subscription Agreements - tracks signed subscription contracts
export const subscriptionAgreements = pgTable("subscription_agreements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  agreementType: varchar("agreement_type", { enum: ["inventor", "expert", "enterprise", "custom"] }).notNull(),
  documentUrl: text("document_url"), // Optional PDF of signed agreement
  signedAt: timestamp("signed_at").notNull().defaultNow(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"), // Null for lifetime/perpetual
  status: varchar("status", { enum: ["active", "expired", "cancelled"] }).notNull().default("active"),
  monthlyFee: decimal("monthly_fee", { precision: 10, scale: 2 }),
  annualFee: decimal("annual_fee", { precision: 10, scale: 2 }),
  usptoDocLimit: integer("uspto_doc_limit"), // Null for unlimited
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("idx_subscription_agreements_user_id").on(table.userId),
  index("idx_subscription_agreements_status").on(table.status),
]);

// Prior Art Searches - stores results from multi-source prior art searches
export const priorArtSearches = pgTable("prior_art_searches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patentId: varchar("patent_id").references(() => patents.id).notNull(),
  ideaIndex: integer("idea_index").notNull(), // Which idea in the patent
  userId: varchar("user_id").references(() => users.id),
  searchDepth: varchar("search_depth", { enum: ["quick", "standard", "comprehensive"] }).notNull(),
  searchParams: jsonb("search_params").notNull(), // PriorArtSearchParams
  results: jsonb("results").notNull(), // PriorArtSearchResponse
  searchDurationMs: integer("search_duration_ms"),
  sourcesSearched: jsonb("sources_searched").$type<string[]>(),
  totalResultsFound: integer("total_results_found"),
  noveltyScore: integer("novelty_score"), // Overall novelty assessment
  recommendation: varchar("recommendation", { enum: ["proceed", "modify_claims", "narrow_scope", "abandon"] }),
  searchedAt: timestamp("searched_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at"), // For caching - null means never expires
}, (table) => [
  index("idx_prior_art_searches_patent_id").on(table.patentId),
  index("idx_prior_art_searches_user_id").on(table.userId),
  index("idx_prior_art_searches_searched_at").on(table.searchedAt),
]);

// IDS Documents - stores generated Information Disclosure Statements
export const idsDocuments = pgTable("ids_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patentId: varchar("patent_id").references(() => patents.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  searchId: varchar("search_id").references(() => priorArtSearches.id),
  firstNamedInventor: text("first_named_inventor").notNull(),
  applicationNumber: text("application_number"),
  filingDate: timestamp("filing_date"),
  idsData: jsonb("ids_data").notNull(), // IDSDocument from ids-generator.ts
  totalCitations: integer("total_citations").notNull(),
  generatedAt: timestamp("generated_at").notNull().defaultNow(),
  downloadedAt: timestamp("downloaded_at"),
}, (table) => [
  index("idx_ids_documents_patent_id").on(table.patentId),
  index("idx_ids_documents_user_id").on(table.userId),
]);

// USPTO Applications - tracks patent application status from USPTO
export const usptoApplications = pgTable("uspto_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  applicationNumber: text("application_number").notNull(),
  patentNumber: text("patent_number"),
  status: varchar("status", { length: 50 }).notNull(),
  statusDescription: text("status_description").notNull(),
  filingDate: timestamp("filing_date").notNull(),
  statusDate: timestamp("status_date").notNull(),
  examinerName: text("examiner_name"),
  artUnit: varchar("art_unit", { length: 10 }),
  title: text("title"),
  inventors: jsonb("inventors").$type<string[]>(),
  pendingActions: jsonb("pending_actions").$type<{
    type: string;
    dueDate: string;
    daysRemaining: number;
    description: string;
    priority: "urgent" | "high" | "medium" | "low";
  }[]>(),
  prosecutionHistory: jsonb("prosecution_history").$type<{
    date: string;
    code: string;
    action: string;
    description: string;
    documentUrl?: string;
  }[]>(),
  maintenanceFees: jsonb("maintenance_fees").$type<{
    window: string;
    dueDate: string;
    gracePeriodEnd?: string;
    amount: number;
    surchargeAmount?: number;
    status: "upcoming" | "due" | "paid" | "overdue" | "grace";
  }[]>(),
  lastSyncedAt: timestamp("last_synced_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("idx_uspto_applications_user_id").on(table.userId),
  index("idx_uspto_applications_application_number").on(table.applicationNumber),
  index("idx_uspto_applications_status").on(table.status),
  uniqueIndex("idx_uspto_applications_unique").on(table.userId, table.applicationNumber),
]);

// Competitor Alerts - tracks user-defined competitor monitoring alerts
export const competitorAlerts = pgTable("competitor_alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  alertType: varchar("alert_type", { enum: ["assignee", "inventor", "technology", "citation"] }).notNull(),
  target: text("target").notNull(), // Company name, inventor name, technology keyword, or patent number
  frequency: varchar("frequency", { enum: ["daily", "weekly", "monthly"] }).notNull().default("weekly"),
  keywords: jsonb("keywords").$type<string[]>(),
  ipcCodes: jsonb("ipc_codes").$type<string[]>(),
  lastChecked: timestamp("last_checked"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("idx_competitor_alerts_user_id").on(table.userId),
  index("idx_competitor_alerts_alert_type").on(table.alertType),
  index("idx_competitor_alerts_is_active").on(table.isActive),
]);

// Competitor Filings - tracks discovered competitor patent filings
export const competitorFilings = pgTable("competitor_filings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  alertId: varchar("alert_id").references(() => competitorAlerts.id).notNull(),
  patentNumber: text("patent_number"),
  applicationNumber: text("application_number").notNull(),
  title: text("title").notNull(),
  abstract: text("abstract"),
  filingDate: timestamp("filing_date").notNull(),
  publicationDate: timestamp("publication_date"),
  assignee: text("assignee").notNull(),
  inventors: jsonb("inventors").$type<string[]>(),
  ipcCodes: jsonb("ipc_codes").$type<string[]>(),
  relevanceScore: integer("relevance_score").notNull(), // 0-100
  matchedKeywords: jsonb("matched_keywords").$type<string[]>(),
  matchedIpcCodes: jsonb("matched_ipc_codes").$type<string[]>(),
  status: varchar("status", { enum: ["new", "viewed", "dismissed", "flagged"] }).notNull().default("new"),
  discoveredAt: timestamp("discovered_at").notNull().defaultNow(),
  viewedAt: timestamp("viewed_at"),
}, (table) => [
  index("idx_competitor_filings_alert_id").on(table.alertId),
  index("idx_competitor_filings_status").on(table.status),
  index("idx_competitor_filings_relevance_score").on(table.relevanceScore),
  index("idx_competitor_filings_discovered_at").on(table.discoveredAt),
]);

// Expert Review Sessions - password-protected shareable URLs for expert review
export const expertReviewSessions = pgTable("expert_review_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  accessToken: varchar("access_token", { length: 64 }).notNull().unique(), // URL token
  passwordHash: text("password_hash").notNull(), // Hashed password for access
  name: text("name").notNull(), // Session name (e.g., "Healthcare Portfolio Review")
  createdBy: varchar("created_by").references(() => users.id).notNull(), // Admin who created it
  assignedExpert: text("assigned_expert"), // Expert name/email (for tracking)
  patentIds: jsonb("patent_ids").notNull().$type<string[]>(), // Array of patent IDs to share
  expiresAt: timestamp("expires_at"), // Optional expiration
  isActive: boolean("is_active").notNull().default(true),
  lastAccessedAt: timestamp("last_accessed_at"),
  accessCount: integer("access_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("idx_expert_review_sessions_access_token").on(table.accessToken),
  index("idx_expert_review_sessions_created_by").on(table.createdBy),
  index("idx_expert_review_sessions_is_active").on(table.isActive),
]);

// Expert Review Comments - comments/notes from experts on patent ideas
export const expertReviewComments = pgTable("expert_review_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => expertReviewSessions.id).notNull(),
  patentId: varchar("patent_id").references(() => patents.id).notNull(),
  ideaId: varchar("idea_id").notNull(), // Which idea within the patent
  authorName: text("author_name").notNull(), // Expert name
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("idx_expert_review_comments_session_id").on(table.sessionId),
  index("idx_expert_review_comments_patent_id").on(table.patentId),
  index("idx_expert_review_comments_created_at").on(table.createdAt),
]);

// Expert Review Requests - requests from experts for additional info (prior art, full review)
export const expertReviewRequests = pgTable("expert_review_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => expertReviewSessions.id).notNull(),
  patentId: varchar("patent_id").references(() => patents.id).notNull(),
  ideaId: varchar("idea_id"), // Optional - specific idea or whole patent
  requestType: varchar("request_type", { 
    enum: ["prior_art_search", "full_review", "additional_info", "question"] 
  }).notNull(),
  requestorName: text("requestor_name").notNull(), // Expert name
  requestDetails: text("request_details").notNull(), // What they're asking for
  status: varchar("status", { 
    enum: ["pending", "processing", "approved", "rejected", "completed"] 
  }).notNull().default("pending"),
  aiResponse: text("ai_response"), // AI agent's generated response
  adminReviewedAt: timestamp("admin_reviewed_at"),
  adminReviewedBy: varchar("admin_reviewed_by").references(() => users.id),
  adminNotes: text("admin_notes"), // Admin's decision notes
  sharedWithExpert: boolean("shared_with_expert").notNull().default(false), // Has admin approved sharing?
  sharedAt: timestamp("shared_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("idx_expert_review_requests_session_id").on(table.sessionId),
  index("idx_expert_review_requests_patent_id").on(table.patentId),
  index("idx_expert_review_requests_status").on(table.status),
  index("idx_expert_review_requests_created_at").on(table.createdAt),
]);

// Admin Notifications - notifications for human-in-loop approval
export const adminNotifications = pgTable("admin_notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: varchar("type", { 
    enum: ["expert_request", "expert_comment", "status_update", "session_access"] 
  }).notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  relatedSessionId: varchar("related_session_id").references(() => expertReviewSessions.id),
  relatedRequestId: varchar("related_request_id").references(() => expertReviewRequests.id),
  relatedPatentId: varchar("related_patent_id").references(() => patents.id),
  isRead: boolean("is_read").notNull().default(false),
  isActioned: boolean("is_actioned").notNull().default(false),
  actionedAt: timestamp("actioned_at"),
  actionedBy: varchar("actioned_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("idx_admin_notifications_type").on(table.type),
  index("idx_admin_notifications_is_read").on(table.isRead),
  index("idx_admin_notifications_is_actioned").on(table.isActioned),
  index("idx_admin_notifications_created_at").on(table.createdAt),
]);

// Expert Status Updates - track status changes made by experts in review sessions
export const expertStatusUpdates = pgTable("expert_status_updates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => expertReviewSessions.id).notNull(),
  patentId: varchar("patent_id").references(() => patents.id).notNull(),
  previousStatus: varchar("previous_status", { enum: ["cold", "warm", "hot", "won", "rejected"] }).notNull(),
  newStatus: varchar("new_status", { enum: ["cold", "warm", "hot", "won", "rejected"] }).notNull(),
  updatedBy: text("updated_by").notNull(), // Expert name
  reason: text("reason"), // Why they changed the status
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("idx_expert_status_updates_session_id").on(table.sessionId),
  index("idx_expert_status_updates_patent_id").on(table.patentId),
  index("idx_expert_status_updates_created_at").on(table.createdAt),
]);

// Patent Deep Research - stores Gemini-generated deep research for patent ideas
export const patentDeepResearch = pgTable("patent_deep_research", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patentId: varchar("patent_id").references(() => patents.id).notNull(),
  ideaId: varchar("idea_id").notNull(),
  userId: varchar("user_id").references(() => users.id),
  status: varchar("status", { enum: ["pending", "processing", "completed", "failed"] }).notNull().default("pending"),
  
  // Research content sections
  executiveSummary: text("executive_summary"),
  marketAnalysis: text("market_analysis"),
  competitiveLandscape: text("competitive_landscape"),
  technicalFeasibility: text("technical_feasibility"),
  ipStrategy: text("ip_strategy"),
  implementationRoadmap: text("implementation_roadmap"),
  riskAssessment: text("risk_assessment"),
  recommendations: text("recommendations"),
  
  // AI-generated next steps/todos
  nextSteps: jsonb("next_steps").$type<{
    id: string;
    title: string;
    description: string;
    priority: "high" | "medium" | "low";
    category: "research" | "legal" | "technical" | "business";
    completed: boolean;
  }[]>(),
  
  // Metadata
  modelUsed: text("model_used"), // e.g., "gemini-2.5-flash"
  tokensUsed: integer("tokens_used"),
  processingTimeMs: integer("processing_time_ms"),
  errorMessage: text("error_message"),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
}, (table) => [
  index("idx_patent_deep_research_patent_id").on(table.patentId),
  index("idx_patent_deep_research_idea_id").on(table.ideaId),
  index("idx_patent_deep_research_user_id").on(table.userId),
  index("idx_patent_deep_research_status").on(table.status),
  index("idx_patent_deep_research_created_at").on(table.createdAt),
]);

export const usersRelations = relations(users, ({ many }) => ({
  patents: many(patents),
  batchJobs: many(batchJobs),
  inventorProfiles: many(inventorProfiles),
  ndaAgreements: many(ndaAgreements),
  patentAssignments: many(patentAssignments),
  subscriptionAgreements: many(subscriptionAgreements),
  usptoApplications: many(usptoApplications),
  competitorAlerts: many(competitorAlerts),
  expertReviewSessions: many(expertReviewSessions),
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
  jobPostings: many(jobPostings),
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

export const industriesRelations = relations(industries, ({ many }) => ({
  jobPostings: many(jobPostings),
}));

export const jobPostingsRelations = relations(jobPostings, ({ one, many }) => ({
  patent: one(patents, {
    fields: [jobPostings.patentId],
    references: [patents.id],
  }),
  industry: one(industries, {
    fields: [jobPostings.industryId],
    references: [industries.id],
  }),
  applications: many(expertApplications),
}));

export const expertApplicationsRelations = relations(expertApplications, ({ one }) => ({
  jobPosting: one(jobPostings, {
    fields: [expertApplications.jobPostingId],
    references: [jobPostings.id],
  }),
}));

export const expertProfilesRelations = relations(expertProfiles, ({ many }) => ({
  referrals: many(referrals),
}));

export const referralsRelations = relations(referrals, ({ one }) => ({
  referrerExpert: one(expertProfiles, {
    fields: [referrals.referrerExpertId],
    references: [expertProfiles.id],
  }),
  refereeApplication: one(expertApplications, {
    fields: [referrals.refereeApplicationId],
    references: [expertApplications.id],
  }),
}));

export const ndaAgreementsRelations = relations(ndaAgreements, ({ one, many }) => ({
  expert: one(users, {
    fields: [ndaAgreements.expertUserId],
    references: [users.id],
  }),
  patentAssignments: many(patentAssignments),
}));

export const patentAssignmentsRelations = relations(patentAssignments, ({ one }) => ({
  patent: one(patents, {
    fields: [patentAssignments.patentId],
    references: [patents.id],
  }),
  expert: one(users, {
    fields: [patentAssignments.expertUserId],
    references: [users.id],
  }),
  assignedByUser: one(users, {
    fields: [patentAssignments.assignedBy],
    references: [users.id],
  }),
  ndaAgreement: one(ndaAgreements, {
    fields: [patentAssignments.ndaAgreementId],
    references: [ndaAgreements.id],
  }),
}));

export const subscriptionAgreementsRelations = relations(subscriptionAgreements, ({ one }) => ({
  user: one(users, {
    fields: [subscriptionAgreements.userId],
    references: [users.id],
  }),
}));

export const usptoApplicationsRelations = relations(usptoApplications, ({ one }) => ({
  user: one(users, {
    fields: [usptoApplications.userId],
    references: [users.id],
  }),
}));

export const competitorAlertsRelations = relations(competitorAlerts, ({ one, many }) => ({
  user: one(users, {
    fields: [competitorAlerts.userId],
    references: [users.id],
  }),
  filings: many(competitorFilings),
}));

export const competitorFilingsRelations = relations(competitorFilings, ({ one }) => ({
  alert: one(competitorAlerts, {
    fields: [competitorFilings.alertId],
    references: [competitorAlerts.id],
  }),
}));

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  subscriptionStartDate: true,
  subscriptionEndDate: true,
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
  detectability: z.number().min(1).max(10).optional(), // 1-10: How easily can infringement be detected
  monetizationPotential: z.string().optional(), // Estimated licensing/sale value
});

// CPPS (Comprehensive Patent Potential Score) Schema
export const cppsScoreSchema = z.object({
  cppsScore: z.number().min(0).max(100),           // Composite score
  noveltyScore: z.number().min(0).max(100),        // Novelty sub-score
  legalScore: z.number().min(0).max(100),          // Legal/grant probability
  marketScore: z.number().min(0).max(100),         // Market opportunity
  financialScore: z.number().min(0).max(100),      // Financial efficiency
  regulatoryLoad: z.number().min(0).max(1),        // Regulatory friction
  trlMultiplier: z.number().min(0.2).max(1),       // TRL multiplier applied
  recommendation: z.enum(['FILE_IMMEDIATELY', 'RECOMMENDED', 'REVISE_FIRST', 'NOT_RECOMMENDED', 'ABANDON']),
  recommendationColor: z.enum(['green', 'blue', 'yellow', 'orange', 'red']),
  industryWeights: z.object({
    novelty: z.number(),
    legal: z.number(),
    market: z.number(),
    financial: z.number(),
    regulatoryLoadBase: z.number(),
  }),
  scoringVersion: z.string(),
  scoredAt: z.string(),
});

// CPPS Input data (what AI returns for scoring)
export const cppsInputDataSchema = z.object({
  trlLevel: z.number().min(1).max(9),
  regulatoryPathway: z.enum(['none', 'fcc', 'epa', 'fda-510k', 'fda-denovo', 'fda-pma', 'itar']),
  competitiveDensity: z.enum(['crowded', 'moderate', 'whitespace']),
  priorArtSimilarity: z.number().min(0).max(100),
  tamTier: z.enum(['under100m', '100m-1b', '1b-10b', 'over10b']),
  trackOneFiling: z.boolean().optional(),
  entityStatus: z.enum(['micro', 'small', 'large']).optional(),
  detectability: z.number().min(1).max(10).optional(), // 1-10: Infringement detectability
  detectabilityRationale: z.string().optional(), // Why this detectability score
  monetizationPath: z.enum(['license', 'assign', 'enforce', 'defensive']).optional(), // Primary monetization strategy
  potentialLicensees: z.array(z.string()).optional(), // Target companies for licensing
});

// ROI Score Schema (8-criteria monetization-focused scoring)
export const roiScoreSchema = z.object({
  roiScore: z.number().min(0).max(100),
  scores: z.object({
    novelty: z.number(),
    defensibility: z.number(),
    detectability: z.number(),
    speedToMarket: z.number(),
    developmentCost: z.number(),
    filingCost: z.number(),
    marketSize: z.number(),
    monetizationPotential: z.number(),
  }),
  contributions: z.object({
    novelty: z.number(),
    defensibility: z.number(),
    detectability: z.number(),
    speedToMarket: z.number(),
    developmentCost: z.number(),
    filingCost: z.number(),
    marketSize: z.number(),
    monetizationPotential: z.number(),
  }),
  tier: z.enum(['elite', 'excellent', 'very_good', 'good', 'moderate', 'poor']),
  recommendation: z.enum(['FILE_IMMEDIATELY', 'HIGH_PRIORITY', 'RECOMMENDED', 'REVIEW_FIRST', 'NEEDS_WORK', 'SKIP']),
  recommendationColor: z.enum(['green', 'yellow-green', 'yellow', 'orange', 'red']),
  isFileWorthy: z.boolean(),
  isGoldenPatent: z.boolean().optional(),
  goldenPatentMet: z.array(z.string()).optional(),
  goldenPatentNotMet: z.array(z.string()).optional(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  scoringVersion: z.string(),
  scoredAt: z.string(),
});

// Legacy prior art result schema (for backwards compatibility)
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
  patentabilityScore: z.number().min(1).max(100), // 1 = do not file, 100 = perfect opportunity
  recommendations: z.array(z.string()),
});

// Enhanced prior art schemas for multi-source search
export const enhancedPriorArtResultSchema = z.object({
  id: z.string(),
  patentNumber: z.string().optional(),
  title: z.string(),
  abstract: z.string(),
  publicationDate: z.string(),
  inventors: z.array(z.string()).optional(),
  assignee: z.string().optional(),
  source: z.enum(['google_patents', 'uspto', 'semantic', 'ai_generated']),
  relevanceScore: z.number().min(0).max(100),
  similarityType: z.enum(['identical', 'highly_similar', 'related', 'tangential']),
  matchedClaims: z.array(z.string()),
  citationType: z.enum(['backward', 'forward', 'examiner_cited']).optional(),
  ipcClasses: z.array(z.string()),
  cpcClasses: z.array(z.string()),
  url: z.string(),
  thumbnailUrl: z.string().optional(),
});

export const landscapeAnalysisSchema = z.object({
  totalPatentsInSpace: z.number(),
  topAssignees: z.array(z.object({ name: z.string(), count: z.number() })),
  yearDistribution: z.array(z.object({ year: z.number(), count: z.number() })),
  geographicCoverage: z.array(z.object({ country: z.string(), count: z.number() })),
  technologyClusters: z.array(z.object({ cluster: z.string(), patents: z.number() })),
});

export const noveltyAssessmentSchema = z.object({
  overallNoveltyScore: z.number().min(0).max(100),
  noveltyGaps: z.array(z.string()),
  riskFactors: z.array(z.string()),
  recommendation: z.enum(['proceed', 'modify_claims', 'narrow_scope', 'abandon']),
});

export const priorArtSearchResponseSchema = z.object({
  query: z.object({
    title: z.string(),
    abstract: z.string(),
    claims: z.array(z.string()),
    ipcSuggestions: z.array(z.string()),
  }),
  results: z.array(enhancedPriorArtResultSchema),
  landscapeAnalysis: landscapeAnalysisSchema,
  noveltyAssessment: noveltyAssessmentSchema,
  searchMetadata: z.object({
    sourcesSearched: z.array(z.string()),
    totalResultsFound: z.number(),
    searchDurationMs: z.number(),
    lastUpdated: z.string(),
  }),
});

export const priorArtSearchParamsSchema = z.object({
  searchDepth: z.enum(['quick', 'standard', 'comprehensive']),
  includeExpired: z.boolean(),
  dateRange: z.object({
    from: z.string(),
    to: z.string(),
  }),
  geographies: z.array(z.string()),
  excludeAssignees: z.array(z.string()),
  focusOnClaims: z.array(z.number()),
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
  priorArt: priorArtResultSchema.optional(),
  mvpCost: z.string(),
  mvpTimeframe: z.string(),
  provisionalPatentCost: z.string(),
  // CPPS Scoring (new fields)
  cppsInputData: cppsInputDataSchema.optional(),
  cppsScores: cppsScoreSchema.optional(),
  // ROI Scoring (8-criteria monetization-focused)
  roiScores: roiScoreSchema.optional(),
  // User notes for patent idea
  notes: z.string().optional(),
  // Full patent draft (expanded from idea)
  draft: z.string().optional(),
  draftGeneratedAt: z.string().optional(),
  // Perplexity AI solution elaboration
  solutionElaboration: z.object({
    elaboration: z.string(),
    clinicalContext: z.string(),
    methodology: z.string(),
    phase1Timeline: z.string(),
    citations: z.array(z.string()),
  }).optional(),
});

export const patentGenerationRequestSchema = z.object({
  industry: z.string().min(1, "Industry is required"),
  subdomain: z.string().min(1, "Subdomain is required"),
  problem: z.string().min(10, "Problem description must be at least 10 characters"),
  patentableSolution: z.string().optional(),
  numIdeas: z.number().min(1).max(10).default(5),
  // CPPS options (optional, for enhanced scoring)
  trackOneFiling: z.boolean().optional(),
  entityStatus: z.enum(['micro', 'small', 'large']).optional(),
  estimatedTrl: z.number().min(1).max(9).optional(),
});

export const savedPatentSchema = z.object({
  id: z.string(),
  userId: z.string().nullable(),
  generatedAt: z.string(),
  request: patentGenerationRequestSchema,
  ideas: z.array(patentIdeaSchema),
  shareToken: z.string().nullable().optional(),
  assignedToExpert: z.string().nullable().optional(),
  assignedExpertName: z.string().nullable().optional(),
  assignedAt: z.string().nullable().optional(),
  estimatedCompletionDate: z.string().nullable().optional(),
  // Status workflow: cold (new) → warm (assigned/in review) → hot (validated) → won (filed)
  status: z.enum(["cold", "warm", "hot", "won", "rejected"]).optional(),
  statusUpdatedAt: z.string().nullable().optional(),
  validatedAt: z.string().nullable().optional(),
  validationNotes: z.string().nullable().optional(),
});

export type PatentClaim = z.infer<typeof patentClaimSchema>;
export type PatentScores = z.infer<typeof patentScoresSchema>;
export type PriorArtResult = z.infer<typeof priorArtResultSchema>;
export type PatentIdea = z.infer<typeof patentIdeaSchema>;
export type PatentGenerationRequest = z.infer<typeof patentGenerationRequestSchema>;
export type SavedPatent = z.infer<typeof savedPatentSchema>;
export type CPPSScore = z.infer<typeof cppsScoreSchema>;
export type CPPSInputData = z.infer<typeof cppsInputDataSchema>;
export type ROIScore = z.infer<typeof roiScoreSchema>;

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
  status: z.enum(["pending", "processing", "completed", "failed", "cancelled"]),
  totalJobs: z.number(),
  completedJobs: z.number(),
  queries: z.array(batchQuerySchema),
  contextNotes: z.string().nullable().optional(),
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

// Patent chat history schemas
export const insertPatentChatMessageSchema = createInsertSchema(patentChatHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertPatentChatMessage = z.infer<typeof insertPatentChatMessageSchema>;
export type PatentChatMessage = typeof patentChatHistory.$inferSelect;

// Industries schemas
export const insertIndustrySchema = createInsertSchema(industries).omit({
  id: true,
  createdAt: true,
});

export type InsertIndustry = z.infer<typeof insertIndustrySchema>;
export type Industry = typeof industries.$inferSelect;

// Job postings schemas
export const insertJobPostingSchema = createInsertSchema(jobPostings).omit({
  id: true,
  postedAt: true,
  closedAt: true,
  applicantCount: true,
});

export type InsertJobPosting = z.infer<typeof insertJobPostingSchema>;
export type JobPosting = typeof jobPostings.$inferSelect;

// Expert applications schemas
export const insertExpertApplicationSchema = createInsertSchema(expertApplications).omit({
  id: true,
  createdAt: true,
  reviewedAt: true,
  adminNotes: true,
});

export type InsertExpertApplication = z.infer<typeof insertExpertApplicationSchema>;
export type ExpertApplication = typeof expertApplications.$inferSelect;

// Expert profiles schemas
export const insertExpertProfileSchema = createInsertSchema(expertProfiles).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const updateExpertProfileSchema = createInsertSchema(expertProfiles).omit({
  id: true,
  userId: true,
  email: true,
  createdAt: true,
  updatedAt: true,
  verified: true,
  rating: true,
  completedProjects: true,
}).partial();

export type InsertExpertProfile = z.infer<typeof insertExpertProfileSchema>;
export type UpdateExpertProfile = z.infer<typeof updateExpertProfileSchema>;
export type ExpertProfile = typeof expertProfiles.$inferSelect;

// Referrals schemas
export const insertReferralSchema = createInsertSchema(referrals).omit({
  id: true,
  createdAt: true,
  paidAt: true,
});

export type InsertReferral = z.infer<typeof insertReferralSchema>;
export type Referral = typeof referrals.$inferSelect;

// NDA Agreements schemas
export const insertNdaAgreementSchema = createInsertSchema(ndaAgreements).omit({
  id: true,
  createdAt: true,
});

export type InsertNdaAgreement = z.infer<typeof insertNdaAgreementSchema>;
export type NdaAgreement = typeof ndaAgreements.$inferSelect;

// Patent Assignments schemas
export const insertPatentAssignmentSchema = createInsertSchema(patentAssignments).omit({
  id: true,
  assignedAt: true,
  completedAt: true,
});

export type InsertPatentAssignment = z.infer<typeof insertPatentAssignmentSchema>;
export type PatentAssignment = typeof patentAssignments.$inferSelect;

// Subscription Agreements schemas
export const insertSubscriptionAgreementSchema = createInsertSchema(subscriptionAgreements).omit({
  id: true,
  createdAt: true,
});

export type InsertSubscriptionAgreement = z.infer<typeof insertSubscriptionAgreementSchema>;
export type SubscriptionAgreement = typeof subscriptionAgreements.$inferSelect;

// PDF Share History schemas
export const insertPdfShareHistorySchema = createInsertSchema(pdfShareHistory).omit({
  id: true,
  sharedAt: true,
});

export type InsertPdfShareHistory = z.infer<typeof insertPdfShareHistorySchema>;
export type PdfShareHistory = typeof pdfShareHistory.$inferSelect;

// USPTO Applications schemas
export const insertUsptoApplicationSchema = createInsertSchema(usptoApplications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastSyncedAt: true,
});

export const updateUsptoApplicationSchema = insertUsptoApplicationSchema.partial();

export type InsertUsptoApplication = z.infer<typeof insertUsptoApplicationSchema>;
export type UpdateUsptoApplication = z.infer<typeof updateUsptoApplicationSchema>;
export type UsptoApplication = typeof usptoApplications.$inferSelect;

// Competitor Alerts schemas
export const insertCompetitorAlertSchema = createInsertSchema(competitorAlerts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastChecked: true,
});

export const updateCompetitorAlertSchema = insertCompetitorAlertSchema.partial();

export type InsertCompetitorAlert = z.infer<typeof insertCompetitorAlertSchema>;
export type UpdateCompetitorAlert = z.infer<typeof updateCompetitorAlertSchema>;
export type CompetitorAlert = typeof competitorAlerts.$inferSelect;

// Competitor Filings schemas
export const insertCompetitorFilingSchema = createInsertSchema(competitorFilings).omit({
  id: true,
  discoveredAt: true,
  viewedAt: true,
});

export type InsertCompetitorFiling = z.infer<typeof insertCompetitorFilingSchema>;
export type CompetitorFiling = typeof competitorFilings.$inferSelect;

// Expert Review Sessions schemas
export const insertExpertReviewSessionSchema = createInsertSchema(expertReviewSessions).omit({
  id: true,
  lastAccessedAt: true,
  accessCount: true,
  createdAt: true,
});

export type InsertExpertReviewSession = z.infer<typeof insertExpertReviewSessionSchema>;
export type ExpertReviewSession = typeof expertReviewSessions.$inferSelect;

// Expert Review Comments schemas
export const insertExpertReviewCommentSchema = createInsertSchema(expertReviewComments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertExpertReviewComment = z.infer<typeof insertExpertReviewCommentSchema>;
export type ExpertReviewComment = typeof expertReviewComments.$inferSelect;

// Expert Review Requests schemas
export const insertExpertReviewRequestSchema = createInsertSchema(expertReviewRequests).omit({
  id: true,
  status: true,
  aiResponse: true,
  adminReviewedAt: true,
  adminReviewedBy: true,
  adminNotes: true,
  sharedWithExpert: true,
  sharedAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertExpertReviewRequest = z.infer<typeof insertExpertReviewRequestSchema>;
export type ExpertReviewRequest = typeof expertReviewRequests.$inferSelect;

// Admin Notifications schemas
export const insertAdminNotificationSchema = createInsertSchema(adminNotifications).omit({
  id: true,
  isRead: true,
  isActioned: true,
  actionedAt: true,
  actionedBy: true,
  createdAt: true,
});

export type InsertAdminNotification = z.infer<typeof insertAdminNotificationSchema>;
export type AdminNotification = typeof adminNotifications.$inferSelect;

// Expert Status Updates schemas
export const insertExpertStatusUpdateSchema = createInsertSchema(expertStatusUpdates).omit({
  id: true,
  createdAt: true,
});

export type InsertExpertStatusUpdate = z.infer<typeof insertExpertStatusUpdateSchema>;
export type ExpertStatusUpdate = typeof expertStatusUpdates.$inferSelect;

// Patent Deep Research schemas
export const nextStepSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  priority: z.enum(["high", "medium", "low"]),
  category: z.enum(["research", "legal", "technical", "business"]),
  completed: z.boolean(),
});

export const insertPatentDeepResearchSchema = createInsertSchema(patentDeepResearch).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  completedAt: true,
});

export const updatePatentDeepResearchSchema = z.object({
  status: z.enum(["pending", "processing", "completed", "failed"]).optional(),
  executiveSummary: z.string().optional(),
  marketAnalysis: z.string().optional(),
  competitiveLandscape: z.string().optional(),
  technicalFeasibility: z.string().optional(),
  ipStrategy: z.string().optional(),
  implementationRoadmap: z.string().optional(),
  riskAssessment: z.string().optional(),
  recommendations: z.string().optional(),
  nextSteps: z.array(nextStepSchema).optional(),
  modelUsed: z.string().optional(),
  tokensUsed: z.number().optional(),
  processingTimeMs: z.number().optional(),
  errorMessage: z.string().optional(),
});

export type NextStep = z.infer<typeof nextStepSchema>;
export type InsertPatentDeepResearch = z.infer<typeof insertPatentDeepResearchSchema>;
export type UpdatePatentDeepResearch = z.infer<typeof updatePatentDeepResearchSchema>;
export type PatentDeepResearch = typeof patentDeepResearch.$inferSelect;
