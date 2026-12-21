import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, ne } from "drizzle-orm";
import { z } from "zod";
import {
  businesses,
  ceraMemoryItems,
  ceraProfileItems,
  creditAccounts,
  creditTransactions,
  db,
  userControls,
  workTasks,
} from "@/db";
import { checkBusinessAccess, getAuthenticatedContext } from "@/lib/session";
import { CERA_STARTER_GOALS } from "@/lib/constants";
import { newId } from "@/lib/utils";
import {
  CERA_DEFAULT_GEMINI_MODEL,
  isGeminiConfigured,
  runAiDraftFill,
  runAskCera,
  runExploreListingAssist,
  runWorkTaskAiPlan,
  type CeraPromptContext,
} from "@/lib/ai/gemini";

export const maxDuration = 60;

const AiRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ask_cera"),
    prompt: z.string().min(2).max(1800),
    previousInteractionId: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("draft_fill"),
    goalId: z.enum([
      "start_project",
      "develop_idea",
      "prepare_proposal",
      "task_breakdown",
      "vendor_enquiry",
      "sop_checklist",
    ]),
    hint: z.string().max(600).default(""),
  }),
  z.object({
    action: z.literal("plan_task"),
    taskId: z.string().min(1),
  }),
  z.object({
    action: z.literal("listing_assist"),
    ecosystemName: z.string().max(80).default("Explore"),
    contributionType: z.string().max(80).default("Offering"),
    title: z.string().max(140).default(""),
    category: z.string().max(80).default(""),
    serviceArea: z.string().max(120).default("India"),
    hint: z.string().max(400).default(""),
  }),
]);

const CREDIT_COSTS = {
  ask_cera: 5,
  draft_fill: 8,
  plan_task: 6,
  listing_assist: 4,
} as const;

async function loadScopedPromptContext(
  uid: string,
  contextType: "personal" | "business",
  businessId: string | null,
  profile: { fullName: string; designation: string; industry: string; location: string }
): Promise<{
  promptContext: CeraPromptContext;
  preferredAiModel: string;
}> {
  const isBiz = contextType === "business" && Boolean(businessId);

  const [[controls], [biz], knowsMe, memoryItems, openTasks] =
    await Promise.all([
      db
        .select()
        .from(userControls)
        .where(eq(userControls.userId, uid))
        .limit(1),
      isBiz
        ? db
            .select()
            .from(businesses)
            .where(eq(businesses.id, businessId!))
            .limit(1)
        : Promise.resolve([undefined]),
      db
        .select({
          category: ceraProfileItems.category,
          title: ceraProfileItems.title,
          description: ceraProfileItems.description,
        })
        .from(ceraProfileItems)
        .where(
          and(
            isBiz
              ? and(
                  eq(ceraProfileItems.userId, uid),
                  eq(ceraProfileItems.contextType, "business"),
                  eq(ceraProfileItems.businessId, businessId!)
                )
              : and(
                  eq(ceraProfileItems.userId, uid),
                  eq(ceraProfileItems.contextType, "personal")
                ),
            ne(ceraProfileItems.status, "rejected")
          )
        )
        .orderBy(desc(ceraProfileItems.updatedAt))
        .limit(6),
      db
        .select({
          title: ceraMemoryItems.title,
          content: ceraMemoryItems.content,
        })
        .from(ceraMemoryItems)
        .where(
          and(
            isBiz
              ? and(
                  eq(ceraMemoryItems.userId, uid),
                  eq(ceraMemoryItems.contextType, "business"),
                  eq(ceraMemoryItems.businessId, businessId!)
                )
              : and(
                  eq(ceraMemoryItems.userId, uid),
                  eq(ceraMemoryItems.contextType, "personal")
                ),
            eq(ceraMemoryItems.isActive, true)
          )
        )
        .orderBy(desc(ceraMemoryItems.updatedAt))
        .limit(5),
      db
        .select({
          title: workTasks.title,
          projectName: workTasks.projectName,
          executionMethod: workTasks.executionMethod,
        })
        .from(workTasks)
        .where(
          isBiz
            ? and(
                eq(workTasks.contextType, "business"),
                eq(workTasks.businessId, businessId!)
              )
            : and(
                eq(workTasks.contextType, "personal"),
                eq(workTasks.ownerUserId, uid)
              )
        )
        .orderBy(desc(workTasks.createdAt))
        .limit(5),
    ]);

  return {
    preferredAiModel: controls?.preferredAiModel || "gemini",
    promptContext: {
      contextType: isBiz ? "business" : "personal",
      workspaceName: isBiz && biz ? biz.name : profile.fullName || "Personal",
      userRoleOrDesignation:
        isBiz && biz ? biz.companyType : profile.designation,
      industry: isBiz && biz ? biz.industry : profile.industry,
      location: isBiz && biz ? biz.location : profile.location,
      ceraLearningPaused: Boolean(controls?.ceraLearningPaused),
      takeActionsAllowed: Boolean(controls?.ceraAuthorityTakeActions),
      knowsMe: knowsMe.map((k) => ({
        category: k.category,
        content: k.description ? `${k.title}: ${k.description}` : k.title,
      })),
      memoryItems,
      openTasks,
    },
  };
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured on the server." },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = AiRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid AI request", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const uid = ctx.user.id;
  const contextType =
    ctx.activeContextType === "business" && ctx.activeBusinessId
      ? "business"
      : "personal";
  const businessId = contextType === "business" ? ctx.activeBusinessId : null;

  if (contextType === "business" && businessId) {
    const access = await checkBusinessAccess(uid, businessId);
    if (!access.allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const d = parsed.data;
  const creditCost = CREDIT_COSTS[d.action];

  // Check available credits before calling paid Gemini API
  const [creditAcct] = await db
    .select()
    .from(creditAccounts)
    .where(eq(creditAccounts.userId, uid))
    .limit(1);

  if (creditAcct && creditAcct.balance < creditCost) {
    return NextResponse.json(
      {
        error: `Insufficient CERA credits (${creditAcct.balance} remaining, ${creditCost} required).`,
      },
      { status: 402 }
    );
  }

  const { promptContext, preferredAiModel } = await loadScopedPromptContext(
    uid,
    contextType,
    businessId,
    ctx.profile
  );

  try {
    let payload: Record<string, unknown>;
    let txDesc: string;
    let totalTokens = 0;

    if (d.action === "ask_cera") {
      const result = await runAskCera({
        prompt: d.prompt,
        context: promptContext,
        previousInteractionId: d.previousInteractionId,
      });
      totalTokens = result.usage.totalTokens;
      payload = { ok: true, result };
      txDesc = `Ask CERA (${totalTokens} tokens)`;
    } else if (d.action === "draft_fill") {
      const goal = CERA_STARTER_GOALS.find((g) => g.id === d.goalId);
      if (!goal) {
        return NextResponse.json({ error: "Unknown goal template" }, { status: 400 });
      }
      const result = await runAiDraftFill({
        goalId: goal.id,
        goalTitle: goal.title,
        fields: goal.fields,
        hint: d.hint,
        context: promptContext,
      });
      totalTokens = result.usage.totalTokens;
      payload = { ok: true, result };
      txDesc = `AI Draft Fill: ${goal.title} (${totalTokens} tokens)`;
    } else if (d.action === "listing_assist") {
      const result = await runExploreListingAssist({
        ecosystemName: d.ecosystemName,
        contributionType: d.contributionType,
        title: d.title,
        category: d.category,
        serviceArea: d.serviceArea,
        hint: d.hint,
        context: promptContext,
      });
      totalTokens = result.usage.totalTokens;
      payload = { ok: true, result };
      txDesc = `Explore Listing Assist (${totalTokens} tokens)`;
    } else {
      const [task] = await db
        .select()
        .from(workTasks)
        .where(
          and(
            eq(workTasks.id, d.taskId),
            contextType === "business" && businessId
              ? and(
                  eq(workTasks.contextType, "business"),
                  eq(workTasks.businessId, businessId)
                )
              : and(
                  eq(workTasks.contextType, "personal"),
                  eq(workTasks.ownerUserId, uid)
                )
          )
        )
        .limit(1);

      if (!task) {
        return NextResponse.json(
          { error: "Task not found in active workspace" },
          { status: 404 }
        );
      }

      const result = await runWorkTaskAiPlan({
        taskTitle: task.title,
        expectedResult: task.expectedResult,
        projectName: task.projectName,
        deadline: task.deadline,
        context: promptContext,
      });
      totalTokens = result.usage.totalTokens;
      payload = { ok: true, result };
      txDesc = `Work AI Plan: ${task.title.slice(0, 40)} (${totalTokens} tokens)`;
    }

    let nextBalance = creditAcct?.balance ?? 2450;
    if (creditAcct) {
      nextBalance = Math.max(0, creditAcct.balance - creditCost);
      await Promise.all([
        db
          .update(creditAccounts)
          .set({ balance: nextBalance, updatedAt: new Date() })
          .where(eq(creditAccounts.userId, uid)),
        db.insert(creditTransactions).values({
          id: newId("tx"),
          userId: uid,
          delta: -creditCost,
          description: txDesc,
          feature: `CERA AI (${CERA_DEFAULT_GEMINI_MODEL})`,
        }),
      ]);
    }

    return NextResponse.json({
      ...payload,
      model: CERA_DEFAULT_GEMINI_MODEL,
      engineNote:
        preferredAiModel !== "gemini"
          ? `Using Google Gemini (${CERA_DEFAULT_GEMINI_MODEL}) while ${preferredAiModel.toUpperCase()} keys are pending.`
          : `Powered by Google Gemini (${CERA_DEFAULT_GEMINI_MODEL})`,
      creditsUsed: creditCost,
      remainingCredits: nextBalance,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gemini request failed. Please try again.",
      },
      { status: 500 }
    );
  }
}
