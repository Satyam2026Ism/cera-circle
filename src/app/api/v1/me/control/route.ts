import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import {
  account,
  businessMemberships,
  ceraDimensions,
  ceraDrafts,
  ceraIndexDisputes,
  db,
  exploreInterests,
  exploreListings,
  notifications,
  twoFactor,
  user as userTable,
  userControls,
  connectedAccounts,
  creditAccounts,
  creditTransactions,
  supportTickets,
  session as sessionTable,
  userProfiles,
  personalSkills,
  personalExperiences,
  personalPortfolioItems,
  personalCredentials,
  businesses,
  ceraProfileItems,
  ceraMemoryItems,
  ceraGrowthGoals,
  storageFiles,
  workTasks,
} from "@/db";
import { getAuthenticatedContext } from "@/lib/session";
import { newId } from "@/lib/utils";

const PatchControlsSchema = z.object({
  profileVisibility: z
    .enum(["public", "circle_members", "connections", "private"])
    .optional(),
  consentPersonaliseCera: z.boolean().optional(),
  consentProductUpdates: z.boolean().optional(),
  consentAiAnalysis: z.boolean().optional(),
  ceraAuthorityTakeActions: z.boolean().optional(),
  ceraAuthorityCalendar: z.boolean().optional(),
  ceraAuthorityMessages: z.boolean().optional(),
  ceraAuthorityFiles: z.boolean().optional(),
  ceraLearningPaused: z.boolean().optional(),
  preferredAiModel: z.enum(["gemini", "openai", "claude"]).optional(),
  dataRetentionDays: z.number().int().min(30).max(3650).optional(),
  themeMode: z.enum(["dark", "light"]).optional(),
  language: z.string().max(40).optional(),
});

const PostControlActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_connection"),
    provider: z.string(),
    status: z.enum(["connected", "verified", "disconnected"]),
    accountLabel: z.string().max(180).default(""),
  }),
  z.object({
    action: z.literal("switch_plan_preview"),
    planTier: z.enum(["free", "individual", "professional", "cera_pro", "business"]),
  }),
  z.object({
    action: z.literal("demo_topup"),
    amount: z.number().int().min(100).max(10000),
  }),
  z.object({
    action: z.literal("create_ticket"),
    ticketType: z.enum(["help", "dispute", "data_export", "data_delete"]),
    subject: z.string().min(2).max(160),
    details: z.string().max(1000).default(""),
  }),
  z.object({
    action: z.literal("revoke_session"),
    sessionId: z.string(),
  }),
  z.object({
    action: z.literal("revoke_other_sessions"),
  }),
  z.object({
    action: z.literal("export_data"),
  }),
  z.object({
    action: z.literal("delete_my_account"),
    confirmText: z.literal("DELETE"),
  }),
]);

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = PatchControlsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid control settings", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  await db
    .update(userControls)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(userControls.userId, ctx.user.id));

  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = PostControlActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid control action", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const uid = ctx.user.id;

  switch (d.action) {
    case "update_connection": {
      // Manual channel saves never self-grant "verified" status; only real OAuth/OTP grants verified.
      const safeStatus =
        d.status === "disconnected" ? "disconnected" : "connected";
      const existing = await db
        .select()
        .from(connectedAccounts)
        .where(
          and(
            eq(connectedAccounts.userId, uid),
            eq(connectedAccounts.provider, d.provider)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        await db
          .update(connectedAccounts)
          .set({
            status: safeStatus,
            accountLabel: safeStatus === "disconnected" ? "" : d.accountLabel,
            updatedAt: new Date(),
          })
          .where(eq(connectedAccounts.id, existing[0].id));
      } else {
        await db.insert(connectedAccounts).values({
          id: newId("conn"),
          userId: uid,
          provider: d.provider,
          category: "identity",
          accountLabel: safeStatus === "disconnected" ? "" : d.accountLabel,
          status: safeStatus,
          scopes: [],
        });
      }
      return NextResponse.json({ ok: true });
    }
    case "switch_plan_preview": {
      if (process.env.ENABLE_DEMO_CREDITS !== "true") {
        return NextResponse.json(
          { error: "Plan preview switching is disabled in production." },
          { status: 403 }
        );
      }
      const allowanceMap: Record<string, number> = {
        free: 2500,
        individual: 5000,
        professional: 12000,
        cera_pro: 25000,
        business: 50000,
      };
      await db
        .update(creditAccounts)
        .set({
          planTier: d.planTier,
          monthlyAllowance: allowanceMap[d.planTier] || 2500,
          updatedAt: new Date(),
        })
        .where(eq(creditAccounts.userId, uid));
      return NextResponse.json({ ok: true });
    }
    case "demo_topup": {
      if (process.env.ENABLE_DEMO_CREDITS !== "true") {
        return NextResponse.json(
          { error: "Demo credit top-ups are disabled in production." },
          { status: 403 }
        );
      }
      const [acct] = await db
        .select()
        .from(creditAccounts)
        .where(eq(creditAccounts.userId, uid))
        .limit(1);
      const current = acct?.balance || 0;
      await db
        .update(creditAccounts)
        .set({ balance: current + d.amount, updatedAt: new Date() })
        .where(eq(creditAccounts.userId, uid));
      await db.insert(creditTransactions).values({
        id: newId("ctx"),
        userId: uid,
        delta: d.amount,
        description: `Demo credit preview top-up (+${d.amount})`,
        feature: "Control → Credits",
      });
      return NextResponse.json({ ok: true, balance: current + d.amount });
    }
    case "create_ticket": {
      const id = newId("tkt");
      await db.insert(supportTickets).values({
        id,
        userId: uid,
        ticketType: d.ticketType,
        subject: d.subject.trim(),
        details: d.details.trim(),
        status: "open",
      });
      return NextResponse.json({ ok: true, id });
    }
    case "revoke_session": {
      if (d.sessionId === ctx.sessionId) {
        return NextResponse.json(
          { error: "Use Sign Out to end your current session" },
          { status: 400 }
        );
      }
      await db
        .delete(sessionTable)
        .where(
          and(eq(sessionTable.id, d.sessionId), eq(sessionTable.userId, uid))
        );
      return NextResponse.json({ ok: true });
    }
    case "revoke_other_sessions": {
      await db
        .delete(sessionTable)
        .where(
          and(
            eq(sessionTable.userId, uid),
            ne(sessionTable.id, ctx.sessionId)
          )
        );
      return NextResponse.json({ ok: true });
    }
    case "export_data": {
      const [
        [profile],
        skills,
        experiences,
        portfolio,
        credentials,
        ownedBiz,
        knowsMe,
        memories,
        goals,
        files,
        [controls],
      ] = await Promise.all([
        db.select().from(userProfiles).where(eq(userProfiles.userId, uid)).limit(1),
        db.select().from(personalSkills).where(eq(personalSkills.userId, uid)),
        db.select().from(personalExperiences).where(eq(personalExperiences.userId, uid)),
        db.select().from(personalPortfolioItems).where(eq(personalPortfolioItems.userId, uid)),
        db.select().from(personalCredentials).where(eq(personalCredentials.userId, uid)),
        db.select().from(businesses).where(eq(businesses.ownerId, uid)),
        db.select().from(ceraProfileItems).where(eq(ceraProfileItems.userId, uid)),
        db.select().from(ceraMemoryItems).where(eq(ceraMemoryItems.userId, uid)),
        db.select().from(ceraGrowthGoals).where(eq(ceraGrowthGoals.userId, uid)),
        db.select().from(storageFiles).where(eq(storageFiles.ownerUserId, uid)),
        db.select().from(userControls).where(eq(userControls.userId, uid)).limit(1),
      ]);

      return NextResponse.json({
        exportedAt: new Date().toISOString(),
        account: {
          id: ctx.user.id,
          name: ctx.user.name,
          email: ctx.user.email,
        },
        personal: {
          profile,
          skills,
          experiences,
          portfolio,
          credentials,
        },
        businesses: ownedBiz,
        ceraIdentity: {
          knowsMe,
          memories,
          goals,
        },
        storageMetadata: files,
        controls,
      });
    }

    case "delete_my_account": {
      const uid = ctx.user.id;

      await Promise.all([
        db.delete(userProfiles).where(eq(userProfiles.userId, uid)),
        db.delete(personalSkills).where(eq(personalSkills.userId, uid)),
        db.delete(personalExperiences).where(eq(personalExperiences.userId, uid)),
        db.delete(personalPortfolioItems).where(eq(personalPortfolioItems.userId, uid)),
        db.delete(personalCredentials).where(eq(personalCredentials.userId, uid)),
        db
          .delete(ceraProfileItems)
          .where(and(eq(ceraProfileItems.userId, uid), eq(ceraProfileItems.contextType, "personal"))),
        db
          .delete(ceraMemoryItems)
          .where(and(eq(ceraMemoryItems.userId, uid), eq(ceraMemoryItems.contextType, "personal"))),
        db.delete(ceraGrowthGoals).where(eq(ceraGrowthGoals.userId, uid)),
        db.delete(ceraDimensions).where(eq(ceraDimensions.userId, uid)),
        db
          .delete(ceraIndexDisputes)
          .where(and(eq(ceraIndexDisputes.userId, uid), eq(ceraIndexDisputes.contextType, "personal"))),
        db
          .delete(storageFiles)
          .where(and(eq(storageFiles.ownerUserId, uid), eq(storageFiles.contextType, "personal"))),
        db
          .delete(workTasks)
          .where(and(eq(workTasks.ownerUserId, uid), eq(workTasks.contextType, "personal"))),
        db
          .delete(ceraDrafts)
          .where(and(eq(ceraDrafts.ownerUserId, uid), eq(ceraDrafts.contextType, "personal"))),
        db
          .delete(exploreListings)
          .where(and(eq(exploreListings.ownerUserId, uid), eq(exploreListings.contextType, "personal"))),
        db
          .delete(exploreInterests)
          .where(and(eq(exploreInterests.userId, uid), eq(exploreInterests.contextType, "personal"))),
        db
          .delete(notifications)
          .where(and(eq(notifications.userId, uid), eq(notifications.contextType, "personal"))),
        db.delete(connectedAccounts).where(eq(connectedAccounts.userId, uid)),
        db.delete(supportTickets).where(eq(supportTickets.userId, uid)),
        db.delete(userControls).where(eq(userControls.userId, uid)),
        db
          .update(businessMemberships)
          .set({ status: "revoked", userId: null })
          .where(and(eq(businessMemberships.userId, uid), ne(businessMemberships.role, "owner"))),
      ]);

      await Promise.all([
        db.delete(sessionTable).where(eq(sessionTable.userId, uid)),
        db.delete(account).where(eq(account.userId, uid)),
        db.delete(twoFactor).where(eq(twoFactor.userId, uid)),
      ]);

      await db
        .update(userTable)
        .set({
          name: "Deleted User",
          email: `deleted-${uid}@deleted.cera.local`,
          emailVerified: false,
          image: null,
          twoFactorEnabled: false,
          updatedAt: new Date(),
        })
        .where(eq(userTable.id, uid));

      return NextResponse.json({ deleted: true });
    }
  }
}
