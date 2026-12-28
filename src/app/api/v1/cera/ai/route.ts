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
  fetchWebsiteSnippet,
  isGeminiConfigured,
  runAiDraftFill,
  runAskCera,
  runBusinessSetupSynthesis,
  runCircleDraftAi,
  runExploreListingAssist,
  runIncidentOrClosureAi,
  runIntegrationSetupGuide,
  runOpportunityOrBriefAi,
  runPersonalOnboardingSynthesis,
  runProjectPlanAndAllocationAi,
  runVoiceTranscription,
  runWorkTaskAiPlan,
  type CeraPromptContext,
} from "@/lib/ai/gemini";
import { extractAuthorizedIntakeContext } from "@/lib/ai/file-intake";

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
  z.object({
    action: z.literal("transcribe_audio"),
    audioBase64: z.string().min(20).max(5_000_000),
    mimeType: z.string().max(80).default("audio/webm"),
  }),
  z.object({
    action: z.literal("personal_setup_synthesize"),
    name: z.string().max(120).default(""),
    industries: z.array(z.string()).default([]),
    roles: z.array(z.string()).default([]),
    notes: z.string().min(3).max(3000),
    links: z.array(z.string()).default([]),
    fileNames: z.array(z.string()).default([]),
    files: z
      .array(
        z.object({
          name: z.string().max(200),
          storageKey: z.string().max(400),
          mimeType: z.string().max(120).default("application/octet-stream"),
          bucketType: z.enum(["private", "public"]).default("private"),
        })
      )
      .max(6)
      .default([]),
  }),
  z.object({
    action: z.literal("business_setup_synthesize"),
    businessName: z.string().min(1).max(140),
    industry: z.string().max(120).default("Events & Experiences"),
    inputMode: z.string().max(60).default("chat"),
    notes: z.string().max(3000).default(""),
    websiteUrl: z.string().max(300).default(""),
    fileNames: z.array(z.string()).default([]),
    files: z
      .array(
        z.object({
          name: z.string().max(200),
          storageKey: z.string().max(400),
          mimeType: z.string().max(120).default("application/octet-stream"),
          bucketType: z.enum(["private", "public"]).default("private"),
        })
      )
      .max(6)
      .default([]),
  }),
  z.object({
    action: z.literal("evaluate_opportunity"),
    title: z.string().min(2).max(160),
    clientName: z.string().min(1).max(120),
    summary: z.string().min(3).max(2400),
  }),
  z.object({
    action: z.literal("draft_brief_ai"),
    title: z.string().min(2).max(160),
    clientName: z.string().min(1).max(120),
    transcript: z.string().min(3).max(3000),
    attachments: z.array(z.string()).default([]),
  }),
  z.object({
    action: z.literal("plan_project_ai"),
    projectName: z.string().min(2).max(160),
    clientName: z.string().max(120).default(""),
    objective: z.string().min(3).max(1200),
    deliverables: z.array(z.string()).default([]),
    teamMembers: z
      .array(
        z.object({
          name: z.string(),
          title: z.string().default("Member"),
          department: z.string().default("General"),
        })
      )
      .default([]),
  }),
  z.object({
    action: z.literal("incident_assist_ai"),
    projectName: z.string().min(1).max(160),
    clientName: z.string().max(120).default(""),
    incidentNote: z.string().min(3).max(1600),
  }),
  z.object({
    action: z.literal("closure_insights_ai"),
    projectName: z.string().min(1).max(160),
    clientName: z.string().max(120).default(""),
    outcomesSummary: z.string().min(3).max(1800),
  }),
  z.object({
    action: z.literal("integration_setup_guide"),
    providerKey: z.string().min(1).max(40),
    providerName: z.string().min(1).max(100),
    origin: z.string().max(240).default("https://cera-circle.vercel.app"),
    setupSteps: z.array(z.string()).default([]),
  }),
  z.object({
    action: z.literal("draft_circle"),
    prompt: z.string().min(3).max(600),
    city: z.string().max(80).default("Indore"),
  }),
]);

const CREDIT_COSTS = {
  ask_cera: 5,
  draft_fill: 8,
  plan_task: 6,
  listing_assist: 4,
  transcribe_audio: 3,
  personal_setup_synthesize: 4,
  business_setup_synthesize: 5,
  evaluate_opportunity: 4,
  draft_brief_ai: 5,
  plan_project_ai: 6,
  incident_assist_ai: 4,
  closure_insights_ai: 5,
  integration_setup_guide: 3,
  draft_circle: 3,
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
    } else if (d.action === "transcribe_audio") {
      const result = await runVoiceTranscription({
        audioBase64: d.audioBase64,
        mimeType: d.mimeType,
      });
      totalTokens = result.usage.totalTokens;
      payload = { ok: true, result };
      txDesc = `Voice Transcription (${totalTokens} tokens)`;
    } else if (d.action === "personal_setup_synthesize") {
      const intake = await extractAuthorizedIntakeContext({
        userId: ctx.user.id,
        files: d.files,
        links: d.links,
      });
      const result = await runPersonalOnboardingSynthesis({
        name: d.name || ctx.user.name,
        industries: d.industries,
        roles: d.roles,
        notes: d.notes,
        links: d.links,
        fileNames: d.fileNames.length ? d.fileNames : d.files.map((f) => f.name),
        extractedTexts: intake.extractedTexts,
        inlineParts: intake.inlineParts,
        context: promptContext,
      });
      totalTokens = result.usage.totalTokens;
      payload = {
        ok: true,
        result: result.synthesis,
        filesAnalyzed: intake.filesAnalyzed,
        linksFetched: intake.linksFetched,
        analyzedSummary: intake.analyzedSummary,
        usage: result.usage,
      };
      txDesc = `Personal Setup DNA (${totalTokens} tokens)`;
    } else if (d.action === "business_setup_synthesize") {
      const [websiteText, intake] = await Promise.all([
        d.websiteUrl.trim() ? fetchWebsiteSnippet(d.websiteUrl.trim()) : Promise.resolve(""),
        extractAuthorizedIntakeContext({
          userId: ctx.user.id,
          files: d.files,
        }),
      ]);
      const result = await runBusinessSetupSynthesis({
        businessName: d.businessName,
        industry: d.industry,
        inputMode: d.inputMode,
        notes: d.notes,
        websiteText,
        fileNames: d.fileNames.length ? d.fileNames : d.files.map((f) => f.name),
        extractedTexts: intake.extractedTexts,
        inlineParts: intake.inlineParts,
        context: promptContext,
      });
      totalTokens = result.usage.totalTokens;
      payload = {
        ok: true,
        result: result.synthesis,
        websiteFetched: Boolean(websiteText),
        filesAnalyzed: intake.filesAnalyzed,
        analyzedSummary: intake.analyzedSummary,
        usage: result.usage,
      };
      txDesc = `Business Setup DNA (${totalTokens} tokens)`;
    } else if (d.action === "evaluate_opportunity") {
      const result = await runOpportunityOrBriefAi({
        mode: "evaluate_opportunity",
        title: d.title,
        clientName: d.clientName,
        summaryOrTranscript: d.summary,
        attachments: [],
        context: promptContext,
      });
      totalTokens = result.usage.totalTokens;
      payload = { ok: true, result: result.data, usage: result.usage };
      txDesc = `Opportunity Evaluation (${totalTokens} tokens)`;
    } else if (d.action === "draft_brief_ai") {
      const result = await runOpportunityOrBriefAi({
        mode: "draft_brief",
        title: d.title,
        clientName: d.clientName,
        summaryOrTranscript: d.transcript,
        attachments: d.attachments,
        context: promptContext,
      });
      totalTokens = result.usage.totalTokens;
      payload = { ok: true, result: result.data, usage: result.usage };
      txDesc = `Project Brief Intake AI (${totalTokens} tokens)`;
    } else if (d.action === "plan_project_ai") {
      const result = await runProjectPlanAndAllocationAi({
        projectName: d.projectName,
        clientName: d.clientName,
        objective: d.objective,
        deliverables: d.deliverables,
        teamMembers: d.teamMembers,
        context: promptContext,
      });
      totalTokens = result.usage.totalTokens;
      payload = { ok: true, result: result.data, usage: result.usage };
      txDesc = `Project Plan & Fit Allocation (${totalTokens} tokens)`;
    } else if (d.action === "incident_assist_ai") {
      const result = await runIncidentOrClosureAi({
        mode: "incident",
        projectName: d.projectName,
        clientName: d.clientName,
        notes: d.incidentNote,
        context: promptContext,
      });
      totalTokens = result.usage.totalTokens;
      payload = { ok: true, result: result.data, usage: result.usage };
      txDesc = `Live Event CERA Assist (${totalTokens} tokens)`;
    } else if (d.action === "closure_insights_ai") {
      const result = await runIncidentOrClosureAi({
        mode: "closure",
        projectName: d.projectName,
        clientName: d.clientName,
        notes: d.outcomesSummary,
        context: promptContext,
      });
      totalTokens = result.usage.totalTokens;
      payload = { ok: true, result: result.data, usage: result.usage };
      txDesc = `Project Closure CERA Insights (${totalTokens} tokens)`;
    } else if (d.action === "integration_setup_guide") {
      const result = await runIntegrationSetupGuide({
        providerKey: d.providerKey,
        providerName: d.providerName,
        origin: d.origin,
        setupSteps: d.setupSteps,
        context: promptContext,
      });
      totalTokens = result.usage.totalTokens;
      payload = { ok: true, result: result.data, usage: result.usage };
      txDesc = `Integration Finder (${d.providerName} • ${totalTokens} tokens)`;
    } else if (d.action === "draft_circle") {
      const result = await runCircleDraftAi({
        prompt: d.prompt,
        defaultCity: d.city,
        context: promptContext,
      });
      totalTokens = result.usage.totalTokens;
      payload = { ok: true, result: result.data, usage: result.usage };
      txDesc = `Create Circle Draft (${totalTokens} tokens)`;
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
