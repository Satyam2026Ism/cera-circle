import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
  ceraMemoryItems,
  circlePosts,
  db,
  notifications,
  projectBriefs,
  projectClosures,
  taskSubmissions,
  vendorQuotations,
  vendorRfqs,
  workOpportunities,
  workOrders,
  workProjects,
  workTasks,
} from "@/db";
import { checkBusinessAccess, getAuthenticatedContext } from "@/lib/session";
import { newId } from "@/lib/utils";

const ProjectActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_opportunity"),
    clientName: z.string().min(1).max(120),
    title: z.string().min(2).max(160),
    eventType: z.string().max(80).default("Corporate Event"),
    tentativeDate: z.string().max(60).default(""),
    location: z.string().max(120).default(""),
    summary: z.string().max(1000).default(""),
    deliverablesJson: z.array(z.string()).default([]),
    internalOwnerName: z.string().max(100).default(""),
  }),
  z.object({
    action: z.literal("update_opportunity"),
    id: z.string().min(1),
    status: z.enum(["new", "intake", "briefed", "converted", "archived"]).optional(),
    aiEvaluationJson: z
      .object({
        probableScope: z.array(z.string()),
        recommendation: z.string(),
        nextSteps: z.array(z.string()),
      })
      .nullable()
      .optional(),
  }),
  z.object({
    action: z.literal("create_brief"),
    opportunityId: z.string().nullable().optional(),
    title: z.string().min(2).max(160),
    clientName: z.string().min(1).max(120),
    objective: z.string().max(1000).default(""),
    deliverablesJson: z.array(z.string()).default([]),
    audience: z.string().max(240).default(""),
    venueNeeds: z.string().max(300).default(""),
    constraintsJson: z.array(z.string()).default([]),
    timelineJson: z
      .array(z.object({ phase: z.string(), window: z.string() }))
      .default([]),
    stakeholdersJson: z
      .array(z.object({ side: z.string(), summary: z.string() }))
      .default([]),
    rawInputsJson: z
      .object({
        callTranscript: z.string().optional(),
        callDuration: z.string().optional(),
        notes: z.string().optional(),
        attachments: z
          .array(
            z.object({
              name: z.string(),
              size: z.string().optional(),
              url: z.string().optional(),
            })
          )
          .optional(),
      })
      .default({}),
    clarificationsJson: z
      .array(z.object({ question: z.string(), answer: z.string() }))
      .default([]),
    status: z.enum(["draft", "review", "approved"]).default("review"),
  }),
  z.object({
    action: z.literal("approve_brief"),
    id: z.string().min(1),
    clarificationsJson: z
      .array(z.object({ question: z.string(), answer: z.string() }))
      .optional(),
  }),
  z.object({
    action: z.literal("create_project"),
    briefId: z.string().nullable().optional(),
    name: z.string().min(2).max(160),
    clientName: z.string().max(120).default(""),
    ownerName: z.string().max(100).default(""),
    teamLabel: z.string().max(100).default(""),
    timelineLabel: z.string().max(80).default(""),
    location: z.string().max(120).default(""),
    phasesJson: z
      .array(
        z.object({
          code: z.string(),
          name: z.string(),
          window: z.string(),
          status: z.string(),
          taskCount: z.number().int(),
          ownerCount: z.number().int(),
        })
      )
      .default([]),
    workstreamsJson: z
      .array(
        z.object({
          name: z.string(),
          subtitle: z.string(),
          status: z.string(),
          progressPercent: z.number().int(),
        })
      )
      .default([]),
    tasks: z
      .array(
        z.object({
          title: z.string().min(1).max(160),
          workstream: z.string().default("General"),
          phaseName: z.string().default("01 Planning"),
          expectedResult: z.string().default(""),
          deadline: z.string().default("Soon"),
          executionMethod: z
            .enum(["do_myself", "assign_team", "use_tool", "ask_cera", "source_externally"])
            .default("do_myself"),
          assignedToName: z.string().default(""),
          fitScore: z.number().int().min(0).max(100).default(90),
          deliverables: z.array(z.string()).default([]),
        })
      )
      .default([]),
  }),
  z.object({
    action: z.literal("update_project"),
    id: z.string().min(1),
    executionMode: z.enum(["plan", "live_ops", "closed"]).optional(),
    healthStatus: z.enum(["on_track", "at_risk", "delayed", "completed"]).optional(),
    progressPercent: z.number().int().min(0).max(100).optional(),
  }),
  z.object({
    action: z.literal("add_submission"),
    projectId: z.string().min(1),
    taskId: z.string().min(1),
    stage: z
      .enum([
        "submission",
        "internal_review",
        "sent_to_client",
        "client_approved",
        "changes_requested",
      ])
      .default("submission"),
    title: z.string().min(1).max(160),
    comment: z.string().max(1000).default(""),
    conceptBoardsJson: z
      .array(
        z.object({
          id: z.string(),
          label: z.string(),
          imageUrl: z.string(),
          caption: z.string(),
        })
      )
      .default([]),
  }),
  z.object({
    action: z.literal("create_rfq"),
    projectId: z.string().nullable().optional(),
    title: z.string().min(2).max(160),
    clientLabel: z.string().max(120).default(""),
    requirementsJson: z.array(z.string()).default([]),
    eventDates: z.string().max(80).default(""),
    venue: z.string().max(140).default(""),
    estimatedPax: z.string().max(60).default(""),
  }),
  z.object({
    action: z.literal("add_quotation"),
    rfqId: z.string().min(1),
    vendorName: z.string().min(1).max(120),
    rating: z.string().max(10).default("4.8"),
    totalQuoteLabel: z.string().min(1).max(60),
    totalQuoteNumeric: z.number().int().min(0).default(0),
    scopeCoverage: z.string().max(160).default(""),
    deliveryTimeline: z.string().max(100).default(""),
    commercialTerms: z.string().max(160).default(""),
    warrantySupport: z.string().max(120).default("Event Period"),
  }),
  z.object({
    action: z.literal("issue_work_order"),
    rfqId: z.string().min(1),
    projectId: z.string().nullable().optional(),
    quotationId: z.string().min(1),
    vendorName: z.string().min(1).max(120),
    scopeSummary: z.string().max(300).default(""),
    amountLabel: z.string().max(60).default(""),
    deliveryDeadline: z.string().max(60).default(""),
  }),
  z.object({
    action: z.literal("add_live_ops_update"),
    projectId: z.string().min(1),
    message: z.string().min(2).max(600),
    visibleToClient: z.boolean().default(true),
    kind: z.string().max(40).default("status"),
    urgentTaskTitle: z.string().max(140).optional(),
    scheduledTime: z.string().max(40).optional(),
  }),
  z.object({
    action: z.literal("save_closure"),
    projectId: z.string().min(1),
    clientSignOffStatus: z.enum(["awaiting", "signed_off"]).default("signed_off"),
    outcomesJson: z.array(z.string()).default([]),
    wentWellJson: z.array(z.string()).default([]),
    lessonsLearnedJson: z.array(z.string()).default([]),
    teamFeedbackQuote: z.string().max(500).default(""),
    recommendationsJson: z.array(z.string()).default([]),
    workflowUpdatesJson: z.array(z.string()).default([]),
    nextActionsJson: z
      .array(z.object({ label: z.string(), status: z.enum(["done", "next"]) }))
      .default([]),
  }),
  z.object({
    action: z.literal("seed_indianoil_demo"),
  }),
]);

async function assertContextAccess(
  userId: string,
  contextType: "personal" | "business",
  businessId: string | null
) {
  if (contextType === "business" && businessId) {
    return checkBusinessAccess(userId, businessId);
  }
  return { allowed: true as const };
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = ProjectActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid project action", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const uid = ctx.user.id;
  const isBiz = ctx.activeContextType === "business" && Boolean(ctx.activeBusinessId);
  const bizId = isBiz ? ctx.activeBusinessId : null;
  const contextType = isBiz ? "business" : "personal";

  const access = await assertContextAccess(uid, contextType, bizId);
  if (!access.allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const d = parsed.data;

  switch (d.action) {
    case "create_opportunity": {
      const id = newId("opp");
      await db.insert(workOpportunities).values({
        id,
        contextType,
        ownerUserId: uid,
        businessId: bizId,
        clientName: d.clientName.trim(),
        title: d.title.trim(),
        eventType: d.eventType.trim(),
        tentativeDate: d.tentativeDate.trim(),
        location: d.location.trim(),
        summary: d.summary.trim(),
        deliverablesJson: d.deliverablesJson,
        internalOwnerName: d.internalOwnerName.trim() || ctx.user.name,
        status: "new",
      });
      return NextResponse.json({ ok: true, id });
    }

    case "update_opportunity": {
      await db
        .update(workOpportunities)
        .set({
          ...(d.status ? { status: d.status } : {}),
          ...(d.aiEvaluationJson !== undefined
            ? { aiEvaluationJson: d.aiEvaluationJson }
            : {}),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(workOpportunities.id, d.id),
            isBiz
              ? eq(workOpportunities.businessId, bizId!)
              : eq(workOpportunities.ownerUserId, uid)
          )
        );
      return NextResponse.json({ ok: true });
    }

    case "create_brief": {
      const id = newId("brf");
      await db.insert(projectBriefs).values({
        id,
        contextType,
        ownerUserId: uid,
        businessId: bizId,
        opportunityId: d.opportunityId || null,
        title: d.title.trim(),
        clientName: d.clientName.trim(),
        objective: d.objective.trim(),
        deliverablesJson: d.deliverablesJson,
        audience: d.audience.trim(),
        venueNeeds: d.venueNeeds.trim(),
        constraintsJson: d.constraintsJson,
        timelineJson: d.timelineJson,
        stakeholdersJson: d.stakeholdersJson,
        rawInputsJson: d.rawInputsJson,
        clarificationsJson: d.clarificationsJson,
        versionLabel: "v1.0",
        status: d.status,
      });
      if (d.opportunityId) {
        await db
          .update(workOpportunities)
          .set({ status: "briefed", updatedAt: new Date() })
          .where(eq(workOpportunities.id, d.opportunityId));
      }
      return NextResponse.json({ ok: true, id });
    }

    case "approve_brief": {
      await db
        .update(projectBriefs)
        .set({
          status: "approved",
          ...(d.clarificationsJson ? { clarificationsJson: d.clarificationsJson } : {}),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(projectBriefs.id, d.id),
            isBiz
              ? eq(projectBriefs.businessId, bizId!)
              : eq(projectBriefs.ownerUserId, uid)
          )
        );
      return NextResponse.json({ ok: true });
    }

    case "create_project": {
      const id = newId("prj");
      const clientPortalToken = `cli_${newId().slice(0, 14)}`;
      const vendorPortalToken = `vnd_${newId().slice(0, 14)}`;
      await db.insert(workProjects).values({
        id,
        contextType,
        ownerUserId: uid,
        businessId: bizId,
        briefId: d.briefId || null,
        name: d.name.trim(),
        clientName: d.clientName.trim(),
        ownerName: d.ownerName.trim() || ctx.user.name,
        teamLabel: d.teamLabel.trim() || (ctx.activeBusiness?.name || "Core Team"),
        timelineLabel: d.timelineLabel.trim() || "Upcoming",
        location: d.location.trim(),
        healthStatus: "on_track",
        progressPercent: 18,
        phasesJson: d.phasesJson,
        workstreamsJson: d.workstreamsJson,
        executionMode: "plan",
        clientPortalToken,
        vendorPortalToken,
      });

      if (d.tasks.length > 0) {
        await db.insert(workTasks).values(
          d.tasks.map((t) => ({
            id: newId("tsk"),
            contextType,
            ownerUserId: uid,
            businessId: bizId,
            projectId: id,
            workstream: t.workstream,
            phaseName: t.phaseName,
            title: t.title.trim(),
            expectedResult: t.expectedResult.trim(),
            deadline: t.deadline.trim(),
            executionMethod: t.executionMethod,
            projectName: d.name.trim(),
            assignedToName: t.assignedToName || d.ownerName || ctx.user.name,
            fitScore: t.fitScore,
            deliverablesJson: t.deliverables.map((lbl, idx) => ({
              id: `del_${Date.now()}_${idx}`,
              label: lbl,
              done: false,
            })),
            status: "today",
          }))
        );
      }
      return NextResponse.json({ ok: true, id, clientPortalToken, vendorPortalToken });
    }

    case "update_project": {
      await db
        .update(workProjects)
        .set({
          ...(d.executionMode ? { executionMode: d.executionMode } : {}),
          ...(d.healthStatus ? { healthStatus: d.healthStatus } : {}),
          ...(d.progressPercent !== undefined ? { progressPercent: d.progressPercent } : {}),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(workProjects.id, d.id),
            isBiz
              ? eq(workProjects.businessId, bizId!)
              : eq(workProjects.ownerUserId, uid)
          )
        );
      return NextResponse.json({ ok: true });
    }

    case "add_submission": {
      const id = newId("sub");
      await db.insert(taskSubmissions).values({
        id,
        projectId: d.projectId,
        taskId: d.taskId,
        authorName: ctx.user.name,
        authorRole: "coordinator",
        stage: d.stage,
        title: d.title.trim(),
        comment: d.comment.trim(),
        conceptBoardsJson: d.conceptBoardsJson,
      });
      const taskStage =
        d.stage === "client_approved"
          ? "approved"
          : d.stage === "changes_requested"
          ? "changes_requested"
          : d.stage === "sent_to_client"
          ? "sent_to_client"
          : d.stage === "internal_review"
          ? "internal_review"
          : "work_in_progress";
      const approvalStatus =
        d.stage === "sent_to_client" || d.stage === "internal_review"
          ? "pending_approval"
          : d.stage === "client_approved"
          ? "approved"
          : "none";
      await db
        .update(workTasks)
        .set({ submissionStage: taskStage, approvalStatus })
        .where(eq(workTasks.id, d.taskId));
      return NextResponse.json({ ok: true, id });
    }

    case "create_rfq": {
      const id = newId("rfq");
      await db.insert(vendorRfqs).values({
        id,
        contextType,
        ownerUserId: uid,
        businessId: bizId,
        projectId: d.projectId || null,
        title: d.title.trim(),
        clientLabel: d.clientLabel.trim(),
        requirementsJson: d.requirementsJson,
        eventDates: d.eventDates.trim(),
        venue: d.venue.trim(),
        estimatedPax: d.estimatedPax.trim(),
        status: "sourcing",
      });
      return NextResponse.json({ ok: true, id });
    }

    case "add_quotation": {
      const id = newId("quo");
      await db.insert(vendorQuotations).values({
        id,
        rfqId: d.rfqId,
        vendorName: d.vendorName.trim(),
        rating: d.rating,
        totalQuoteLabel: d.totalQuoteLabel.trim(),
        totalQuoteNumeric: d.totalQuoteNumeric,
        scopeCoverage: d.scopeCoverage.trim(),
        deliveryTimeline: d.deliveryTimeline.trim(),
        commercialTerms: d.commercialTerms.trim(),
        warrantySupport: d.warrantySupport.trim(),
        isShortlisted: true,
      });
      await db
        .update(vendorRfqs)
        .set({ status: "comparing" })
        .where(eq(vendorRfqs.id, d.rfqId));
      return NextResponse.json({ ok: true, id });
    }

    case "issue_work_order": {
      const woId = newId("wo");
      const orderNumber = `WO-${String(Date.now()).slice(-4)}`;
      await db
        .update(vendorQuotations)
        .set({ isSelected: false })
        .where(eq(vendorQuotations.rfqId, d.rfqId));
      await db
        .update(vendorQuotations)
        .set({ isSelected: true })
        .where(eq(vendorQuotations.id, d.quotationId));
      await db
        .update(vendorRfqs)
        .set({ status: "awarded" })
        .where(eq(vendorRfqs.id, d.rfqId));
      await db.insert(workOrders).values({
        id: woId,
        rfqId: d.rfqId,
        projectId: d.projectId || null,
        quotationId: d.quotationId,
        orderNumber,
        vendorName: d.vendorName.trim(),
        scopeSummary: d.scopeSummary.trim(),
        amountLabel: d.amountLabel.trim(),
        deliveryDeadline: d.deliveryDeadline.trim(),
        status: "issued",
      });
      return NextResponse.json({ ok: true, id: woId, orderNumber });
    }

    case "add_live_ops_update": {
      const [proj] = await db
        .select()
        .from(workProjects)
        .where(eq(workProjects.id, d.projectId))
        .limit(1);
      if (!proj) {
        return NextResponse.json({ error: "Project not found" }, { status: 404 });
      }
      const nextUpdates = [
        {
          id: `ops_${Date.now()}`,
          message: d.message.trim(),
          timestamp: new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          visibleToClient: d.visibleToClient,
          kind: d.kind,
        },
        ...(proj.liveOpsUpdatesJson || []),
      ].slice(0, 20);
      await db
        .update(workProjects)
        .set({ liveOpsUpdatesJson: nextUpdates, updatedAt: new Date() })
        .where(eq(workProjects.id, proj.id));

      if (d.urgentTaskTitle?.trim()) {
        await db.insert(workTasks).values({
          id: newId("tsk"),
          contextType,
          ownerUserId: uid,
          businessId: bizId,
          projectId: proj.id,
          workstream: "Operations",
          phaseName: "05 Operations & Execution",
          title: d.urgentTaskTitle.trim(),
          expectedResult: "Stakeholders aligned & schedule adjusted",
          deadline: d.scheduledTime || "Urgent",
          executionMethod: "assign_team",
          projectName: proj.name,
          scheduledTime: d.scheduledTime || "Now",
          isUrgent: true,
          isOnGround: true,
          status: "today",
        });
      }
      return NextResponse.json({ ok: true });
    }

    case "save_closure": {
      const [existing] = await db
        .select()
        .from(projectClosures)
        .where(eq(projectClosures.projectId, d.projectId))
        .limit(1);

      if (existing) {
        await db
          .update(projectClosures)
          .set({
            clientSignOffStatus: d.clientSignOffStatus,
            outcomesJson: d.outcomesJson,
            wentWellJson: d.wentWellJson,
            lessonsLearnedJson: d.lessonsLearnedJson,
            teamFeedbackQuote: d.teamFeedbackQuote,
            recommendationsJson: d.recommendationsJson,
            workflowUpdatesJson: d.workflowUpdatesJson,
            nextActionsJson: d.nextActionsJson,
            closedAt: d.clientSignOffStatus === "signed_off" ? new Date() : null,
            updatedAt: new Date(),
          })
          .where(eq(projectClosures.id, existing.id));
      } else {
        await db.insert(projectClosures).values({
          id: newId("cls"),
          projectId: d.projectId,
          clientSignOffStatus: d.clientSignOffStatus,
          outcomesJson: d.outcomesJson,
          wentWellJson: d.wentWellJson,
          lessonsLearnedJson: d.lessonsLearnedJson,
          teamFeedbackQuote: d.teamFeedbackQuote,
          recommendationsJson: d.recommendationsJson,
          workflowUpdatesJson: d.workflowUpdatesJson,
          nextActionsJson: d.nextActionsJson,
          closedAt: d.clientSignOffStatus === "signed_off" ? new Date() : null,
        });
      }

      if (d.clientSignOffStatus === "signed_off") {
        await db
          .update(workProjects)
          .set({
            executionMode: "closed",
            healthStatus: "completed",
            progressPercent: 100,
            updatedAt: new Date(),
          })
          .where(eq(workProjects.id, d.projectId));
      }

      if (d.workflowUpdatesJson.length > 0) {
        await db.insert(ceraMemoryItems).values({
          id: newId("cmem"),
          userId: uid,
          contextType,
          businessId: bizId,
          title: "CERA Master Project Learning",
          content: d.workflowUpdatesJson.join(" • "),
          category: "Execution Insights",
          sourceLabel: "Project Closure V10",
          isActive: true,
        });
      }
      return NextResponse.json({ ok: true });
    }

    case "seed_indianoil_demo": {
      const existing = await db
        .select()
        .from(workProjects)
        .where(
          and(
            eq(workProjects.isSampleDemo, true),
            isBiz
              ? eq(workProjects.businessId, bizId!)
              : eq(workProjects.ownerUserId, uid)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        return NextResponse.json({ ok: true, alreadySeeded: true, projectId: existing[0].id });
      }

      const oppId = newId("opp");
      const briefId = newId("brf");
      const projectId = newId("prj");
      const creativeTaskId = newId("tsk");
      const rfqId = newId("rfq");
      const q1Id = newId("quo");
      const q2Id = newId("quo");
      const q3Id = newId("quo");

      await db.insert(workOpportunities).values({
        id: oppId,
        contextType,
        ownerUserId: uid,
        businessId: bizId,
        clientName: "IndianOil",
        title: "IndianOil Annual Brand Experience Event",
        eventType: "National Stakeholder Event",
        tentativeDate: "15–17 Mar 2026",
        location: "Pragati Maidan, New Delhi",
        summary:
          "Sample Showcase: End-to-end corporate event for ~2,000 attendees across plenary, breakouts, and interactive LED zones.",
        deliverablesJson: [
          "Event concept & stage experience",
          "Production, LED & AV management",
          "Delegate hospitality & branding",
          "On-ground execution & closure report",
        ],
        internalOwnerName: ctx.user.name,
        aiEvaluationJson: {
          probableScope: [
            "National Stakeholder Conclave (~2,000 pax)",
            "Stage fabrication, P2–P4 LED & immersive AV",
            "On-ground ops + multi-team coordination",
          ],
          recommendation:
            "Convert into a Tracked Opportunity & initiate Requirement Intake with CERA Handler.",
          nextSteps: [
            "Capture stakeholder call & venue constraints",
            "Confirm breakout room count & travel scope",
            "Approve Brief v1.0 & shortlist LED/AV vendors on Explore",
          ],
        },
        status: "converted",
        isSampleDemo: true,
      });

      await db.insert(projectBriefs).values({
        id: briefId,
        contextType,
        ownerUserId: uid,
        businessId: bizId,
        opportunityId: oppId,
        title: "IndianOil Leadership Conclave — Brief (v1.0)",
        clientName: "IndianOil Corporate Communications",
        objective:
          "Conduct IndianOil's flagship annual brand experience event focused on Energy Transition & Sustainability.",
        deliverablesJson: [
          "Stage concept, main plenary & experience zones",
          "Full AV, lighting, P2-P4 LED wall & fabrication",
          "Delegate registration, signage & executive hospitality",
        ],
        audience: "~400–2,000 leadership delegates, partners & industry speakers",
        venueNeeds: "New Delhi plenary hall + 2 breakout zones + interactive showcase area",
        constraintsJson: [
          "Strict adherence to IndianOil brand guidelines",
          "Handover 24h before event opening for dry-run rehearsals",
        ],
        timelineJson: [
          { phase: "Plan & Design", window: "Feb 5 – Feb 20" },
          { phase: "Production & Sourcing", window: "Feb 21 – Mar 10" },
          { phase: "Live Event Execution", window: "Mar 15 – Mar 17" },
        ],
        stakeholdersJson: [
          { side: "Client", summary: "IndianOil Events & Corporate Communications" },
          { side: "Coordinator", summary: "Creative, Production, Operations & Procurement" },
        ],
        rawInputsJson: {
          callDuration: "24:16",
          callTranscript:
            "IndianOil is planning its annual leadership conclave in New Delhi focused on Energy Transition & Sustainability — requires plenary hall, breakouts, stage AV, branding, and seamless VIP coordination.",
          notes: "Sample Demo: Venue shortlist Pragati Maidan / KTPO format.",
          attachments: [
            { name: "Brief_Notes_Sample.pdf", size: "2.4 MB" },
            { name: "Stage_Reference_Sample.jpg", size: "1.9 MB" },
          ],
        },
        clarificationsJson: [
          {
            question: "Do you need breakouts & pre-event leadership workshop setup?",
            answer: "Yes — include 2 breakout zones plus main plenary.",
          },
          {
            question: "Should AV vendor SLA include on-site redundant standby tech?",
            answer: "Confirmed — dual media servers and on-site engineers required.",
          },
        ],
        versionLabel: "v1.0",
        status: "approved",
        isSampleDemo: true,
      });

      await db.insert(workProjects).values({
        id: projectId,
        contextType,
        ownerUserId: uid,
        businessId: bizId,
        briefId,
        name: "IndianOil Brand Experience Event (Sample Demo)",
        clientName: "IndianOil",
        ownerName: ctx.user.name,
        teamLabel: ctx.activeBusiness?.name || "Creative Era Demo",
        timelineLabel: "15–17 Mar 2026",
        location: "Pragati Maidan, New Delhi",
        healthStatus: "on_track",
        progressPercent: 72,
        phasesJson: [
          { code: "01", name: "Planning & Alignment", window: "Feb 5 – Feb 12", status: "Done", taskCount: 8, ownerCount: 4 },
          { code: "02", name: "Creative & Design", window: "Feb 13 – Feb 24", status: "On Track", taskCount: 14, ownerCount: 5 },
          { code: "03", name: "Production & Build", window: "Feb 25 – Mar 08", status: "On Track", taskCount: 20, ownerCount: 6 },
          { code: "04", name: "Procurement & Setup", window: "Mar 01 – Mar 12", status: "On Track", taskCount: 8, ownerCount: 4 },
          { code: "05", name: "Operations & Execution", window: "Mar 13 – Mar 17", status: "Upcoming", taskCount: 14, ownerCount: 5 },
          { code: "06", name: "Client Approvals", window: "Feb 18 – Mar 14", status: "On Track", taskCount: 4, ownerCount: 3 },
        ],
        workstreamsJson: [
          { name: "Creative", subtitle: "Event theme, key visual, stage 3D & AV content", status: "On Track", progressPercent: 78 },
          { name: "Production", subtitle: "Stage, truss set, LED fabrication & show tech", status: "In Progress", progressPercent: 64 },
          { name: "Operations", subtitle: "Venue, logistics, on-ground ops & hospitality", status: "On Track", progressPercent: 70 },
          { name: "Procurement", subtitle: "Vendors, AV quotes, PO & work orders", status: "Awaiting Approval", progressPercent: 52 },
          { name: "Client Servicing", subtitle: "Client reviews, status updates & sign-offs", status: "On Track", progressPercent: 85 },
        ],
        executionMode: "plan",
        clientPortalToken: `cli_${newId().slice(0, 14)}`,
        vendorPortalToken: `vnd_${newId().slice(0, 14)}`,
        liveOpsUpdatesJson: [
          {
            id: "ops_demo_1",
            message:
              "On-ground setup at 87%. Main stage LED array tested; audio rig rehearsal scheduled for 3:30 PM IST.",
            timestamp: "10:32 AM",
            visibleToClient: true,
            kind: "status",
          },
        ],
        isSampleDemo: true,
      });

      await db.insert(workTasks).values([
        {
          id: creativeTaskId,
          contextType,
          ownerUserId: uid,
          businessId: bizId,
          projectId,
          workstream: "Creative",
          phaseName: "02 Creative & Design",
          title: "Stage Concept & Experience Design",
          description:
            "Design main stage concept, 3D visual angles & attendee welcome journey reflecting 'Energising India'.",
          expectedResult: "Client-approved stage deck + 3D views",
          deadline: "Tomorrow",
          executionMethod: "ask_cera",
          status: "today",
          approvalStatus: "pending_approval",
          projectName: "IndianOil Brand Experience Event (Sample Demo)",
          assignedToName: ctx.user.name,
          fitScore: 96,
          submissionStage: "sent_to_client",
          deliverablesJson: [
            { id: "d1", label: "Stage concept boards (Concept A / B / C)", done: true },
            { id: "d2", label: "Experience flow & touchpoints", done: true },
            { id: "d3", label: "3D visuals & LED screen ratios", done: true },
            { id: "d4", label: "Final client sign-off package", done: false },
          ],
          scheduledTime: "10:00",
          isOnGround: false,
        },
        {
          id: newId("tsk"),
          contextType,
          ownerUserId: uid,
          businessId: bizId,
          projectId,
          workstream: "Production",
          phaseName: "03 Production & Build",
          title: "Stage Build — Final Drawings & Vendor Release",
          description: "Release dimensional CAD specs to fabrication & LED partners.",
          expectedResult: "Signed build tolerances & truss safety check",
          deadline: "Mar 10",
          executionMethod: "assign_team",
          status: "today",
          approvalStatus: "approved",
          projectName: "IndianOil Brand Experience Event (Sample Demo)",
          assignedToName: "Production Lead",
          fitScore: 93,
          submissionStage: "approved",
          scheduledTime: "11:30",
          isOnGround: true,
        },
        {
          id: newId("tsk"),
          contextType,
          ownerUserId: uid,
          businessId: bizId,
          projectId,
          workstream: "Procurement",
          phaseName: "04 Procurement & Setup",
          title: "AV, LED Wall & Fabrication Vendor Work Order",
          description: "Compare Explore quotes & lock Work Order WO-7841.",
          expectedResult: "Signed vendor PO + delivery milestone schedule",
          deadline: "Today",
          executionMethod: "source_externally",
          status: "today",
          approvalStatus: "approved",
          projectName: "IndianOil Brand Experience Event (Sample Demo)",
          assignedToName: "Procurement Lead",
          fitScore: 92,
          submissionStage: "approved",
          scheduledTime: "12:30",
          isUrgent: false,
          isOnGround: true,
        },
        {
          id: newId("tsk"),
          contextType,
          ownerUserId: uid,
          businessId: bizId,
          projectId,
          workstream: "Operations",
          phaseName: "05 Operations & Execution",
          title: "Audio & Stage Tech Cue-to-Cue Setup (On-Ground)",
          description: "Sound check, speaker mics, and backup server failover verification.",
          expectedResult: "Zero audio latency before opening plenary",
          deadline: "Now",
          executionMethod: "do_myself",
          status: "today",
          approvalStatus: "none",
          projectName: "IndianOil Brand Experience Event (Sample Demo)",
          assignedToName: "Operations Executive",
          fitScore: 91,
          submissionStage: "work_in_progress",
          scheduledTime: "Now",
          isUrgent: true,
          isOnGround: true,
        },
      ]);

      await db.insert(taskSubmissions).values({
        id: newId("sub"),
        projectId,
        taskId: creativeTaskId,
        authorName: ctx.user.name,
        authorRole: "coordinator",
        stage: "sent_to_client",
        title: "Stage Concept Boards — Round 2 (Energising India)",
        comment:
          "Internal review approved by Design Lead. Sent Concept A, B, and C to IndianOil Events team for final sign-off.",
        conceptBoardsJson: [
          {
            id: "cb_1",
            label: "Concept A — Main Plenary Stage",
            imageUrl: "/images/cera/hero-skyline.jpg",
            caption: "Wide-curve P2.5 LED wall + interactive light arches",
          },
          {
            id: "cb_2",
            label: "Concept B — Immersive Tech Zone",
            imageUrl: "/images/cera/portfolio-wave.jpg",
            caption: "Ambient glass wave lounge + sustainability showcase",
          },
          {
            id: "cb_3",
            label: "Concept C — Speaker & Podcast Booth",
            imageUrl: "/images/explore/demo-anchor.jpg",
            caption: "Executive fireside stage & live media corner",
          },
        ],
      });

      await db.insert(vendorRfqs).values({
        id: rfqId,
        contextType,
        ownerUserId: uid,
        businessId: bizId,
        projectId,
        title: "Stage Fabrication, LED & AV Production",
        clientLabel: "IndianOil Annual Event (Sample Demo)",
        requirementsJson: ["Stage Fabrication", "P2-P4 LED Wall", "AV & Audio Control"],
        eventDates: "15–17 Mar 2026",
        venue: "New Delhi",
        estimatedPax: "~2,000",
        status: "awarded",
        isSampleDemo: true,
      });

      await db.insert(vendorQuotations).values([
        {
          id: q1Id,
          rfqId,
          vendorName: "AVLive Productions (Sample)",
          rating: "4.9",
          reviewsCount: 110,
          verifiedSample: true,
          totalQuoteLabel: "₹39,80,000",
          totalQuoteNumeric: 3980000,
          scopeCoverage: "Stage, Fab, LED, AV, Set-up + Standby",
          deliveryTimeline: "6 Days (Setup Ready)",
          commercialTerms: "40% Adv / 60% Completion",
          warrantySupport: "Event Period + 1 Day",
          isShortlisted: true,
          isSelected: true,
        },
        {
          id: q2Id,
          rfqId,
          vendorName: "StageCraft Events Pvt. Ltd. (Sample)",
          rating: "4.8",
          reviewsCount: 126,
          verifiedSample: true,
          totalQuoteLabel: "₹42,50,000",
          totalQuoteNumeric: 4250000,
          scopeCoverage: "Stage, Fab, LED, AV, Set-up",
          deliveryTimeline: "7 Days (Setup)",
          commercialTerms: "50% Adv / 50% Completion",
          warrantySupport: "Event Period",
          isShortlisted: true,
          isSelected: false,
        },
        {
          id: q3Id,
          rfqId,
          vendorName: "LEDVision Systems (Sample)",
          rating: "4.6",
          reviewsCount: 98,
          verifiedSample: true,
          totalQuoteLabel: "₹34,20,000",
          totalQuoteNumeric: 3420000,
          scopeCoverage: "LED Walls & Video Control Only",
          deliveryTimeline: "5 Days (Delivery)",
          commercialTerms: "60% Adv / 40% Delivery",
          warrantySupport: "Event Period",
          isShortlisted: false,
          isSelected: false,
        },
      ]);

      await db.insert(workOrders).values({
        id: newId("wo"),
        rfqId,
        projectId,
        quotationId: q1Id,
        orderNumber: "WO-7841",
        vendorName: "AVLive Productions (Sample)",
        scopeSummary:
          "Turnkey stage truss, curved P2.5 LED screen, spatial audio & redundant cue-control.",
        amountLabel: "₹39,80,000",
        deliveryDeadline: "Setup by 14 Mar",
        status: "in_progress",
        vendorProgressNotes: "Truss fabrication 85% ready; LED cabinet QA passed.",
        vendorUploadsJson: [],
      });

      await db.insert(projectClosures).values({
        id: newId("cls"),
        projectId,
        deliverablesChecklistJson: [
          { label: "Event setup & stage production", done: true },
          { label: "On-ground execution & management", done: true },
          { label: "Post-event report & performance summary", done: true },
          { label: "Media, content & asset handover", done: false },
        ],
        pendingConfirmationsJson: [
          { label: "Invoice confirmation (Finance / Tally)", status: "Pending" },
          { label: "Final document bundle (Client)", status: "Pending" },
        ],
        vendorClosureJson: [
          { label: "All vendor deliverables completed (WO-7841)", done: true },
          { label: "Payments & acknowledgements closed", done: false },
        ],
        clientSignOffStatus: "awaiting",
        outcomesJson: [
          "Achieved event objectives across ~2,000 stakeholders",
          "Delivered within approved scope & timeline buffer",
        ],
        wentWellJson: [
          "Seamless Creative → Production → Client Servicing handoff",
          "Strong AV redundancy avoided any show-day downtime",
        ],
        lessonsLearnedJson: [
          "Lock final stage AV specs 72h earlier during Production Phase",
        ],
        teamFeedbackQuote:
          "Clear ownership per workstream and live client approvals saved days of email follow-ups.",
        recommendationsJson: [
          "Convert this structure into a Reusable Corporate Event Playbook",
          "Pre-align invoice compliance milestones before Event Opening",
        ],
        workflowUpdatesJson: [
          "Added mandatory 72h AV Technical Dry-Run Gate before Live Event Opening",
        ],
        nextActionsJson: [
          { label: "Publish Highlight Showcase on Circle", status: "next" },
          { label: "Complete Finance Tally Voucher Export", status: "next" },
        ],
      });

      await db.insert(circlePosts).values({
        id: newId("post"),
        contextType,
        authorUserId: uid,
        businessId: bizId,
        authorName: ctx.activeBusiness?.name || ctx.user.name,
        authorHandle: "@creativelive_demo",
        authorRoleLabel: "Events & Experiences • Sample Showcase",
        isVerifiedAuthor: true,
        category: "Events",
        tag: "Case Highlight",
        title: "IndianOil Corporate Event — Experience Highlights (Sample)",
        content:
          "Successful multi-team execution featuring curved LED plenary, interactive sustainability zones, and seamless stakeholder collaboration across CERA Circle!",
        hashtagsJson: ["#BrandActivation", "#EventExecution", "#CERACircle"],
        mediaJson: [
          { id: "m1", url: "/images/cera/hero-skyline.jpg", caption: "Main Plenary Stage" },
          { id: "m2", url: "/images/cera/portfolio-wave.jpg", caption: "Interactive Lounge" },
        ],
        linkedProjectId: projectId,
        likesCount: 48,
        commentsCount: 1,
        sharesCount: 7,
        isSampleDemo: true,
      });

      await db.insert(notifications).values({
        id: newId("ntf"),
        userId: uid,
        contextType,
        businessId: bizId,
        title: "Sample Case Study Loaded",
        body: "Loaded Creative Era × IndianOil demo project, brief, RFQ, Work Order WO-7841 & Circle highlight.",
        category: "work",
      });

      return NextResponse.json({
        ok: true,
        opportunityId: oppId,
        briefId,
        projectId,
        rfqId,
      });
    }
  }
}
