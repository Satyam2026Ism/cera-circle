import { and, desc, eq, inArray, or } from "drizzle-orm";
import {
  db,
  personalSkills,
  personalExperiences,
  personalPortfolioItems,
  personalAchievements,
  personalCredentials,
  businesses,
  businessMemberships,
  businessCredentials,
  businessPortfolioItems,
  storageFiles,
  storageFileVersions,
  ceraProfileItems,
  ceraDimensions,
  ceraGrowthGoals,
  ceraMemoryItems,
  ceraIndexDisputes,
  userControls,
  connectedAccounts,
  creditAccounts,
  creditTransactions,
  supportTickets,
  notifications,
  workTasks,
  ceraDrafts,
  exploreListings,
  exploreInterests,
  session as sessionTable,
  account as accountTable,
} from "@/db";
import { AuthenticatedContext } from "@/lib/session";
import { isAdminEmail } from "@/app/api/v1/admin/verification/route";
import { isR2Configured } from "@/lib/storage";
import { isGeminiConfigured } from "@/lib/ai/gemini";
import { loadIntegrationsForContext } from "@/lib/integrations/service";
import {
  computeBusinessCompleteness,
  computePersonalCompleteness,
} from "@/lib/utils";
import type { MePayload } from "@/types/cera";

export async function buildMePayload(
  ctx: AuthenticatedContext
): Promise<MePayload> {
  const uid = ctx.user.id;
  const profile = ctx.profile;

  const isBiz = ctx.activeContextType === "business" && Boolean(ctx.activeBusinessId);
  const bizId = ctx.activeBusinessId;

  const contextFilterProfileItems = isBiz
    ? and(
        eq(ceraProfileItems.userId, uid),
        eq(ceraProfileItems.contextType, "business"),
        eq(ceraProfileItems.businessId, bizId!)
      )
    : and(
        eq(ceraProfileItems.userId, uid),
        eq(ceraProfileItems.contextType, "personal")
      );

  const contextFilterMemory = isBiz
    ? and(
        eq(ceraMemoryItems.userId, uid),
        eq(ceraMemoryItems.contextType, "business"),
        eq(ceraMemoryItems.businessId, bizId!)
      )
    : and(
        eq(ceraMemoryItems.userId, uid),
        eq(ceraMemoryItems.contextType, "personal")
      );

  const contextFilterStorage = isBiz
    ? and(
        eq(storageFiles.contextType, "business"),
        eq(storageFiles.businessId, bizId!)
      )
    : and(
        eq(storageFiles.contextType, "personal"),
        eq(storageFiles.ownerUserId, uid)
      );

  const contextFilterNotifs = isBiz
    ? and(
        eq(notifications.userId, uid),
        eq(notifications.contextType, "business"),
        eq(notifications.businessId, bizId!)
      )
    : and(
        eq(notifications.userId, uid),
        or(
          eq(notifications.contextType, "personal"),
          eq(notifications.contextType, "onboarding")
        )
      );

  // Wave 1: Execute all independent queries in a single parallel batch
  const [
    skills,
    experiences,
    portfolio,
    achievements,
    credentials,
    ownedBusinesses,
    memberRows,
    [controls],
    connections,
    [credits],
    creditLogs,
    tickets,
    sessions,
    dimensions,
    growthGoals,
    indexDisputes,
    tasks,
    drafts,
    listings,
    interests,
    knowsMeItems,
    memoryItems,
    files,
    notifs,
    rawPendingInvites,
    integrationsSnapshot,
    authAccounts,
  ] = await Promise.all([
    db
      .select()
      .from(personalSkills)
      .where(eq(personalSkills.userId, uid))
      .orderBy(personalSkills.sortOrder, personalSkills.createdAt),
    db
      .select()
      .from(personalExperiences)
      .where(eq(personalExperiences.userId, uid))
      .orderBy(
        personalExperiences.sortOrder,
        desc(personalExperiences.createdAt)
      ),
    db
      .select()
      .from(personalPortfolioItems)
      .where(eq(personalPortfolioItems.userId, uid))
      .orderBy(desc(personalPortfolioItems.createdAt)),
    db
      .select()
      .from(personalAchievements)
      .where(eq(personalAchievements.userId, uid))
      .orderBy(desc(personalAchievements.earnedAt)),
    db
      .select()
      .from(personalCredentials)
      .where(eq(personalCredentials.userId, uid))
      .orderBy(desc(personalCredentials.createdAt)),
    db
      .select()
      .from(businesses)
      .where(eq(businesses.ownerId, uid))
      .orderBy(desc(businesses.createdAt)),
    db
      .select()
      .from(businessMemberships)
      .where(
        and(
          eq(businessMemberships.userId, uid),
          eq(businessMemberships.status, "active")
        )
      ),
    db.select().from(userControls).where(eq(userControls.userId, uid)).limit(1),
    db
      .select()
      .from(connectedAccounts)
      .where(eq(connectedAccounts.userId, uid)),
    db
      .select()
      .from(creditAccounts)
      .where(eq(creditAccounts.userId, uid))
      .limit(1),
    db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.userId, uid))
      .orderBy(desc(creditTransactions.createdAt))
      .limit(20),
    db
      .select()
      .from(supportTickets)
      .where(eq(supportTickets.userId, uid))
      .orderBy(desc(supportTickets.createdAt)),
    db
      .select({
        id: sessionTable.id,
        createdAt: sessionTable.createdAt,
        expiresAt: sessionTable.expiresAt,
        ipAddress: sessionTable.ipAddress,
        userAgent: sessionTable.userAgent,
      })
      .from(sessionTable)
      .where(eq(sessionTable.userId, uid))
      .orderBy(desc(sessionTable.createdAt)),
    db.select().from(ceraDimensions).where(eq(ceraDimensions.userId, uid)),
    db
      .select()
      .from(ceraGrowthGoals)
      .where(eq(ceraGrowthGoals.userId, uid))
      .orderBy(desc(ceraGrowthGoals.createdAt)),
    db
      .select()
      .from(ceraIndexDisputes)
      .where(eq(ceraIndexDisputes.userId, uid))
      .orderBy(desc(ceraIndexDisputes.createdAt)),
    db
      .select()
      .from(workTasks)
      .where(
        isBiz
          ? and(eq(workTasks.contextType, "business"), eq(workTasks.businessId, bizId!))
          : and(eq(workTasks.contextType, "personal"), eq(workTasks.ownerUserId, uid))
      )
      .orderBy(desc(workTasks.createdAt)),
    db
      .select()
      .from(ceraDrafts)
      .where(
        isBiz
          ? and(eq(ceraDrafts.contextType, "business"), eq(ceraDrafts.businessId, bizId!))
          : and(eq(ceraDrafts.contextType, "personal"), eq(ceraDrafts.ownerUserId, uid))
      )
      .orderBy(desc(ceraDrafts.updatedAt)),
    db
      .select()
      .from(exploreListings)
      .where(
        isBiz
          ? and(
              eq(exploreListings.contextType, "business"),
              eq(exploreListings.businessId, bizId!)
            )
          : and(
              eq(exploreListings.contextType, "personal"),
              eq(exploreListings.ownerUserId, uid)
            )
      )
      .orderBy(desc(exploreListings.createdAt)),
    db
      .select()
      .from(exploreInterests)
      .where(
        isBiz
          ? and(
              eq(exploreInterests.userId, uid),
              eq(exploreInterests.contextType, "business"),
              eq(exploreInterests.businessId, bizId!)
            )
          : and(
              eq(exploreInterests.userId, uid),
              eq(exploreInterests.contextType, "personal")
            )
      )
      .orderBy(desc(exploreInterests.createdAt)),
    db
      .select()
      .from(ceraProfileItems)
      .where(contextFilterProfileItems)
      .orderBy(desc(ceraProfileItems.updatedAt)),
    db
      .select()
      .from(ceraMemoryItems)
      .where(contextFilterMemory)
      .orderBy(desc(ceraMemoryItems.updatedAt)),
    db
      .select()
      .from(storageFiles)
      .where(contextFilterStorage)
      .orderBy(desc(storageFiles.updatedAt)),
    db
      .select()
      .from(notifications)
      .where(contextFilterNotifs)
      .orderBy(desc(notifications.createdAt))
      .limit(20),
    db
      .select({
        id: businessMemberships.id,
        businessId: businessMemberships.businessId,
        businessName: businesses.name,
        industry: businesses.industry,
        role: businessMemberships.title,
        department: businessMemberships.department,
        permissions: businessMemberships.permissions,
        inviteToken: businessMemberships.inviteToken,
        createdAt: businessMemberships.createdAt,
      })
      .from(businessMemberships)
      .innerJoin(businesses, eq(businessMemberships.businessId, businesses.id))
      .where(
        and(
          eq(businessMemberships.invitedEmail, ctx.user.email.toLowerCase()),
          eq(businessMemberships.status, "invited")
        )
      )
      .orderBy(desc(businessMemberships.createdAt)),
    loadIntegrationsForContext({
      contextType: isBiz ? "business" : "personal",
      userId: uid,
      businessId: isBiz ? bizId : null,
    }),
    db
      .select({
        providerId: accountTable.providerId,
      })
      .from(accountTable)
      .where(eq(accountTable.userId, uid)),
  ]);

  const joinedBizIds = memberRows
    .map((m) => m.businessId)
    .filter((id) => !ownedBusinesses.some((ob) => ob.id === id));

  const joinedBusinesses =
    joinedBizIds.length > 0
      ? await db
          .select()
          .from(businesses)
          .where(inArray(businesses.id, joinedBizIds))
      : [];

  const allBusinesses = [
    ...ownedBusinesses.map((b) => ({
      ...b,
      myRole: "owner" as const,
      myPermissions: [
        "full_access",
        "admin",
        "projects",
        "clients",
        "offers",
        "portfolio",
        "credentials",
      ],
    })),
    ...joinedBusinesses.map((b) => {
      const mem = memberRows.find((m) => m.businessId === b.id);
      return {
        ...b,
        myRole: mem?.role || "member",
        myPermissions: mem?.permissions || ["view_only"],
      };
    }),
  ];

  const bizIds = allBusinesses.map((b) => b.id);
  const fileIds = files.map((f) => f.id);

  // Wave 2: Dependent details for businesses and file versions in parallel
  const [allBizMembers, allBizCredentials, allBizPortfolio, fileVersions] =
    await Promise.all([
      bizIds.length > 0
        ? db
            .select()
            .from(businessMemberships)
            .where(inArray(businessMemberships.businessId, bizIds))
            .orderBy(businessMemberships.createdAt)
        : Promise.resolve([]),
      bizIds.length > 0
        ? db
            .select()
            .from(businessCredentials)
            .where(inArray(businessCredentials.businessId, bizIds))
            .orderBy(desc(businessCredentials.createdAt))
        : Promise.resolve([]),
      bizIds.length > 0
        ? db
            .select()
            .from(businessPortfolioItems)
            .where(inArray(businessPortfolioItems.businessId, bizIds))
            .orderBy(desc(businessPortfolioItems.createdAt))
        : Promise.resolve([]),
      fileIds.length > 0
        ? db
            .select()
            .from(storageFileVersions)
            .where(inArray(storageFileVersions.fileId, fileIds))
            .orderBy(desc(storageFileVersions.createdAt))
        : Promise.resolve([]),
    ]);

  const enrichedBusinesses = allBusinesses.map((b) => {
    const members = allBizMembers.filter((m) => m.businessId === b.id);
    const creds = allBizCredentials.filter((c) => c.businessId === b.id);
    const bPortfolio = allBizPortfolio.filter((p) => p.businessId === b.id);
    return {
      ...b,
      members,
      credentials: creds,
      portfolio: bPortfolio,
      completeness: computeBusinessCompleteness({
        name: b.name,
        industry: b.industry,
        location: b.location,
        shortDescription: b.shortDescription,
        logoUrl: b.logoUrl,
        serviceCategoriesCount: b.serviceCategories.length,
        credentialsCount: creds.length,
        membersCount: Math.max(1, members.length),
      }),
    };
  });

  const enrichedFiles = files.map((f) => ({
    ...f,
    versions: fileVersions.filter((v) => v.fileId === f.id),
  }));

  const personalCompleteness = computePersonalCompleteness({
    fullName: profile?.fullName || ctx.user.name,
    designation: profile?.designation,
    location: profile?.location,
    bio: profile?.bio,
    avatarUrl: profile?.avatarUrl || ctx.user.image || "",
    skillsCount: skills.length,
    experiencesCount: experiences.length,
    portfolioCount: portfolio.length,
    credentialsCount: credentials.length,
  });

  return JSON.parse(
    JSON.stringify({
      user: {
        id: ctx.user.id,
        name: ctx.user.name,
        email: ctx.user.email,
        emailVerified: ctx.user.emailVerified,
        image: ctx.user.image,
        twoFactorEnabled: Boolean(ctx.user.twoFactorEnabled),
        googleAuthLinked: authAccounts.some((a) => a.providerId === "google"),
        isAdmin: isAdminEmail(ctx.user.email),
      },
      activeContext: {
        type: ctx.activeContextType,
        businessId: ctx.activeBusinessId,
      },
      storageProvider: isR2Configured() ? "r2" : "local",
      aiProvider: isGeminiConfigured() ? "gemini" : "none",
      personal: {
        profile: profile || null,
        completeness: personalCompleteness,
        skills,
        experiences,
        portfolio,
        achievements,
        credentials,
      },
      businesses: enrichedBusinesses,
      pendingInvites: rawPendingInvites,
      ceraIdentity: {
        knowsMe: knowsMeItems,
        dimensions,
        growthGoals,
        memoryItems,
        indexDisputes,
      },
      control: {
        settings: controls || null,
        connectedAccounts: connections,
        demoCreditsEnabled: process.env.ENABLE_DEMO_CREDITS === "true",
        credits: credits || null,
        creditTransactions: creditLogs,
        supportTickets: tickets,
        sessions: sessions.map((s) => ({
          ...s,
          isCurrent: s.id === ctx.sessionId,
        })),
      },
      storage: enrichedFiles,
      notifications: notifs,
      workspace: {
        tasks,
        drafts,
        listings,
        interests,
      },
      integrations: integrationsSnapshot,
    })
  ) as MePayload;
}
