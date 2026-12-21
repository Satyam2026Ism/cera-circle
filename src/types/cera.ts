export interface UserSummary {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  twoFactorEnabled: boolean;
  googleAuthLinked?: boolean;
  isAdmin?: boolean;
}

export interface UserProfileRecord {
  userId: string;
  activeContextType: "personal" | "business";
  activeBusinessId: string | null;
  fullName: string;
  designation: string;
  industry: string;
  location: string;
  phone: string;
  avatarUrl: string;
  coverUrl: string;
  bio: string;
  selectedIndustries: string[];
  whatBringsYouHere: string[];
  ambitions: string;
  professionalRequirements: string;
  onboardingStep: number;
  onboardingCompleted: boolean;
  verificationStatus: "unverified" | "pending" | "verified";
  profileViews: number;
  connectionsCount: number;
  followingCount: number;
  followersCount: number;
}

export interface PersonalSkillRecord {
  id: string;
  userId: string;
  name: string;
  proficiency: "expert" | "advanced" | "intermediate";
}

export interface PersonalExperienceRecord {
  id: string;
  userId: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
}

export interface PersonalPortfolioRecord {
  id: string;
  userId: string;
  title: string;
  mediaType: "video" | "pdf" | "project" | "image";
  category: string;
  summary: string;
  mediaUrl: string;
  storageFileId: string | null;
  externalUrl: string;
  viewsCount: number;
  savesCount: number;
  isHighlight: boolean;
  createdAt: string;
}

export interface PersonalAchievementRecord {
  id: string;
  title: string;
  badgeKey: string;
  description: string;
  earnedAt: string;
}

export interface PersonalCredentialRecord {
  id: string;
  category: "education" | "certification" | "legal_id" | "other";
  title: string;
  issuer: string;
  credentialNumber: string;
  issueDate: string;
  documentFileId: string | null;
  documentName: string;
  status: "not_submitted" | "pending_review" | "verified" | "rejected";
  reviewNote: string;
}

export interface BusinessMemberRecord {
  id: string;
  businessId: string;
  userId: string | null;
  invitedEmail: string;
  displayName: string;
  title: string;
  department: string;
  role: string;
  permissions: string[];
  status: "active" | "inactive" | "invited" | "revoked";
  inviteToken?: string | null;
}

export interface PendingInviteRecord {
  id: string;
  businessId: string;
  businessName: string;
  industry: string;
  role: string;
  department: string;
  permissions: string[];
  inviteToken: string | null;
  createdAt: string;
}

export interface BusinessCredentialRecord {
  id: string;
  businessId: string;
  category: string;
  title: string;
  subtitle: string;
  registrationCode: string;
  documentFileId: string | null;
  documentName: string;
  status: "pending_review" | "verified" | "rejected";
}

export interface BusinessPortfolioRecord {
  id: string;
  businessId: string;
  title: string;
  sector: string;
  mediaType: string;
  summary: string;
  mediaUrl: string;
}

export interface BusinessRecord {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  logoUrl: string;
  coverUrl: string;
  industry: string;
  companyType: "startup" | "sme" | "enterprise" | "other";
  location: string;
  website: string;
  shortDescription: string;
  establishedYear: string;
  teamSizeLabel: string;
  fteCount: number;
  monthlyCapacityLabel: string;
  productsCount: number;
  clientsCount: number;
  projectsCount: number;
  locationsCount: number;
  serviceCategories: string[];
  productLines: string[];
  equipmentList: string[];
  facilitiesList: string[];
  officeLocations: string[];
  serviceAreas: string[];
  majorClients: string[];
  highlights: Array<{ title: string; subtitle: string; icon: string }>;
  verificationStatus: "unverified" | "pending" | "verified";
  isDraft: boolean;
  myRole: string;
  myPermissions: string[];
  members: BusinessMemberRecord[];
  credentials: BusinessCredentialRecord[];
  portfolio: BusinessPortfolioRecord[];
  completeness: number;
}

export interface StorageFileVersionRecord {
  id: string;
  fileId: string;
  versionLabel: string;
  versionMajor: number;
  versionMinor: number;
  storageKey: string;
  bucketType: "private" | "public";
  sizeBytes: number;
  uploadedByUserId: string;
  isApproved: boolean;
  approvedAt: string | null;
  changeNote: string;
  createdAt: string;
}

export interface StorageFileRecord {
  id: string;
  contextType: "personal" | "business";
  ownerUserId: string;
  businessId: string | null;
  folder: string;
  name: string;
  mimeType: string;
  linkedEntityType: string | null;
  linkedEntityId: string | null;
  isShared: boolean;
  createdAt: string;
  updatedAt: string;
  versions: StorageFileVersionRecord[];
}

export interface CeraProfileItemRecord {
  id: string;
  category: "capability" | "working_style" | "preferences" | "collaboration" | "goals" | "context";
  title: string;
  description: string;
  tags: string[];
  sourceModule: string;
  status: "confirmed" | "inferred" | "rejected";
  updatedAt: string;
}

export interface CeraDimensionRecord {
  id: string;
  dimensionCode: string;
  isEnabled: boolean;
  notes: string;
}

export interface CeraGrowthGoalRecord {
  id: string;
  title: string;
  progressPercent: number;
  suggestedAction: string;
  strengthFocus: string;
  status: string;
}

export interface CeraMemoryItemRecord {
  id: string;
  title: string;
  content: string;
  category: string;
  sourceLabel: string;
  isActive: boolean;
  updatedAt: string;
}

export interface UserControlsRecord {
  profileVisibility: "public" | "circle_members" | "connections" | "private";
  consentPersonaliseCera: boolean;
  consentProductUpdates: boolean;
  consentAiAnalysis: boolean;
  ceraAuthorityTakeActions: boolean;
  ceraAuthorityCalendar: boolean;
  ceraAuthorityMessages: boolean;
  ceraAuthorityFiles: boolean;
  ceraLearningPaused: boolean;
  preferredAiModel: "gemini" | "openai" | "claude";
  dataRetentionDays: number;
  themeMode: "dark" | "light";
  language: string;
}

export interface ConnectedAccountRecord {
  id: string;
  provider: string;
  category: string;
  accountLabel: string;
  status: "connected" | "verified" | "disconnected";
}

export interface CreditTransactionRecord {
  id: string;
  delta: number;
  description: string;
  feature: string;
  createdAt: string;
}

export interface SupportTicketRecord {
  id: string;
  ticketType: string;
  subject: string;
  details: string;
  status: string;
  createdAt: string;
}

export interface SessionRecord {
  id: string;
  createdAt: string;
  expiresAt: string;
  ipAddress: string | null;
  userAgent: string | null;
  isCurrent: boolean;
}

export interface WorkTaskRecord {
  id: string;
  title: string;
  expectedResult: string;
  deadline: string;
  executionMethod: "do_myself" | "assign_team" | "use_tool" | "ask_cera" | "source_externally";
  status: "today" | "upcoming" | "overdue" | "completed";
  approvalStatus: "none" | "pending_approval" | "approved" | "rejected";
  projectName: string;
}

export interface IntegrationConnectorCatalogItem {
  providerKey: "gmail" | "slack" | "youtube" | "tally" | "whatsapp" | "instagram" | "crm";
  name: string;
  tagline: string;
  description: string;
  authMode: "oauth" | "local_export" | "phase2_stub";
  isReadyNow: boolean;
  envConfigured: boolean;
  categoryLabel: string;
  setupHint: string;
  setupSteps: string[];
  actions: Array<{
    actionId: string;
    label: string;
    description: string;
    requiresApproval: boolean;
    riskLevel: "low" | "medium" | "high";
    fields: Array<{
      name: string;
      label: string;
      type: "text" | "email" | "textarea" | "number" | "select" | "file_version";
      required?: boolean;
      placeholder?: string;
      defaultValue?: string;
      options?: Array<{ value: string; label: string }>;
      hint?: string;
    }>;
  }>;
}

export interface IntegrationConnectionRecord {
  id: string;
  providerKey: string;
  contextType: "personal" | "business";
  businessId: string | null;
  status: "connected" | "expired" | "revoked" | "error" | "disconnected";
  accountLabel: string;
  scopes: string[];
  metadata: Record<string, unknown>;
  updatedAt: string;
}

export interface IntegrationExecutionLogRecord {
  id: string;
  connectionId: string | null;
  providerKey: string;
  contextType: "personal" | "business";
  businessId: string | null;
  actionId: string;
  taskId: string | null;
  projectName: string | null;
  enquiryId: string | null;
  idempotencyKey: string;
  status: "pending_approval" | "running" | "success" | "failed" | "unknown";
  requestSummary: Record<string, unknown>;
  receipt: Record<string, unknown>;
  errorMessage: string;
  createdAt: string;
  updatedAt: string;
}

export interface CeraDraftRecord {
  id: string;
  goalType: string;
  title: string;
  payload: Record<string, string>;
  status: string;
  updatedAt: string;
}

export interface ExploreMediaAsset {
  id: string;
  name: string;
  storageKey: string;
  bucketType: "public" | "private";
  publicUrl?: string | null;
  mimeType: string;
  kind?: "image" | "video" | "document";
}

export interface ExploreListingSpecs {
  subCategory?: string;
  tags?: string[];
  portfolioLinks?: string[];
  credentials?: string[];
  media?: ExploreMediaAsset[];
  teaserSummary?: string;
  detailedDescription?: string;
  desiredDealModel?: string;
  contactPreference?: string;
  categoryFields?: Record<string, string>;
}

export interface ExploreListingRecord {
  id: string;
  contextType: "personal" | "business";
  ownerUserId: string;
  businessId: string | null;
  ecosystemId: string;
  contributionType: string;
  title: string;
  category: string;
  summary: string;
  commercialModel: string;
  pricingLabel: string;
  serviceArea: string;
  availability: string;
  visibility: string;
  status: string;
  completenessPercent: number;
  specsJson: ExploreListingSpecs;
  reviewNote: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExploreInterestRecord {
  id: string;
  contextType: "personal" | "business";
  businessId: string | null;
  itemType: string;
  itemRefId: string;
  ecosystemId: string;
  category: string;
  location: string;
  budgetRange: string;
  timeline: string;
  summary: string;
  status: string;
  metadataJson: Record<string, unknown>;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  title: string;
  body: string;
  category: string;
  isRead: boolean;
  createdAt: string;
}

export interface MePayload {
  user: UserSummary;
  activeContext: {
    type: "personal" | "business";
    businessId: string | null;
  };
  storageProvider: "r2" | "local";
  aiProvider: "gemini" | "none";
  personal: {
    profile: UserProfileRecord | null;
    completeness: number;
    skills: PersonalSkillRecord[];
    experiences: PersonalExperienceRecord[];
    portfolio: PersonalPortfolioRecord[];
    achievements: PersonalAchievementRecord[];
    credentials: PersonalCredentialRecord[];
  };
  businesses: BusinessRecord[];
  pendingInvites: PendingInviteRecord[];
  ceraIdentity: {
    knowsMe: CeraProfileItemRecord[];
    dimensions: CeraDimensionRecord[];
    growthGoals: CeraGrowthGoalRecord[];
    memoryItems: CeraMemoryItemRecord[];
    indexDisputes: Array<{
      id: string;
      dimension: string;
      reason: string;
      status: string;
      createdAt: string;
    }>;
  };
  control: {
    settings: UserControlsRecord | null;
    connectedAccounts: ConnectedAccountRecord[];
    demoCreditsEnabled?: boolean;
    credits: {
      planTier: string;
      balance: number;
      monthlyAllowance: number;
    } | null;
    creditTransactions: CreditTransactionRecord[];
    supportTickets: SupportTicketRecord[];
    sessions: SessionRecord[];
  };
  storage: StorageFileRecord[];
  notifications: NotificationRecord[];
  workspace: {
    tasks: WorkTaskRecord[];
    drafts: CeraDraftRecord[];
    listings: ExploreListingRecord[];
    interests: ExploreInterestRecord[];
  };
  integrations: {
    catalog: IntegrationConnectorCatalogItem[];
    connections: IntegrationConnectionRecord[];
    executionLogs: IntegrationExecutionLogRecord[];
  };
}
