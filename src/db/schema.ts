import {
  pgTable,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

// ============================================================
// 1. Better Auth Core + Two-Factor Tables
// ============================================================

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const twoFactor = pgTable("two_factor", {
  id: text("id").primaryKey(),
  secret: text("secret").notNull(),
  backupCodes: text("backup_codes").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  verified: boolean("verified").default(true),
  failedVerificationCount: integer("failed_verification_count").default(0),
  lockedUntil: timestamp("locked_until"),
});

// ============================================================
// 2. Personal Identity & Context Isolation (CC-L04 & CC-14)
// ============================================================

export const userProfiles = pgTable("user_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  activeContextType: text("active_context_type").notNull().default("personal"), // 'personal' | 'business'
  activeBusinessId: text("active_business_id"),
  fullName: text("full_name").notNull().default(""),
  designation: text("designation").notNull().default(""),
  industry: text("industry").notNull().default("Events & Experiences"),
  location: text("location").notNull().default(""),
  phone: text("phone").notNull().default(""),
  avatarUrl: text("avatar_url").notNull().default(""),
  coverUrl: text("cover_url").notNull().default(""),
  bio: text("bio").notNull().default(""),
  selectedIndustries: jsonb("selected_industries").$type<string[]>().notNull().default([]),
  whatBringsYouHere: jsonb("what_brings_you_here").$type<string[]>().notNull().default([]),
  ambitions: text("ambitions").notNull().default(""),
  professionalRequirements: text("professional_requirements").notNull().default(""),
  onboardingStep: integer("onboarding_step").notNull().default(1),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  verificationStatus: text("verification_status").notNull().default("unverified"), // 'unverified' | 'pending' | 'verified'
  profileViews: integer("profile_views").notNull().default(0),
  connectionsCount: integer("connections_count").notNull().default(0),
  followingCount: integer("following_count").notNull().default(0),
  followersCount: integer("followers_count").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const personalSkills = pgTable("personal_skills", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  proficiency: text("proficiency").notNull().default("expert"), // 'expert' | 'advanced' | 'intermediate'
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const personalExperiences = pgTable("personal_experiences", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  company: text("company").notNull(),
  role: text("role").notNull(),
  location: text("location").notNull().default(""),
  startDate: text("start_date").notNull().default(""),
  endDate: text("end_date").notNull().default(""),
  isCurrent: boolean("is_current").notNull().default(false),
  description: text("description").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const personalPortfolioItems = pgTable("personal_portfolio_items", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  mediaType: text("media_type").notNull().default("project"), // 'video' | 'pdf' | 'project' | 'image'
  category: text("category").notNull().default("Case Study"),
  summary: text("summary").notNull().default(""),
  mediaUrl: text("media_url").notNull().default(""),
  storageFileId: text("storage_file_id"),
  externalUrl: text("external_url").notNull().default(""),
  viewsCount: integer("views_count").notNull().default(0),
  savesCount: integer("saves_count").notNull().default(0),
  isHighlight: boolean("is_highlight").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const personalAchievements = pgTable("personal_achievements", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  badgeKey: text("badge_key").notNull().default("impact"),
  description: text("description").notNull().default(""),
  earnedAt: timestamp("earned_at").notNull().defaultNow(),
});

export const personalCredentials = pgTable("personal_credentials", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  category: text("category").notNull(), // 'education' | 'certification' | 'legal_id' | 'other'
  title: text("title").notNull(),
  issuer: text("issuer").notNull().default(""),
  credentialNumber: text("credential_number").notNull().default(""),
  issueDate: text("issue_date").notNull().default(""),
  documentFileId: text("document_file_id"),
  documentName: text("document_name").notNull().default(""),
  status: text("status").notNull().default("pending_review"), // 'not_submitted' | 'pending_review' | 'verified' | 'rejected'
  reviewNote: text("review_note").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============================================================
// 3. Business Identities, Capabilities & Representatives (Screens 09–15)
// ============================================================

export interface BusinessHighlight {
  title: string;
  subtitle: string;
  icon: string;
}

export const businesses = pgTable("businesses", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  logoUrl: text("logo_url").notNull().default(""),
  coverUrl: text("cover_url").notNull().default(""),
  industry: text("industry").notNull().default("Technology & Software"),
  companyType: text("company_type").notNull().default("startup"), // 'startup' | 'sme' | 'enterprise' | 'other'
  location: text("location").notNull().default(""),
  website: text("website").notNull().default(""),
  shortDescription: text("short_description").notNull().default(""),
  establishedYear: text("established_year").notNull().default("2024"),
  teamSizeLabel: text("team_size_label").notNull().default("1–10"),
  fteCount: integer("fte_count").notNull().default(1),
  monthlyCapacityLabel: text("monthly_capacity_label").notNull().default("Standard"),
  productsCount: integer("products_count").notNull().default(0),
  clientsCount: integer("clients_count").notNull().default(0),
  projectsCount: integer("projects_count").notNull().default(0),
  locationsCount: integer("locations_count").notNull().default(1),
  serviceCategories: jsonb("service_categories").$type<string[]>().notNull().default([]),
  productLines: jsonb("product_lines").$type<string[]>().notNull().default([]),
  equipmentList: jsonb("equipment_list").$type<string[]>().notNull().default([]),
  facilitiesList: jsonb("facilities_list").$type<string[]>().notNull().default([]),
  officeLocations: jsonb("office_locations").$type<string[]>().notNull().default([]),
  serviceAreas: jsonb("service_areas").$type<string[]>().notNull().default([]),
  majorClients: jsonb("major_clients").$type<string[]>().notNull().default([]),
  highlights: jsonb("highlights").$type<BusinessHighlight[]>().notNull().default([]),
  verificationStatus: text("verification_status").notNull().default("unverified"), // 'unverified' | 'pending' | 'verified'
  isDraft: boolean("is_draft").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const businessMemberships = pgTable("business_memberships", {
  id: text("id").primaryKey(),
  businessId: text("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  invitedEmail: text("invited_email").notNull(),
  displayName: text("display_name").notNull().default(""),
  title: text("title").notNull().default("Team Member"),
  department: text("department").notNull().default("General"),
  role: text("role").notNull().default("member"), // 'owner' | 'admin' | 'member' | 'collaborator'
  permissions: jsonb("permissions").$type<string[]>().notNull().default(["view_only"]),
  status: text("status").notNull().default("active"), // 'active' | 'inactive' | 'invited' | 'revoked'
  inviteToken: text("invite_token"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const businessCredentials = pgTable("business_credentials", {
  id: text("id").primaryKey(),
  businessId: text("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  category: text("category").notNull().default("registration"), // 'registration' | 'iso' | 'cmmi' | 'tax' | 'other'
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  registrationCode: text("registration_code").notNull().default(""),
  documentFileId: text("document_file_id"),
  documentName: text("document_name").notNull().default(""),
  status: text("status").notNull().default("pending_review"), // 'pending_review' | 'verified' | 'rejected'
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const businessPortfolioItems = pgTable("business_portfolio_items", {
  id: text("id").primaryKey(),
  businessId: text("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  sector: text("sector").notNull().default("Enterprise"),
  mediaType: text("media_type").notNull().default("project"),
  summary: text("summary").notNull().default(""),
  mediaUrl: text("media_url").notNull().default(""),
  storageFileId: text("storage_file_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============================================================
// 4. My Storage & Immutable File Versioning (CC-14 §08)
// ============================================================

export const storageFiles = pgTable("storage_files", {
  id: text("id").primaryKey(),
  contextType: text("context_type").notNull().default("personal"), // 'personal' | 'business'
  ownerUserId: text("owner_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  businessId: text("business_id").references(() => businesses.id, {
    onDelete: "cascade",
  }),
  folder: text("folder").notNull().default("General"),
  name: text("name").notNull(),
  mimeType: text("mime_type").notNull().default("application/octet-stream"),
  linkedEntityType: text("linked_entity_type"), // 'task' | 'project' | 'portfolio' | 'credential' | null
  linkedEntityId: text("linked_entity_id"),
  isShared: boolean("is_shared").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const storageFileVersions = pgTable("storage_file_versions", {
  id: text("id").primaryKey(),
  fileId: text("file_id")
    .notNull()
    .references(() => storageFiles.id, { onDelete: "cascade" }),
  versionLabel: text("version_label").notNull(), // e.g. 'v1.0', 'v2.0', 'v2.1'
  versionMajor: integer("version_major").notNull().default(1),
  versionMinor: integer("version_minor").notNull().default(0),
  storageKey: text("storage_key").notNull(),
  bucketType: text("bucket_type").notNull().default("private"), // 'private' | 'public'
  sizeBytes: integer("size_bytes").notNull().default(0),
  uploadedByUserId: text("uploaded_by_user_id").notNull(),
  isApproved: boolean("is_approved").notNull().default(false), // Immutable once true!
  approvedByUserId: text("approved_by_user_id"),
  approvedAt: timestamp("approved_at"),
  changeNote: text("change_note").notNull().default("Initial upload"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============================================================
// 5. CERA Identity™ (Screens 16–20 + CC-L04 §05–07 + CC-14 §09)
// ============================================================

export const ceraProfileItems = pgTable("cera_profile_items", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  contextType: text("context_type").notNull().default("personal"),
  businessId: text("business_id"),
  category: text("category").notNull(), // 'capability' | 'working_style' | 'preferences' | 'collaboration' | 'goals' | 'context'
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  sourceModule: text("source_module").notNull().default("Me"), // 'Me' | 'Circle' | 'Work' | 'Explore' | 'CERA'
  status: text("status").notNull().default("confirmed"), // 'confirmed' | 'inferred' | 'rejected'
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const ceraDimensions = pgTable("cera_dimensions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  dimensionCode: text("dimension_code").notNull(), // 'CI01' .. 'CI10'
  isEnabled: boolean("is_enabled").notNull().default(true),
  notes: text("notes").notNull().default(""),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const ceraGrowthGoals = pgTable("cera_growth_goals", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  progressPercent: integer("progress_percent").notNull().default(0),
  suggestedAction: text("suggested_action").notNull().default(""),
  strengthFocus: text("strength_focus").notNull().default(""),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const ceraMemoryItems = pgTable("cera_memory_items", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  contextType: text("context_type").notNull().default("personal"),
  businessId: text("business_id"),
  title: text("title").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull().default("Working Context"),
  sourceLabel: text("source_label").notNull().default("Added manually"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const ceraIndexDisputes = pgTable("cera_index_disputes", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  contextType: text("context_type").notNull().default("personal"),
  businessId: text("business_id"),
  dimension: text("dimension").notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============================================================
// 6. Control Centre (Screens 21–24 + CC-14 §08)
// ============================================================

export const userControls = pgTable("user_controls", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  profileVisibility: text("profile_visibility").notNull().default("circle_members"), // 'public' | 'circle_members' | 'connections' | 'private'
  consentPersonaliseCera: boolean("consent_personalise_cera").notNull().default(true),
  consentProductUpdates: boolean("consent_product_updates").notNull().default(true),
  consentAiAnalysis: boolean("consent_ai_analysis").notNull().default(false),
  ceraAuthorityTakeActions: boolean("cera_authority_take_actions").notNull().default(false),
  ceraAuthorityCalendar: boolean("cera_authority_calendar").notNull().default(false),
  ceraAuthorityMessages: boolean("cera_authority_messages").notNull().default(false),
  ceraAuthorityFiles: boolean("cera_authority_files").notNull().default(false),
  ceraLearningPaused: boolean("cera_learning_paused").notNull().default(false),
  preferredAiModel: text("preferred_ai_model").notNull().default("gemini"), // 'gemini' | 'openai' | 'claude'
  dataRetentionDays: integer("data_retention_days").notNull().default(365),
  themeMode: text("theme_mode").notNull().default("dark"),
  language: text("language").notNull().default("English"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const connectedAccounts = pgTable("connected_accounts", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(), // 'email' | 'whatsapp' | 'phone' | 'google' | 'linkedin' | 'slack' | 'microsoft' | 'notion' | 'jira' | 'gdrive' | 'canva' | 'tally'
  category: text("category").notNull().default("identity"), // 'identity' | 'integration'
  accountLabel: text("account_label").notNull().default(""),
  status: text("status").notNull().default("disconnected"), // 'connected' | 'verified' | 'disconnected'
  scopes: jsonb("scopes").$type<string[]>().notNull().default([]),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const creditAccounts = pgTable("credit_accounts", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  planTier: text("plan_tier").notNull().default("free"), // 'free' | 'individual' | 'professional' | 'cera_pro' | 'business'
  balance: integer("balance").notNull().default(2450),
  monthlyAllowance: integer("monthly_allowance").notNull().default(2500),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const creditTransactions = pgTable("credit_transactions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  delta: integer("delta").notNull(),
  description: text("description").notNull(),
  feature: text("feature").notNull().default("System"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const supportTickets = pgTable("support_tickets", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  ticketType: text("ticket_type").notNull().default("help"), // 'help' | 'dispute' | 'data_export' | 'data_delete'
  subject: text("subject").notNull(),
  details: text("details").notNull().default(""),
  status: text("status").notNull().default("open"), // 'open' | 'in_review' | 'resolved'
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============================================================
// 7. Core App Starter Tables (Work, CERA, Explore, Notifications)
// ============================================================

export const workTasks = pgTable("work_tasks", {
  id: text("id").primaryKey(),
  contextType: text("context_type").notNull().default("personal"),
  ownerUserId: text("owner_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  businessId: text("business_id"),
  title: text("title").notNull(),
  expectedResult: text("expected_result").notNull().default(""),
  deadline: text("deadline").notNull().default(""),
  executionMethod: text("execution_method").notNull().default("do_myself"), // 'do_myself' | 'assign_team' | 'use_tool' | 'ask_cera' | 'source_externally'
  status: text("status").notNull().default("today"), // 'today' | 'upcoming' | 'overdue' | 'completed'
  approvalStatus: text("approval_status").notNull().default("none"), // 'none' | 'pending_approval' | 'approved' | 'rejected'
  projectName: text("project_name").notNull().default("General"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const ceraDrafts = pgTable("cera_drafts", {
  id: text("id").primaryKey(),
  contextType: text("context_type").notNull().default("personal"),
  ownerUserId: text("owner_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  businessId: text("business_id"),
  goalType: text("goal_type").notNull(),
  title: text("title").notNull(),
  payload: jsonb("payload").$type<Record<string, string>>().notNull().default({}),
  status: text("status").notNull().default("draft"), // 'draft' | 'saved'
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const exploreListings = pgTable("explore_listings", {
  id: text("id").primaryKey(),
  contextType: text("context_type").notNull().default("personal"),
  ownerUserId: text("owner_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  businessId: text("business_id"),
  ecosystemId: text("ecosystem_id").notNull(), // 'EX01' .. 'EX09'
  contributionType: text("contribution_type").notNull().default(""), // 'My Talent' .. 'My Idea'
  title: text("title").notNull(),
  category: text("category").notNull().default("General"),
  summary: text("summary").notNull().default(""),
  commercialModel: text("commercial_model").notNull().default("Project Based"),
  pricingLabel: text("pricing_label").notNull().default("On Request"),
  serviceArea: text("service_area").notNull().default("India"),
  availability: text("availability").notNull().default("Available Now"),
  visibility: text("visibility").notNull().default("public"), // 'public' | 'teaser' | 'confidential' | 'private'
  status: text("status").notNull().default("draft"), // 'draft' | 'submitted' | 'under_review' | 'changes_required' | 'ready_for_activation'
  completenessPercent: integer("completeness_percent").notNull().default(40),
  specsJson: jsonb("specs_json")
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),
  reviewNote: text("review_note").notNull().default(""),
  submittedAt: timestamp("submitted_at"),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const exploreInterests = pgTable("explore_interests", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  contextType: text("context_type").notNull().default("personal"),
  businessId: text("business_id"),
  itemType: text("item_type").notNull().default("requirement"), // 'saved' | 'requirement' | 'interest_pref' | 'launch_update'
  itemRefId: text("item_ref_id").notNull().default(""),
  ecosystemId: text("ecosystem_id").notNull().default("EX01"),
  category: text("category").notNull().default(""),
  location: text("location").notNull().default(""),
  budgetRange: text("budget_range").notNull().default(""),
  timeline: text("timeline").notNull().default(""),
  summary: text("summary").notNull(),
  status: text("status").notNull().default("submitted"), // 'draft' | 'submitted' | 'saved'
  metadataJson: jsonb("metadata_json")
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  contextType: text("context_type").notNull().default("personal"),
  businessId: text("business_id"),
  title: text("title").notNull(),
  body: text("body").notNull(),
  category: text("category").notNull().default("system"),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============================================================
// 8. External Connectors & Idempotent Execution Logs
// ============================================================

export const integrationConnections = pgTable("integration_connections", {
  id: text("id").primaryKey(),
  providerKey: text("provider_key").notNull(), // 'gmail' | 'slack' | 'youtube' | 'tally' | 'whatsapp' | 'instagram' | 'crm'
  contextType: text("context_type").notNull().default("personal"), // 'personal' | 'business'
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  businessId: text("business_id"),
  status: text("status").notNull().default("connected"), // 'connected' | 'expired' | 'revoked' | 'error' | 'disconnected'
  accountLabel: text("account_label").notNull().default(""),
  encryptedTokensJson: text("encrypted_tokens_json").notNull().default(""),
  scopesJson: jsonb("scopes_json").$type<string[]>().notNull().default([]),
  metadataJson: jsonb("metadata_json")
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const integrationExecutionLogs = pgTable("integration_execution_logs", {
  id: text("id").primaryKey(),
  connectionId: text("connection_id"),
  providerKey: text("provider_key").notNull(),
  contextType: text("context_type").notNull().default("personal"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  businessId: text("business_id"),
  actionId: text("action_id").notNull(),
  taskId: text("task_id"),
  projectName: text("project_name"),
  enquiryId: text("enquiry_id"),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  status: text("status").notNull().default("pending_approval"), // 'pending_approval' | 'running' | 'success' | 'failed' | 'unknown'
  requestSummaryJson: jsonb("request_summary_json")
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),
  receiptJson: jsonb("receipt_json")
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),
  errorMessage: text("error_message").notNull().default(""),
  executedById: text("executed_by_id").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
