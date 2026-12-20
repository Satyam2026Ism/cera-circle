import { eq } from "drizzle-orm";
import {
  db,
  userProfiles,
  userControls,
  creditAccounts,
  creditTransactions,
  connectedAccounts,
  ceraDimensions,
  ceraProfileItems,
  ceraGrowthGoals,
  ceraMemoryItems,
  notifications,
  account as accountTable,
} from "@/db";
import {
  CERA_INTELLIGENCE_DIMENSIONS,
  CONNECTED_ACCOUNTS_CATALOG,
} from "@/lib/constants";
import { newId } from "@/lib/utils";

export async function ensureUserBootstrapped(params: {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}) {
  const existingProfile = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, params.id))
    .limit(1);

  if (existingProfile.length > 0) {
    return existingProfile[0];
  }

  // Create initial Personal Profile shell
  await db
    .insert(userProfiles)
    .values({
      userId: params.id,
      fullName: params.name || params.email.split("@")[0],
      avatarUrl: params.image || "",
      activeContextType: "personal",
      onboardingCompleted: false,
      onboardingStep: 1,
      verificationStatus: "unverified",
    })
    .onConflictDoNothing();

  // Create Control Centre defaults (private by default)
  await db
    .insert(userControls)
    .values({
      userId: params.id,
      profileVisibility: "circle_members",
      consentPersonaliseCera: true,
      consentProductUpdates: true,
      consentAiAnalysis: false,
      ceraAuthorityTakeActions: false,
      ceraAuthorityCalendar: false,
      ceraAuthorityMessages: false,
      ceraAuthorityFiles: false,
      ceraLearningPaused: false,
      preferredAiModel: "gemini",
      dataRetentionDays: 365,
      themeMode: "dark",
      language: "English",
    })
    .onConflictDoNothing();

  // Create Credit Account shell (Phase 1 allowance preview)
  await db
    .insert(creditAccounts)
    .values({
      userId: params.id,
      planTier: "free",
      balance: 2450,
      monthlyAllowance: 2500,
    })
    .onConflictDoNothing();

  await db.insert(creditTransactions).values({
    id: newId("ctx"),
    userId: params.id,
    delta: 2450,
    description: "Phase 1 starter workspace allowance (Demo credits)",
    feature: "Onboarding",
  });

  // Check if user already linked Google via Better Auth
  const authAccounts = await db
    .select()
    .from(accountTable)
    .where(eq(accountTable.userId, params.id));
  const hasGoogle = authAccounts.some((a) => a.providerId === "google");

  await db.insert(connectedAccounts).values(
    CONNECTED_ACCOUNTS_CATALOG.map((item) => {
      if (item.provider === "email") {
        return {
          id: newId("conn"),
          userId: params.id,
          provider: "email",
          category: item.category,
          accountLabel: params.email,
          status: "connected",
          scopes: ["signin", "notifications"],
        };
      }
      if (item.provider === "google" && hasGoogle) {
        return {
          id: newId("conn"),
          userId: params.id,
          provider: "google",
          category: item.category,
          accountLabel: params.email,
          status: "connected",
          scopes: ["profile", "email"],
        };
      }
      return {
        id: newId("conn"),
        userId: params.id,
        provider: item.provider,
        category: item.category,
        accountLabel: "",
        status: "disconnected",
        scopes: [],
      };
    })
  );

  // Initialize the 10 CERA Intelligence Dimensions (CI01–CI10)
  await db.insert(ceraDimensions).values(
    CERA_INTELLIGENCE_DIMENSIONS.map((dim) => ({
      id: newId("cdim"),
      userId: params.id,
      dimensionCode: dim.code,
      isEnabled: true,
      notes: "",
    }))
  );

  // Starter editable CERA Knows Me entries (clearly labelled Inferred / Pending Confirmation)
  await db.insert(ceraProfileItems).values([
    {
      id: newId("cp"),
      userId: params.id,
      contextType: "personal",
      category: "capability",
      title: "Core Strengths & Expertise",
      description: "Add your skills and portfolio items so CERA can understand what you bring to the table.",
      tags: ["Execution", "Collaboration"],
      sourceModule: "Me",
      status: "inferred",
    },
    {
      id: newId("cp"),
      userId: params.id,
      contextType: "personal",
      category: "working_style",
      title: "Preferred Working Style",
      description: "Structured milestones with clear 1-owner accountability and documented deliverables.",
      tags: ["Structured", "Outcome-oriented"],
      sourceModule: "CERA",
      status: "inferred",
    },
    {
      id: newId("cp"),
      userId: params.id,
      contextType: "personal",
      category: "preferences",
      title: "Communication & Draft Preferences",
      description: "Concise proposals and checklists; explicit approval before any external commitment.",
      tags: ["Concise", "Approval-first"],
      sourceModule: "Me",
      status: "confirmed",
    },
  ]);

  // Starter Growth Goals & Memory Context
  await db.insert(ceraGrowthGoals).values([
    {
      id: newId("goal"),
      userId: params.id,
      title: "Complete Personal & Business Identity Setup",
      progressPercent: 35,
      suggestedAction: "Add 3 core skills and upload your first portfolio item in Me → Personal.",
      strengthFocus: "Profile Credibility",
      status: "active",
    },
    {
      id: newId("goal"),
      userId: params.id,
      title: "Organise Authoritative File Versions in My Storage",
      progressPercent: 20,
      suggestedAction: "Upload a template or document and lock v1.0 as Approved.",
      strengthFocus: "Version Governance",
      status: "active",
    },
  ]);

  await db.insert(ceraMemoryItems).values([
    {
      id: newId("mem"),
      userId: params.id,
      contextType: "personal",
      title: "Workspace Isolation Policy",
      content: "Keep Personal files, notes, and profile preferences strictly separated from Business workspaces.",
      category: "Privacy & Boundary",
      sourceLabel: "Me → CERA Identity",
      isActive: true,
    },
  ]);

  await db.insert(notifications).values({
    id: newId("notif"),
    userId: params.id,
    contextType: "personal",
    title: "Welcome to CERA Circle",
    body: "Complete your Me profile, upload portfolio samples, or explore a sample workspace.",
    category: "onboarding",
    isRead: false,
  });

  const [created] = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, params.id))
    .limit(1);

  return created;
}
