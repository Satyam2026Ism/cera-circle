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
  professionalRoles: jsonb("professional_roles").$type<string[]>().notNull().default([]),
  workingStyle: text("working_style").notNull().default(""),
  availabilityLabel: text("availability_label").notNull().default(""),
  pricingModel: text("pricing_model").notNull().default(""),
  ecosystemPrefs: jsonb("ecosystem_prefs")
    .$type<Record<string, boolean>>()
    .notNull()
    .default({ skills: true, communities: true, toolkit: true, workspace: true }),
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

export const businessDepartments = pgTable("business_departments", {
  id: text("id").primaryKey(),
  businessId: text("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  bannerUrl: text("banner_url").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  isApproved: boolean("is_approved").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const businessRoles = pgTable("business_roles", {
  id: text("id").primaryKey(),
  businessId: text("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  departmentId: text("department_id")
    .notNull()
    .references(() => businessDepartments.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  responsibilities: text("responsibilities").notNull().default(""),
  skillsJson: jsonb("skills_json").$type<string[]>().notNull().default([]),
  assignedMemberId: text("assigned_member_id"),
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
  projectId: text("project_id"),
  workstream: text("workstream").notNull().default("General"),
  phaseName: text("phase_name").notNull().default(""),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  expectedResult: text("expected_result").notNull().default(""),
  deadline: text("deadline").notNull().default(""),
  executionMethod: text("execution_method").notNull().default("do_myself"), // 'do_myself' | 'assign_team' | 'use_tool' | 'ask_cera' | 'source_externally'
  status: text("status").notNull().default("today"), // 'today' | 'upcoming' | 'overdue' | 'completed'
  approvalStatus: text("approval_status").notNull().default("none"), // 'none' | 'pending_approval' | 'approved' | 'rejected'
  projectName: text("project_name").notNull().default("General"),
  deliverablesJson: jsonb("deliverables_json")
    .$type<Array<{ id: string; label: string; done: boolean }>>()
    .notNull()
    .default([]),
  attachmentsJson: jsonb("attachments_json")
    .$type<Array<{ id: string; name: string; url: string; mimeType?: string }>>()
    .notNull()
    .default([]),
  assignedToName: text("assigned_to_name").notNull().default(""),
  fitScore: integer("fit_score").notNull().default(0),
  submissionStage: text("submission_stage").notNull().default("work_in_progress"), // 'work_in_progress' | 'internal_review' | 'sent_to_client' | 'approved' | 'changes_requested'
  scheduledTime: text("scheduled_time").notNull().default(""),
  isUrgent: boolean("is_urgent").notNull().default(false),
  isOnGround: boolean("is_on_ground").notNull().default(false),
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

// ============================================================
// 9. End-to-End Business Execution (Opportunities -> Briefs -> Projects -> Sourcing -> Closure)
// ============================================================

export const workOpportunities = pgTable("work_opportunities", {
  id: text("id").primaryKey(),
  contextType: text("context_type").notNull().default("personal"),
  ownerUserId: text("owner_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  businessId: text("business_id"),
  clientName: text("client_name").notNull(),
  title: text("title").notNull(),
  eventType: text("event_type").notNull().default("Corporate Event"),
  tentativeDate: text("tentative_date").notNull().default(""),
  location: text("location").notNull().default(""),
  summary: text("summary").notNull().default(""),
  deliverablesJson: jsonb("deliverables_json").$type<string[]>().notNull().default([]),
  internalOwnerName: text("internal_owner_name").notNull().default(""),
  aiEvaluationJson: jsonb("ai_evaluation_json")
    .$type<{
      probableScope: string[];
      recommendation: string;
      nextSteps: string[];
    } | null>()
    .default(null),
  status: text("status").notNull().default("new"), // 'new' | 'intake' | 'briefed' | 'converted' | 'archived'
  isSampleDemo: boolean("is_sample_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const projectBriefs = pgTable("project_briefs", {
  id: text("id").primaryKey(),
  contextType: text("context_type").notNull().default("personal"),
  ownerUserId: text("owner_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  businessId: text("business_id"),
  opportunityId: text("opportunity_id"),
  title: text("title").notNull(),
  clientName: text("client_name").notNull().default(""),
  objective: text("objective").notNull().default(""),
  deliverablesJson: jsonb("deliverables_json").$type<string[]>().notNull().default([]),
  audience: text("audience").notNull().default(""),
  venueNeeds: text("venue_needs").notNull().default(""),
  constraintsJson: jsonb("constraints_json").$type<string[]>().notNull().default([]),
  timelineJson: jsonb("timeline_json")
    .$type<Array<{ phase: string; window: string }>>()
    .notNull()
    .default([]),
  stakeholdersJson: jsonb("stakeholders_json")
    .$type<Array<{ side: string; summary: string }>>()
    .notNull()
    .default([]),
  rawInputsJson: jsonb("raw_inputs_json")
    .$type<{
      callTranscript?: string;
      callDuration?: string;
      notes?: string;
      attachments?: Array<{ name: string; size?: string; url?: string }>;
    }>()
    .notNull()
    .default({}),
  clarificationsJson: jsonb("clarifications_json")
    .$type<Array<{ question: string; answer: string }>>()
    .notNull()
    .default([]),
  versionLabel: text("version_label").notNull().default("v1.0"),
  status: text("status").notNull().default("draft"), // 'draft' | 'review' | 'approved'
  isSampleDemo: boolean("is_sample_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const workProjects = pgTable("work_projects", {
  id: text("id").primaryKey(),
  contextType: text("context_type").notNull().default("personal"),
  ownerUserId: text("owner_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  businessId: text("business_id"),
  briefId: text("brief_id"),
  name: text("name").notNull(),
  clientName: text("client_name").notNull().default(""),
  ownerName: text("owner_name").notNull().default(""),
  teamLabel: text("team_label").notNull().default(""),
  timelineLabel: text("timeline_label").notNull().default(""),
  location: text("location").notNull().default(""),
  healthStatus: text("health_status").notNull().default("on_track"), // 'on_track' | 'at_risk' | 'delayed' | 'completed'
  progressPercent: integer("progress_percent").notNull().default(0),
  phasesJson: jsonb("phases_json")
    .$type<
      Array<{
        code: string;
        name: string;
        window: string;
        status: string;
        taskCount: number;
        ownerCount: number;
      }>
    >()
    .notNull()
    .default([]),
  workstreamsJson: jsonb("workstreams_json")
    .$type<
      Array<{
        name: string;
        subtitle: string;
        status: string;
        progressPercent: number;
      }>
    >()
    .notNull()
    .default([]),
  executionMode: text("execution_mode").notNull().default("plan"), // 'plan' | 'live_ops' | 'closed'
  clientPortalToken: text("client_portal_token").notNull(),
  vendorPortalToken: text("vendor_portal_token").notNull(),
  liveOpsUpdatesJson: jsonb("live_ops_updates_json")
    .$type<
      Array<{
        id: string;
        message: string;
        timestamp: string;
        visibleToClient: boolean;
        kind: string;
      }>
    >()
    .notNull()
    .default([]),
  isSampleDemo: boolean("is_sample_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const taskSubmissions = pgTable("task_submissions", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => workProjects.id, { onDelete: "cascade" }),
  taskId: text("task_id")
    .notNull()
    .references(() => workTasks.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull(),
  authorRole: text("author_role").notNull().default("coordinator"), // 'coordinator' | 'internal' | 'client' | 'vendor'
  stage: text("stage").notNull().default("submission"), // 'submission' | 'internal_review' | 'sent_to_client' | 'client_approved' | 'changes_requested' | 'vendor_update'
  title: text("title").notNull().default(""),
  comment: text("comment").notNull().default(""),
  conceptBoardsJson: jsonb("concept_boards_json")
    .$type<Array<{ id: string; label: string; imageUrl: string; caption: string }>>()
    .notNull()
    .default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const vendorRfqs = pgTable("vendor_rfqs", {
  id: text("id").primaryKey(),
  contextType: text("context_type").notNull().default("personal"),
  ownerUserId: text("owner_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  businessId: text("business_id"),
  projectId: text("project_id"),
  title: text("title").notNull(),
  clientLabel: text("client_label").notNull().default(""),
  requirementsJson: jsonb("requirements_json").$type<string[]>().notNull().default([]),
  eventDates: text("event_dates").notNull().default(""),
  venue: text("venue").notNull().default(""),
  estimatedPax: text("estimated_pax").notNull().default(""),
  status: text("status").notNull().default("sourcing"), // 'sourcing' | 'comparing' | 'awarded'
  isSampleDemo: boolean("is_sample_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const vendorQuotations = pgTable("vendor_quotations", {
  id: text("id").primaryKey(),
  rfqId: text("rfq_id")
    .notNull()
    .references(() => vendorRfqs.id, { onDelete: "cascade" }),
  vendorName: text("vendor_name").notNull(),
  rating: text("rating").notNull().default("4.8"),
  reviewsCount: integer("reviews_count").notNull().default(40),
  verifiedSample: boolean("verified_sample").notNull().default(true),
  totalQuoteLabel: text("total_quote_label").notNull().default(""),
  totalQuoteNumeric: integer("total_quote_numeric").notNull().default(0),
  scopeCoverage: text("scope_coverage").notNull().default(""),
  deliveryTimeline: text("delivery_timeline").notNull().default(""),
  commercialTerms: text("commercial_terms").notNull().default(""),
  warrantySupport: text("warranty_support").notNull().default("Event Period"),
  isShortlisted: boolean("is_shortlisted").notNull().default(true),
  isSelected: boolean("is_selected").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const workOrders = pgTable("work_orders", {
  id: text("id").primaryKey(),
  rfqId: text("rfq_id"),
  projectId: text("project_id"),
  quotationId: text("quotation_id"),
  orderNumber: text("order_number").notNull(),
  vendorName: text("vendor_name").notNull(),
  scopeSummary: text("scope_summary").notNull().default(""),
  amountLabel: text("amount_label").notNull().default(""),
  deliveryDeadline: text("delivery_deadline").notNull().default(""),
  status: text("status").notNull().default("issued"), // 'issued' | 'in_progress' | 'deliverables_uploaded' | 'closed'
  vendorProgressNotes: text("vendor_progress_notes").notNull().default(""),
  vendorUploadsJson: jsonb("vendor_uploads_json")
    .$type<Array<{ id: string; name: string; url: string; uploadedAt: string }>>()
    .notNull()
    .default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const projectClosures = pgTable("project_closures", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => workProjects.id, { onDelete: "cascade" }),
  deliverablesChecklistJson: jsonb("deliverables_checklist_json")
    .$type<Array<{ label: string; done: boolean }>>()
    .notNull()
    .default([]),
  pendingConfirmationsJson: jsonb("pending_confirmations_json")
    .$type<Array<{ label: string; status: string }>>()
    .notNull()
    .default([]),
  vendorClosureJson: jsonb("vendor_closure_json")
    .$type<Array<{ label: string; done: boolean }>>()
    .notNull()
    .default([]),
  clientSignOffStatus: text("client_sign_off_status").notNull().default("awaiting"), // 'awaiting' | 'signed_off'
  outcomesJson: jsonb("outcomes_json").$type<string[]>().notNull().default([]),
  wentWellJson: jsonb("went_well_json").$type<string[]>().notNull().default([]),
  lessonsLearnedJson: jsonb("lessons_learned_json").$type<string[]>().notNull().default([]),
  teamFeedbackQuote: text("team_feedback_quote").notNull().default(""),
  recommendationsJson: jsonb("recommendations_json").$type<string[]>().notNull().default([]),
  workflowUpdatesJson: jsonb("workflow_updates_json").$type<string[]>().notNull().default([]),
  nextActionsJson: jsonb("next_actions_json")
    .$type<Array<{ label: string; status: "done" | "next" }>>()
    .notNull()
    .default([]),
  closedAt: timestamp("closed_at"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ============================================================
// 10. Real Circle Feed, Comments & Networking (Execution V09 + Individual V07)
// ============================================================

export const circlePosts = pgTable("circle_posts", {
  id: text("id").primaryKey(),
  contextType: text("context_type").notNull().default("personal"),
  authorUserId: text("author_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  businessId: text("business_id"),
  authorName: text("author_name").notNull(),
  authorHandle: text("author_handle").notNull().default(""),
  authorRoleLabel: text("author_role_label").notNull().default(""),
  authorAvatarUrl: text("author_avatar_url").notNull().default(""),
  isVerifiedAuthor: boolean("is_verified_author").notNull().default(false),
  category: text("category").notNull().default("Events"), // 'Industry' | 'Ideas' | 'Opportunities' | 'Events'
  tag: text("tag").notNull().default("Highlight"),
  title: text("title").notNull(),
  content: text("content").notNull(),
  hashtagsJson: jsonb("hashtags_json").$type<string[]>().notNull().default([]),
  mediaJson: jsonb("media_json")
    .$type<Array<{ id: string; url: string; caption?: string }>>()
    .notNull()
    .default([]),
  linkedProjectId: text("linked_project_id"),
  circleGroupId: text("circle_group_id"),
  crossPostGlobal: boolean("cross_post_global").notNull().default(false),
  likedByUserIds: jsonb("liked_by_user_ids").$type<string[]>().notNull().default([]),
  likesCount: integer("likes_count").notNull().default(0),
  commentsCount: integer("comments_count").notNull().default(0),
  sharesCount: integer("shares_count").notNull().default(0),
  isSampleDemo: boolean("is_sample_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const circleComments = pgTable("circle_comments", {
  id: text("id").primaryKey(),
  postId: text("post_id")
    .notNull()
    .references(() => circlePosts.id, { onDelete: "cascade" }),
  parentCommentId: text("parent_comment_id"),
  authorUserId: text("author_user_id").notNull(),
  authorName: text("author_name").notNull(),
  authorRoleLabel: text("author_role_label").notNull().default(""),
  content: text("content").notNull(),
  likesCount: integer("likes_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const circleConnections = pgTable("circle_connections", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  targetKey: text("target_key").notNull(),
  targetType: text("target_type").notNull().default("person"), // 'person' | 'community' | 'opportunity'
  targetName: text("target_name").notNull(),
  targetSubtitle: text("target_subtitle").notNull().default(""),
  status: text("status").notNull().default("connected"), // 'connected' | 'joined' | 'saved'
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============================================================
// 11. Full Community Experience (Pulse, SOS, Circles, Arena, Meetups)
// ============================================================

export const communityPreferences = pgTable("community_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  goalsJson: jsonb("goals_json").$type<string[]>().notNull().default([]),
  interestsJson: jsonb("interests_json").$type<string[]>().notNull().default([]),
  city: text("city").notNull().default("Indore"),
  onboardingDone: boolean("onboarding_done").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const circleSosRequests = pgTable("circle_sos_requests", {
  id: text("id").primaryKey(),
  authorUserId: text("author_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull(),
  authorAvatarUrl: text("author_avatar_url").notNull().default(""),
  categoryLabel: text("category_label").notNull().default("URGENT"),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  city: text("city").notNull().default("Indore"),
  area: text("area").notNull().default(""),
  timeWindow: text("time_window").notNull().default("Within 2 hours"),
  industry: text("industry").notNull().default("Events & Experiences"),
  mediaUrl: text("media_url").notNull().default(""),
  radiusScope: text("radius_scope").notNull().default("Nearby opted-in equipment providers"),
  privateRepliesOnly: boolean("private_replies_only").notNull().default(true),
  circleGroupId: text("circle_group_id"),
  status: text("status").notNull().default("open"), // 'open' | 'resolved'
  isSampleDemo: boolean("is_sample_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const circleSosReplies = pgTable("circle_sos_replies", {
  id: text("id").primaryKey(),
  sosId: text("sos_id")
    .notNull()
    .references(() => circleSosRequests.id, { onDelete: "cascade" }),
  authorUserId: text("author_user_id").notNull(),
  authorName: text("author_name").notNull(),
  authorRole: text("author_role").notNull().default(""),
  message: text("message").notNull(),
  isPrivate: boolean("is_private").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const circleGroups = pgTable("circle_groups", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  industry: text("industry").notNull().default("Events & Experiences"),
  city: text("city").notNull().default("Indore"),
  visibility: text("visibility").notNull().default("public"), // 'public' | 'private'
  description: text("description").notNull().default(""),
  hostName: text("host_name").notNull(),
  hostUserId: text("host_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  hostAvatarUrl: text("host_avatar_url").notNull().default(""),
  coverUrl: text("cover_url").notNull().default(""),
  memberCount: integer("member_count").notNull().default(1),
  ritualsJson: jsonb("rituals_json")
    .$type<Array<{ title: string; cadence: string; imageUrl?: string }>>()
    .notNull()
    .default([]),
  rules: text("rules").notNull().default("Ask before sharing client files."),
  subGroupsJson: jsonb("sub_groups_json")
    .$type<Array<{ name: string; imageUrl?: string; memberCount?: number }>>()
    .notNull()
    .default([]),
  approvalRequired: boolean("approval_required").notNull().default(false),
  discussionsEnabled: boolean("discussions_enabled").notNull().default(true),
  resourcesEnabled: boolean("resources_enabled").notNull().default(true),
  accentColor: text("accent_color").notNull().default("#FF6A00"),
  inviteCode: text("invite_code").notNull().default(""),
  inviteAutoApprove: boolean("invite_auto_approve").notNull().default(true),
  isAiDrafted: boolean("is_ai_drafted").notNull().default(false),
  isSampleDemo: boolean("is_sample_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const circleGroupMembers = pgTable("circle_group_members", {
  id: text("id").primaryKey(),
  groupId: text("group_id")
    .notNull()
    .references(() => circleGroups.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  role: text("role").notNull().default("member"), // 'owner' | 'host' | 'member'
  status: text("status").notNull().default("joined"), // 'joined' | 'pending'
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
});

export const circleGroupInvites = pgTable("circle_group_invites", {
  id: text("id").primaryKey(),
  groupId: text("group_id")
    .notNull()
    .references(() => circleGroups.id, { onDelete: "cascade" }),
  invitedEmail: text("invited_email").notNull(),
  role: text("role").notNull().default("member"), // 'member' | 'host'
  inviteToken: text("invite_token").notNull(),
  status: text("status").notNull().default("pending"), // 'pending' | 'accepted' | 'revoked'
  invitedByUserId: text("invited_by_user_id").notNull(),
  invitedByName: text("invited_by_name").notNull().default(""),
  acceptedAt: timestamp("accepted_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const circleGroupResources = pgTable("circle_group_resources", {
  id: text("id").primaryKey(),
  groupId: text("group_id")
    .notNull()
    .references(() => circleGroups.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull().default("PDF"), // 'DWG' | 'PDF' | 'XLSX' | 'ZIP'
  fileSize: text("file_size").notNull().default(""),
  downloadUrl: text("download_url").notNull().default(""),
  subGroup: text("sub_group").notNull().default("All"),
  membersOnly: boolean("members_only").notNull().default(true),
  uploadedByName: text("uploaded_by_name").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const arenaChallenges = pgTable("arena_challenges", {
  id: text("id").primaryKey(),
  circleGroupId: text("circle_group_id"),
  type: text("type").notNull().default("challenge"), // 'challenge' | 'gig'
  badgeLabel: text("badge_label").notNull().default("DESIGN CHALLENGE"),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  orgName: text("org_name").notNull(),
  prizeLabel: text("prize_label").notNull().default(""),
  deadlineLabel: text("deadline_label").notNull().default(""),
  city: text("city").notNull().default("Indore"),
  industry: text("industry").notNull().default("Events & Experiences"),
  coverUrl: text("cover_url").notNull().default(""),
  deliverablesJson: jsonb("deliverables_json").$type<string[]>().notNull().default([]),
  eligibility: text("eligibility").notNull().default("Open to designers"),
  evaluationMode: text("evaluation_mode").notNull().default("Jury review"),
  ipTerms: text("ip_terms")
    .notNull()
    .default("Rights retained by creator, separate production agreement"),
  totalEntriesCount: integer("total_entries_count").notNull().default(0),
  linkedProjectId: text("linked_project_id"),
  linkedRfqId: text("linked_rfq_id"),
  status: text("status").notNull().default("open"), // 'open' | 'evaluating' | 'awarded'
  isSampleDemo: boolean("is_sample_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const arenaEntries = pgTable("arena_entries", {
  id: text("id").primaryKey(),
  challengeId: text("challenge_id")
    .notNull()
    .references(() => arenaChallenges.id, { onDelete: "cascade" }),
  authorUserId: text("author_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull(),
  authorAvatarUrl: text("author_avatar_url").notNull().default(""),
  title: text("title").notNull(),
  summary: text("summary").notNull().default(""),
  portfolioUrl: text("portfolio_url").notNull().default(""),
  mediaUrl: text("media_url").notNull().default(""),
  score: integer("score"),
  status: text("status").notNull().default("submitted"), // 'submitted' | 'eligible' | 'shortlisted' | 'winner' | 'rejected'
  timelineJson: jsonb("timeline_json")
    .$type<Array<{ label: string; date: string; done: boolean }>>()
    .notNull()
    .default([]),
  juryNote: text("jury_note").notNull().default(""),
  isSampleDemo: boolean("is_sample_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const circleMeetups = pgTable("circle_meetups", {
  id: text("id").primaryKey(),
  circleGroupId: text("circle_group_id"),
  kind: text("kind").notNull().default("meetup"), // 'meetup' | 'workshop'
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  hostName: text("host_name").notNull(),
  hostUserId: text("host_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  dateLabel: text("date_label").notNull(),
  startIso: text("start_iso").notNull().default(""),
  endIso: text("end_iso").notNull().default(""),
  locationLabel: text("location_label").notNull(),
  city: text("city").notNull().default("Indore"),
  industry: text("industry").notNull().default("Events & Experiences"),
  coverUrl: text("cover_url").notNull().default(""),
  capacity: integer("capacity").notNull().default(30),
  registeredCount: integer("registered_count").notNull().default(0),
  checkedInCount: integer("checked_in_count").notNull().default(0),
  waitlistCount: integer("waitlist_count").notNull().default(0),
  priceLabel: text("price_label").notNull().default("Free"),
  waitlistEnabled: boolean("waitlist_enabled").notNull().default(true),
  coHostName: text("co_host_name").notNull().default(""),
  runOfShowJson: jsonb("run_of_show_json")
    .$type<Array<{ id: string; label: string; status: "complete" | "live" | "upcoming" }>>()
    .notNull()
    .default([]),
  status: text("status").notNull().default("upcoming"), // 'upcoming' | 'live' | 'completed'
  isSampleDemo: boolean("is_sample_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const circleMeetupRsvps = pgTable("circle_meetup_rsvps", {
  id: text("id").primaryKey(),
  meetupId: text("meetup_id")
    .notNull()
    .references(() => circleMeetups.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  attendeeName: text("attendee_name").notNull(),
  attendeeRole: text("attendee_role").notNull().default(""),
  passCode: text("pass_code").notNull(),
  status: text("status").notNull().default("confirmed"), // 'confirmed' | 'waitlisted' | 'checked_in' | 'cancelled'
  checkedInAt: timestamp("checked_in_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const circlePolls = pgTable("circle_polls", {
  id: text("id").primaryKey(),
  circleGroupId: text("circle_group_id"),
  orgLabel: text("org_label").notNull().default("Indore Event Crew"),
  question: text("question").notNull(),
  optionsJson: jsonb("options_json")
    .$type<Array<{ id: string; label: string; votes: number }>>()
    .notNull()
    .default([]),
  votedByJson: jsonb("voted_by_json")
    .$type<Record<string, string>>()
    .notNull()
    .default({}),
  suggestedTitle: text("suggested_title").notNull().default(""),
  suggestedSeats: integer("suggested_seats").notNull().default(30),
  preferredTime: text("preferred_time").notNull().default("Saturday morning"),
  status: text("status").notNull().default("open"), // 'open' | 'closed'
  isSampleDemo: boolean("is_sample_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const circleMessages = pgTable("circle_messages", {
  id: text("id").primaryKey(),
  senderUserId: text("sender_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  senderName: text("sender_name").notNull(),
  senderAvatarUrl: text("sender_avatar_url").notNull().default(""),
  recipientUserId: text("recipient_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  recipientName: text("recipient_name").notNull(),
  content: text("content").notNull(),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
