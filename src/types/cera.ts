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
  professionalRoles?: string[];
  workingStyle?: string;
  availabilityLabel?: string;
  pricingModel?: string;
  ecosystemPrefs?: Record<string, boolean>;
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

export interface BusinessRoleRecord {
  id: string;
  businessId: string;
  departmentId: string;
  title: string;
  responsibilities: string;
  skillsJson: string[];
  assignedMemberId: string | null;
}

export interface BusinessDepartmentRecord {
  id: string;
  businessId: string;
  name: string;
  description: string;
  bannerUrl: string;
  sortOrder: number;
  isApproved: boolean;
  roles: BusinessRoleRecord[];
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
  departments: BusinessDepartmentRecord[];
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
  projectId: string | null;
  workstream: string;
  phaseName: string;
  title: string;
  description: string;
  expectedResult: string;
  deadline: string;
  executionMethod: "do_myself" | "assign_team" | "use_tool" | "ask_cera" | "source_externally";
  status: "today" | "upcoming" | "overdue" | "completed";
  approvalStatus: "none" | "pending_approval" | "approved" | "rejected";
  projectName: string;
  deliverablesJson: Array<{ id: string; label: string; done: boolean }>;
  attachmentsJson: Array<{ id: string; name: string; url: string; mimeType?: string }>;
  assignedToName: string;
  fitScore: number;
  submissionStage: string;
  scheduledTime: string;
  isUrgent: boolean;
  isOnGround: boolean;
}

export interface WorkOpportunityRecord {
  id: string;
  contextType: "personal" | "business";
  businessId: string | null;
  clientName: string;
  title: string;
  eventType: string;
  tentativeDate: string;
  location: string;
  summary: string;
  deliverablesJson: string[];
  internalOwnerName: string;
  aiEvaluationJson: {
    probableScope: string[];
    recommendation: string;
    nextSteps: string[];
  } | null;
  status: string;
  isSampleDemo: boolean;
  createdAt: string;
}

export interface ProjectBriefRecord {
  id: string;
  opportunityId: string | null;
  title: string;
  clientName: string;
  objective: string;
  deliverablesJson: string[];
  audience: string;
  venueNeeds: string;
  constraintsJson: string[];
  timelineJson: Array<{ phase: string; window: string }>;
  stakeholdersJson: Array<{ side: string; summary: string }>;
  rawInputsJson: {
    callTranscript?: string;
    callDuration?: string;
    notes?: string;
    attachments?: Array<{ name: string; size?: string; url?: string }>;
  };
  clarificationsJson: Array<{ question: string; answer: string }>;
  versionLabel: string;
  status: string;
  isSampleDemo: boolean;
  createdAt: string;
}

export interface TaskSubmissionRecord {
  id: string;
  projectId: string;
  taskId: string;
  authorName: string;
  authorRole: string;
  stage: string;
  title: string;
  comment: string;
  conceptBoardsJson: Array<{ id: string; label: string; imageUrl: string; caption: string }>;
  createdAt: string;
}

export interface VendorQuotationRecord {
  id: string;
  rfqId: string;
  vendorName: string;
  rating: string;
  reviewsCount: number;
  verifiedSample: boolean;
  totalQuoteLabel: string;
  totalQuoteNumeric: number;
  scopeCoverage: string;
  deliveryTimeline: string;
  commercialTerms: string;
  warrantySupport: string;
  isShortlisted: boolean;
  isSelected: boolean;
}

export interface WorkOrderRecord {
  id: string;
  rfqId: string | null;
  projectId: string | null;
  quotationId: string | null;
  orderNumber: string;
  vendorName: string;
  scopeSummary: string;
  amountLabel: string;
  deliveryDeadline: string;
  status: string;
  vendorProgressNotes: string;
  vendorUploadsJson: Array<{ id: string; name: string; url: string; uploadedAt: string }>;
  createdAt: string;
}

export interface VendorRfqRecord {
  id: string;
  projectId: string | null;
  title: string;
  clientLabel: string;
  requirementsJson: string[];
  eventDates: string;
  venue: string;
  estimatedPax: string;
  status: string;
  isSampleDemo: boolean;
  quotations: VendorQuotationRecord[];
  workOrders: WorkOrderRecord[];
  createdAt: string;
}

export interface ProjectClosureRecord {
  id: string;
  projectId: string;
  deliverablesChecklistJson: Array<{ label: string; done: boolean }>;
  pendingConfirmationsJson: Array<{ label: string; status: string }>;
  vendorClosureJson: Array<{ label: string; done: boolean }>;
  clientSignOffStatus: string;
  outcomesJson: string[];
  wentWellJson: string[];
  lessonsLearnedJson: string[];
  teamFeedbackQuote: string;
  recommendationsJson: string[];
  workflowUpdatesJson: string[];
  nextActionsJson: Array<{ label: string; status: "done" | "next" }>;
  closedAt: string | null;
}

export interface WorkProjectRecord {
  id: string;
  contextType: "personal" | "business";
  businessId: string | null;
  briefId: string | null;
  name: string;
  clientName: string;
  ownerName: string;
  teamLabel: string;
  timelineLabel: string;
  location: string;
  healthStatus: string;
  progressPercent: number;
  phasesJson: Array<{
    code: string;
    name: string;
    window: string;
    status: string;
    taskCount: number;
    ownerCount: number;
  }>;
  workstreamsJson: Array<{
    name: string;
    subtitle: string;
    status: string;
    progressPercent: number;
  }>;
  executionMode: string;
  clientPortalToken: string;
  vendorPortalToken: string;
  liveOpsUpdatesJson: Array<{
    id: string;
    message: string;
    timestamp: string;
    visibleToClient: boolean;
    kind: string;
  }>;
  isSampleDemo: boolean;
  submissions: TaskSubmissionRecord[];
  closure: ProjectClosureRecord | null;
  createdAt: string;
}

export interface CircleCommentRecord {
  id: string;
  postId: string;
  parentCommentId: string | null;
  authorUserId: string;
  authorName: string;
  authorRoleLabel: string;
  content: string;
  likesCount: number;
  createdAt: string;
}

export interface CirclePostRecord {
  id: string;
  authorUserId: string;
  authorName: string;
  authorHandle: string;
  authorRoleLabel: string;
  authorAvatarUrl: string;
  isVerifiedAuthor: boolean;
  category: string;
  tag: string;
  title: string;
  content: string;
  hashtagsJson: string[];
  mediaJson: Array<{ id: string; url: string; caption?: string }>;
  linkedProjectId: string | null;
  circleGroupId?: string | null;
  crossPostGlobal?: boolean;
  likedByUserIds: string[];
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  isSampleDemo: boolean;
  comments: CircleCommentRecord[];
  createdAt: string;
}

export interface CircleConnectionRecord {
  id: string;
  targetKey: string;
  targetType: string;
  targetName: string;
  targetSubtitle: string;
  status: string;
  createdAt: string;
}

export interface IntegrationConnectorCatalogItem {
  providerKey:
    | "gmail"
    | "slack"
    | "youtube"
    | "tally"
    | "whatsapp"
    | "instagram"
    | "linkedin"
    | "x"
    | "facebook"
    | "crm";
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
    opportunities: WorkOpportunityRecord[];
    briefs: ProjectBriefRecord[];
    projects: WorkProjectRecord[];
    rfqs: VendorRfqRecord[];
  };
  circle: {
    posts: CirclePostRecord[];
    connections: CircleConnectionRecord[];
    discoveredProfiles?: Array<{
      userId: string;
      fullName: string;
      designation: string;
      industry: string;
      selectedIndustries: string[];
      location: string;
      skills: string[];
      verificationStatus: string;
    }>;
    discoveredBusinesses?: Array<{
      id: string;
      name: string;
      slug: string;
      industry: string;
      location: string;
      shortDescription: string;
      verificationStatus: string;
    }>;
    discoveredListings?: Array<{
      id: string;
      ecosystemId: string;
      contributionType: string;
      title: string;
      category: string;
      summary: string;
      pricingLabel: string;
      serviceArea: string;
    }>;
  };
  integrations: {
    catalog: IntegrationConnectorCatalogItem[];
    connections: IntegrationConnectionRecord[];
    executionLogs: IntegrationExecutionLogRecord[];
  };
}

// ============================================================
// Full Community Experience (Pulse, SOS, Circles, Arena, Meetups)
// ============================================================

export interface CommunityPreferencesRecord {
  userId: string;
  goalsJson: string[];
  interestsJson: string[];
  city: string;
  onboardingDone: boolean;
}

export interface CircleSosReplyRecord {
  id: string;
  sosId: string;
  authorUserId: string;
  authorName: string;
  authorRole: string;
  message: string;
  isPrivate: boolean;
  createdAt: string;
}

export interface CircleSosRecord {
  id: string;
  authorUserId: string;
  authorName: string;
  authorAvatarUrl: string;
  categoryLabel: string;
  title: string;
  description: string;
  city: string;
  area: string;
  timeWindow: string;
  industry: string;
  mediaUrl: string;
  radiusScope: string;
  privateRepliesOnly: boolean;
  status: string;
  isSampleDemo: boolean;
  replies: CircleSosReplyRecord[];
  createdAt: string;
}

export interface CircleGroupResourceRecord {
  id: string;
  groupId: string;
  fileName: string;
  fileType: string;
  fileSize: string;
  downloadUrl: string;
  subGroup: string;
  membersOnly: boolean;
  uploadedByName: string;
  createdAt: string;
}

export interface CircleGroupRecord {
  id: string;
  name: string;
  slug: string;
  industry: string;
  city: string;
  visibility: string;
  description: string;
  hostName: string;
  hostUserId: string;
  hostAvatarUrl: string;
  coverUrl: string;
  memberCount: number;
  ritualsJson: Array<{ title: string; cadence: string; imageUrl?: string }>;
  rules: string;
  subGroupsJson: Array<{ name: string; imageUrl?: string; memberCount?: number }>;
  approvalRequired: boolean;
  discussionsEnabled: boolean;
  resourcesEnabled: boolean;
  accentColor: string;
  inviteCode: string;
  inviteAutoApprove: boolean;
  isAiDrafted: boolean;
  isSampleDemo: boolean;
  myStatus: "joined" | "pending" | null;
  myRole: string | null;
  pendingCount?: number;
  resources: CircleGroupResourceRecord[];
  createdAt: string;
}

export interface CircleGroupMemberItem {
  id: string;
  groupId: string;
  userId: string;
  name: string;
  email: string;
  designation: string;
  location: string;
  avatarUrl: string;
  role: string;
  status: string;
  joinedAt: string;
}

export interface CircleGroupInviteItem {
  id: string;
  groupId: string;
  invitedEmail: string;
  role: string;
  inviteToken: string;
  status: string;
  invitedByName: string;
  createdAt: string;
}

export interface CommunitySpacePayload {
  group: CircleGroupRecord;
  canViewContent: boolean;
  canManage: boolean;
  isOwner: boolean;
  inviteValid: boolean;
  posts: CirclePostRecord[];
  sosRequests: CircleSosRecord[];
  arenaChallenges: ArenaChallengeRecord[];
  meetups: CircleMeetupRecord[];
  polls: CirclePollRecord[];
  members: CircleGroupMemberItem[];
  pendingRequests: CircleGroupMemberItem[];
  invites: CircleGroupInviteItem[];
  unreadMessagesCount: number;
  messageThreads: CircleMessageThreadSummary[];
}

export interface ArenaEntryRecord {
  id: string;
  challengeId: string;
  authorUserId: string;
  authorName: string;
  authorAvatarUrl: string;
  title: string;
  summary: string;
  portfolioUrl: string;
  mediaUrl: string;
  score: number | null;
  status: string;
  timelineJson: Array<{ label: string; date: string; done: boolean }>;
  juryNote: string;
  isSampleDemo: boolean;
  createdAt: string;
}

export interface ArenaChallengeRecord {
  id: string;
  circleGroupId: string | null;
  type: string;
  badgeLabel: string;
  title: string;
  subtitle: string;
  orgName: string;
  prizeLabel: string;
  deadlineLabel: string;
  city: string;
  industry: string;
  coverUrl: string;
  deliverablesJson: string[];
  eligibility: string;
  evaluationMode: string;
  ipTerms: string;
  totalEntriesCount: number;
  linkedProjectId: string | null;
  linkedRfqId: string | null;
  status: string;
  isSampleDemo: boolean;
  entries: ArenaEntryRecord[];
  linkedProject: {
    id: string;
    name: string;
    ownerName: string;
    progressPercent: number;
    healthStatus: string;
    awardedVendor: string | null;
    milestones: Array<{ label: string; status: string }>;
  } | null;
  linkedQuotes: Array<{
    id: string;
    vendorName: string;
    totalQuoteLabel: string;
    deliveryTimeline: string;
    scopeCoverage: string;
    commercialTerms: string;
    isShortlisted: boolean;
    isSelected: boolean;
  }>;
  createdAt: string;
}

export interface CircleMeetupRsvpRecord {
  id: string;
  meetupId: string;
  userId: string;
  attendeeName: string;
  attendeeRole: string;
  passCode: string;
  status: string;
  checkedInAt: string | null;
  createdAt: string;
}

export interface CircleMeetupRecord {
  id: string;
  circleGroupId: string | null;
  kind: string;
  title: string;
  description: string;
  hostName: string;
  hostUserId: string;
  dateLabel: string;
  startIso: string;
  endIso: string;
  locationLabel: string;
  city: string;
  industry: string;
  coverUrl: string;
  capacity: number;
  registeredCount: number;
  checkedInCount: number;
  waitlistCount: number;
  priceLabel: string;
  waitlistEnabled: boolean;
  coHostName: string;
  runOfShowJson: Array<{ id: string; label: string; status: "complete" | "live" | "upcoming" }>;
  status: string;
  isSampleDemo: boolean;
  myRsvp: CircleMeetupRsvpRecord | null;
  attendees: CircleMeetupRsvpRecord[];
  createdAt: string;
}

export interface CirclePollRecord {
  id: string;
  circleGroupId: string | null;
  orgLabel: string;
  question: string;
  optionsJson: Array<{ id: string; label: string; votes: number }>;
  myVoteOptionId: string | null;
  totalVotes: number;
  suggestedTitle: string;
  suggestedSeats: number;
  preferredTime: string;
  status: string;
  isSampleDemo: boolean;
  createdAt: string;
}

export interface CircleMessageRecord {
  id: string;
  senderUserId: string;
  senderName: string;
  senderAvatarUrl: string;
  recipientUserId: string;
  recipientName: string;
  content: string;
  readAt: string | null;
  createdAt: string;
}

export interface CircleMessageThreadSummary {
  peerUserId: string;
  peerName: string;
  peerAvatarUrl: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface CommunityHubPayload {
  preferences: CommunityPreferencesRecord;
  sosRequests: CircleSosRecord[];
  circles: CircleGroupRecord[];
  arenaChallenges: ArenaChallengeRecord[];
  meetups: CircleMeetupRecord[];
  polls: CirclePollRecord[];
  unreadMessagesCount: number;
  messageThreads: CircleMessageThreadSummary[];
  membersDirectory: Array<{
    userId: string;
    name: string;
    designation: string;
    industry: string;
    location: string;
    avatarUrl: string;
    skills: string[];
    mutualConnections: number;
    sharedCircles: number;
  }>;
  partnerBusinesses: Array<{
    id: string;
    name: string;
    industry: string;
    location: string;
    logoUrl: string;
    coverUrl: string;
    shortDescription: string;
    serviceCategories: string[];
    featured: boolean;
  }>;
}
