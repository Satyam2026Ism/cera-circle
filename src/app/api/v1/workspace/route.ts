import { NextRequest, NextResponse } from "next/server";
import { and, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import {
  db,
  workTasks,
  ceraDrafts,
  exploreListings,
  exploreInterests,
  notifications,
  storageFiles,
} from "@/db";
import { checkBusinessAccess, getAuthenticatedContext } from "@/lib/session";
import { computeExploreCompleteness } from "@/lib/explore-catalog";
import { newId } from "@/lib/utils";

const WorkspaceActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_task"),
    title: z.string().min(1).max(160),
    expectedResult: z.string().max(300).default(""),
    deadline: z.string().max(40).default(""),
    executionMethod: z
      .enum(["do_myself", "assign_team", "use_tool", "ask_cera", "source_externally"])
      .default("do_myself"),
    projectName: z.string().max(100).default("General"),
    projectId: z.string().nullable().optional(),
    workstream: z.string().max(80).default("General"),
    phaseName: z.string().max(80).default(""),
    description: z.string().max(1000).default(""),
    assignedToName: z.string().max(100).default(""),
    scheduledTime: z.string().max(40).default(""),
    isUrgent: z.boolean().default(false),
    isOnGround: z.boolean().default(false),
    deliverablesJson: z
      .array(z.object({ id: z.string(), label: z.string(), done: z.boolean() }))
      .default([]),
  }),
  z.object({
    action: z.literal("create_tasks_batch"),
    tasks: z
      .array(
        z.object({
          title: z.string().min(1).max(160),
          expectedResult: z.string().max(300).default(""),
          deadline: z.string().max(40).default("Soon"),
          executionMethod: z
            .enum(["do_myself", "assign_team", "use_tool", "ask_cera", "source_externally"])
            .default("do_myself"),
          projectName: z.string().max(100).default("General"),
          projectId: z.string().nullable().optional(),
          workstream: z.string().max(80).default("General"),
          phaseName: z.string().max(80).default(""),
          assignedToName: z.string().max(100).default(""),
          fitScore: z.number().int().min(0).max(100).default(0),
          deliverables: z.array(z.string()).default([]),
        })
      )
      .min(1)
      .max(12),
  }),
  z.object({
    action: z.literal("update_task"),
    id: z.string(),
    status: z.enum(["today", "upcoming", "overdue", "completed"]).optional(),
    executionMethod: z
      .enum(["do_myself", "assign_team", "use_tool", "ask_cera", "source_externally"])
      .optional(),
    assignedToName: z.string().max(100).optional(),
    submissionStage: z
      .enum(["work_in_progress", "internal_review", "sent_to_client", "approved", "changes_requested"])
      .optional(),
    isUrgent: z.boolean().optional(),
    isOnGround: z.boolean().optional(),
    scheduledTime: z.string().max(40).optional(),
    deliverablesJson: z
      .array(z.object({ id: z.string(), label: z.string(), done: z.boolean() }))
      .optional(),
    attachmentsJson: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          url: z.string(),
          mimeType: z.string().optional(),
        })
      )
      .optional(),
  }),
  z.object({
    action: z.literal("save_cera_draft"),
    goalType: z.string().min(1),
    title: z.string().min(1).max(160),
    payload: z.record(z.string(), z.string()),
  }),
  z.object({
    action: z.literal("create_listing_draft"),
    ecosystemId: z.string(),
    contributionType: z.string().max(60).default(""),
    identityContextType: z.enum(["personal", "business"]).optional(),
    identityBusinessId: z.string().nullable().optional(),
    title: z.string().min(2).max(140),
    category: z.string().max(80).default("General"),
    summary: z.string().max(1200).default(""),
    commercialModel: z.string().max(80).default("Project Based"),
    pricingLabel: z.string().max(80).default("On Request"),
    serviceArea: z.string().max(160).default("India"),
    availability: z.string().max(60).default("Available Now"),
    visibility: z
      .enum(["public", "teaser", "confidential", "private"])
      .default("public"),
    submitForReview: z.boolean().default(true),
    specsJson: z.record(z.string(), z.unknown()).default({}),
  }),
  z.object({
    action: z.literal("update_listing"),
    id: z.string().min(1),
    ecosystemId: z.string().optional(),
    contributionType: z.string().max(60).optional(),
    title: z.string().min(2).max(140).optional(),
    category: z.string().max(80).optional(),
    summary: z.string().max(1200).optional(),
    commercialModel: z.string().max(80).optional(),
    pricingLabel: z.string().max(80).optional(),
    serviceArea: z.string().max(160).optional(),
    availability: z.string().max(60).optional(),
    visibility: z
      .enum(["public", "teaser", "confidential", "private"])
      .optional(),
    submitForReview: z.boolean().optional(),
    specsJson: z.record(z.string(), z.unknown()).optional(),
  }),
  z.object({
    action: z.literal("delete_listing"),
    id: z.string().min(1),
  }),
  z.object({
    action: z.literal("toggle_saved_interest"),
    itemRefId: z.string().min(1).max(100),
    ecosystemId: z.string().default("EX01"),
    category: z.string().max(80).default(""),
    location: z.string().max(120).default(""),
    summary: z.string().min(1).max(300),
    metadataJson: z.record(z.string(), z.unknown()).default({}),
  }),
  z.object({
    action: z.literal("create_interest"),
    itemType: z
      .enum(["saved", "requirement", "interest_pref", "launch_update"])
      .default("requirement"),
    itemRefId: z.string().max(100).default(""),
    ecosystemId: z.string().default("EX01"),
    category: z.string().max(80).default(""),
    location: z.string().max(120).default(""),
    budgetRange: z.string().max(80).default(""),
    timeline: z.string().max(80).default(""),
    summary: z.string().min(2).max(500),
    status: z.enum(["draft", "submitted", "saved"]).default("submitted"),
    metadataJson: z.record(z.string(), z.unknown()).default({}),
  }),
  z.object({
    action: z.literal("update_interest_status"),
    id: z.string().min(1),
    status: z.enum(["draft", "submitted", "saved"]),
  }),
  z.object({
    action: z.literal("delete_interest"),
    id: z.string().min(1),
  }),
  z.object({
    action: z.literal("mark_notifications_read"),
  }),
]);

// Context-isolated Global Search (CC-14 §16: personal files/tasks never appear in business search and vice versa)
export async function GET(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (!q) {
    return NextResponse.json({ tasks: [], files: [], drafts: [], listings: [] });
  }

  const uid = ctx.user.id;
  const pattern = `%${q}%`;

  const isBiz = ctx.activeContextType === "business" && Boolean(ctx.activeBusinessId);
  const bizId = ctx.activeBusinessId;

  const [tasks, files, drafts, listings] = await Promise.all([
    db
      .select()
      .from(workTasks)
      .where(
        and(
          isBiz
            ? and(eq(workTasks.contextType, "business"), eq(workTasks.businessId, bizId!))
            : and(eq(workTasks.contextType, "personal"), eq(workTasks.ownerUserId, uid)),
          or(ilike(workTasks.title, pattern), ilike(workTasks.projectName, pattern))
        )
      )
      .limit(10),
    db
      .select()
      .from(storageFiles)
      .where(
        and(
          isBiz
            ? and(eq(storageFiles.contextType, "business"), eq(storageFiles.businessId, bizId!))
            : and(eq(storageFiles.contextType, "personal"), eq(storageFiles.ownerUserId, uid)),
          ilike(storageFiles.name, pattern)
        )
      )
      .limit(10),
    db
      .select()
      .from(ceraDrafts)
      .where(
        and(
          isBiz
            ? and(eq(ceraDrafts.contextType, "business"), eq(ceraDrafts.businessId, bizId!))
            : and(eq(ceraDrafts.contextType, "personal"), eq(ceraDrafts.ownerUserId, uid)),
          ilike(ceraDrafts.title, pattern)
        )
      )
      .limit(10),
    db
      .select()
      .from(exploreListings)
      .where(
        and(
          isBiz
            ? and(
                eq(exploreListings.contextType, "business"),
                eq(exploreListings.businessId, bizId!)
              )
            : and(
                eq(exploreListings.contextType, "personal"),
                eq(exploreListings.ownerUserId, uid)
              ),
          ilike(exploreListings.title, pattern)
        )
      )
      .limit(10),
  ]);

  return NextResponse.json({ tasks, files, drafts, listings });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = WorkspaceActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid workspace action", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const uid = ctx.user.id;

  switch (d.action) {
    case "create_task": {
      if (ctx.activeContextType === "business" && ctx.activeBusinessId) {
        const access = await checkBusinessAccess(uid, ctx.activeBusinessId);
        if (!access.allowed) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      }
      const id = newId("tsk");
      await db.insert(workTasks).values({
        id,
        contextType: ctx.activeContextType,
        ownerUserId: uid,
        businessId: ctx.activeBusinessId,
        projectId: d.projectId || null,
        workstream: d.workstream,
        phaseName: d.phaseName,
        title: d.title.trim(),
        description: d.description.trim(),
        expectedResult: d.expectedResult.trim(),
        deadline: d.deadline.trim(),
        executionMethod: d.executionMethod,
        projectName: d.projectName.trim() || "General",
        assignedToName: d.assignedToName.trim(),
        scheduledTime: d.scheduledTime.trim(),
        isUrgent: d.isUrgent,
        isOnGround: d.isOnGround,
        deliverablesJson: d.deliverablesJson,
        status: "today",
      });
      return NextResponse.json({ ok: true, id });
    }
    case "create_tasks_batch": {
      if (ctx.activeContextType === "business" && ctx.activeBusinessId) {
        const access = await checkBusinessAccess(uid, ctx.activeBusinessId);
        if (!access.allowed) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      }
      const rows = d.tasks.map((t) => ({
        id: newId("tsk"),
        contextType: ctx.activeContextType,
        ownerUserId: uid,
        businessId: ctx.activeBusinessId,
        projectId: t.projectId || null,
        workstream: t.workstream,
        phaseName: t.phaseName,
        title: t.title.trim(),
        expectedResult: t.expectedResult.trim(),
        deadline: t.deadline.trim() || "Soon",
        executionMethod: t.executionMethod,
        projectName: t.projectName.trim() || "General",
        assignedToName: t.assignedToName.trim(),
        fitScore: t.fitScore,
        deliverablesJson: t.deliverables.map((lbl, idx) => ({
          id: `del_${Date.now()}_${idx}`,
          label: lbl,
          done: false,
        })),
        status: "today",
      }));
      await db.insert(workTasks).values(rows);
      return NextResponse.json({ ok: true, count: rows.length });
    }
    case "update_task": {
      const [existingTask] = await db
        .select()
        .from(workTasks)
        .where(eq(workTasks.id, d.id))
        .limit(1);

      if (!existingTask) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
      }

      if (existingTask.contextType === "business" && existingTask.businessId) {
        const access = await checkBusinessAccess(uid, existingTask.businessId);
        if (!access.allowed) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      } else if (existingTask.ownerUserId !== uid) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      await db
        .update(workTasks)
        .set({
          ...(d.status ? { status: d.status } : {}),
          ...(d.executionMethod ? { executionMethod: d.executionMethod } : {}),
          ...(d.assignedToName !== undefined ? { assignedToName: d.assignedToName } : {}),
          ...(d.submissionStage ? { submissionStage: d.submissionStage } : {}),
          ...(d.isUrgent !== undefined ? { isUrgent: d.isUrgent } : {}),
          ...(d.isOnGround !== undefined ? { isOnGround: d.isOnGround } : {}),
          ...(d.scheduledTime !== undefined ? { scheduledTime: d.scheduledTime } : {}),
          ...(d.deliverablesJson !== undefined ? { deliverablesJson: d.deliverablesJson } : {}),
          ...(d.attachmentsJson !== undefined ? { attachmentsJson: d.attachmentsJson } : {}),
        })
        .where(eq(workTasks.id, d.id));
      return NextResponse.json({ ok: true });
    }
    case "save_cera_draft": {
      if (ctx.activeContextType === "business" && ctx.activeBusinessId) {
        const access = await checkBusinessAccess(uid, ctx.activeBusinessId);
        if (!access.allowed) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      }
      const id = newId("drf");
      await db.insert(ceraDrafts).values({
        id,
        contextType: ctx.activeContextType,
        ownerUserId: uid,
        businessId: ctx.activeBusinessId,
        goalType: d.goalType,
        title: d.title.trim(),
        payload: d.payload,
        status: "saved",
      });
      return NextResponse.json({ ok: true, id });
    }
    case "create_listing_draft": {
      const targetContext = d.identityContextType || ctx.activeContextType;
      const targetBizId =
        targetContext === "business"
          ? d.identityBusinessId || ctx.activeBusinessId
          : null;

      if (targetContext === "business") {
        if (!targetBizId) {
          return NextResponse.json(
            { error: "Select an organization for Business Identity listings" },
            { status: 400 }
          );
        }
        const access = await checkBusinessAccess(uid, targetBizId);
        if (!access.allowed) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
        const canContribute =
          access.role === "owner" ||
          access.permissions.includes("full_access") ||
          access.permissions.includes("admin") ||
          access.permissions.includes("offers");
        if (!canContribute) {
          return NextResponse.json(
            { error: "Your role does not permit creating organization listings" },
            { status: 403 }
          );
        }
      }

      const specs = d.specsJson as {
        media?: unknown[];
        portfolioLinks?: unknown[];
        credentials?: unknown[];
        categoryFields?: Record<string, string>;
      };
      const completeness = computeExploreCompleteness({
        title: d.title,
        category: d.category,
        summary: d.summary,
        pricingLabel: d.pricingLabel,
        commercialModel: d.commercialModel,
        serviceArea: d.serviceArea,
        availability: d.availability,
        mediaCount: Array.isArray(specs.media) ? specs.media.length : 0,
        portfolioCount: Array.isArray(specs.portfolioLinks)
          ? specs.portfolioLinks.length
          : 0,
        credentialsCount: Array.isArray(specs.credentials)
          ? specs.credentials.length
          : 0,
        categoryFields: specs.categoryFields,
      });

      const id = newId("lst");
      const now = new Date();
      await db.insert(exploreListings).values({
        id,
        contextType: targetContext,
        ownerUserId: uid,
        businessId: targetBizId,
        ecosystemId: d.ecosystemId,
        contributionType: d.contributionType.trim(),
        title: d.title.trim(),
        category: d.category.trim(),
        summary: d.summary.trim(),
        commercialModel: d.commercialModel.trim(),
        pricingLabel: d.pricingLabel.trim(),
        serviceArea: d.serviceArea.trim(),
        availability: d.availability.trim(),
        visibility: d.visibility,
        status: d.submitForReview ? "under_review" : "draft",
        completenessPercent: completeness,
        specsJson: d.specsJson,
        reviewNote: d.submitForReview
          ? "Your listing is under review. We'll notify you once verification completes or if changes are required."
          : "",
        submittedAt: d.submitForReview ? now : null,
        updatedAt: now,
      });
      return NextResponse.json({ ok: true, id });
    }
    case "update_listing": {
      const [existing] = await db
        .select()
        .from(exploreListings)
        .where(eq(exploreListings.id, d.id))
        .limit(1);

      if (!existing) {
        return NextResponse.json({ error: "Listing not found" }, { status: 404 });
      }
      if (existing.contextType === "business" && existing.businessId) {
        const access = await checkBusinessAccess(uid, existing.businessId);
        if (!access.allowed) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      } else if (existing.ownerUserId !== uid) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const nextTitle = d.title?.trim() ?? existing.title;
      const nextCat = d.category?.trim() ?? existing.category;
      const nextSum = d.summary?.trim() ?? existing.summary;
      const nextModel = d.commercialModel?.trim() ?? existing.commercialModel;
      const nextPrice = d.pricingLabel?.trim() ?? existing.pricingLabel;
      const nextArea = d.serviceArea?.trim() ?? existing.serviceArea;
      const nextAvail = d.availability?.trim() ?? existing.availability;
      const nextSpecs = (d.specsJson ?? existing.specsJson) as Record<string, unknown>;
      const completeness = computeExploreCompleteness({
        title: nextTitle,
        category: nextCat,
        summary: nextSum,
        pricingLabel: nextPrice,
        commercialModel: nextModel,
        serviceArea: nextArea,
        availability: nextAvail,
        mediaCount: Array.isArray(nextSpecs.media) ? nextSpecs.media.length : 0,
        portfolioCount: Array.isArray(nextSpecs.portfolioLinks)
          ? nextSpecs.portfolioLinks.length
          : 0,
        credentialsCount: Array.isArray(nextSpecs.credentials)
          ? nextSpecs.credentials.length
          : 0,
        categoryFields: (nextSpecs.categoryFields || {}) as Record<string, string>,
      });

      const now = new Date();
      const nextStatus =
        d.submitForReview === true
          ? "under_review"
          : d.submitForReview === false
          ? "draft"
          : existing.status;

      await db
        .update(exploreListings)
        .set({
          ecosystemId: d.ecosystemId ?? existing.ecosystemId,
          contributionType: d.contributionType?.trim() ?? existing.contributionType,
          title: nextTitle,
          category: nextCat,
          summary: nextSum,
          commercialModel: nextModel,
          pricingLabel: nextPrice,
          serviceArea: nextArea,
          availability: nextAvail,
          visibility: d.visibility ?? existing.visibility,
          status: nextStatus,
          completenessPercent: completeness,
          specsJson: nextSpecs,
          ...(d.submitForReview && !existing.submittedAt
            ? { submittedAt: now }
            : {}),
          ...(d.submitForReview && existing.status === "draft"
            ? {
                reviewNote:
                  "Your listing is under review. We'll notify you once verification completes or if changes are required.",
              }
            : {}),
          updatedAt: now,
        })
        .where(eq(exploreListings.id, existing.id));

      return NextResponse.json({ ok: true, id: existing.id });
    }
    case "delete_listing": {
      const [existing] = await db
        .select()
        .from(exploreListings)
        .where(eq(exploreListings.id, d.id))
        .limit(1);

      if (!existing) {
        return NextResponse.json({ error: "Listing not found" }, { status: 404 });
      }
      if (existing.contextType === "business" && existing.businessId) {
        const access = await checkBusinessAccess(uid, existing.businessId);
        if (!access.allowed) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      } else if (existing.ownerUserId !== uid) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      await db.delete(exploreListings).where(eq(exploreListings.id, existing.id));
      return NextResponse.json({ ok: true });
    }
    case "toggle_saved_interest": {
      const isBiz = ctx.activeContextType === "business" && Boolean(ctx.activeBusinessId);
      const existing = await db
        .select()
        .from(exploreInterests)
        .where(
          and(
            eq(exploreInterests.userId, uid),
            eq(exploreInterests.itemType, "saved"),
            eq(exploreInterests.itemRefId, d.itemRefId),
            isBiz
              ? and(
                  eq(exploreInterests.contextType, "business"),
                  eq(exploreInterests.businessId, ctx.activeBusinessId!)
                )
              : eq(exploreInterests.contextType, "personal")
          )
        )
        .limit(1);

      if (existing.length > 0) {
        await db
          .delete(exploreInterests)
          .where(eq(exploreInterests.id, existing[0].id));
        return NextResponse.json({ ok: true, saved: false });
      }

      const id = newId("int");
      await db.insert(exploreInterests).values({
        id,
        userId: uid,
        contextType: ctx.activeContextType,
        businessId: ctx.activeBusinessId,
        itemType: "saved",
        itemRefId: d.itemRefId,
        ecosystemId: d.ecosystemId,
        category: d.category.trim(),
        location: d.location.trim(),
        summary: d.summary.trim(),
        status: "saved",
        metadataJson: d.metadataJson,
      });
      return NextResponse.json({ ok: true, saved: true, id });
    }
    case "create_interest": {
      const id = newId("int");
      await db.insert(exploreInterests).values({
        id,
        userId: uid,
        contextType: ctx.activeContextType,
        businessId: ctx.activeBusinessId,
        itemType: d.itemType,
        itemRefId: d.itemRefId,
        ecosystemId: d.ecosystemId,
        category: d.category.trim(),
        location: d.location.trim(),
        budgetRange: d.budgetRange.trim(),
        timeline: d.timeline.trim(),
        summary: d.summary.trim(),
        status: d.status,
        metadataJson: d.metadataJson,
      });
      return NextResponse.json({ ok: true, id });
    }
    case "update_interest_status": {
      await db
        .update(exploreInterests)
        .set({ status: d.status })
        .where(
          and(eq(exploreInterests.id, d.id), eq(exploreInterests.userId, uid))
        );
      return NextResponse.json({ ok: true });
    }
    case "delete_interest": {
      await db
        .delete(exploreInterests)
        .where(
          and(eq(exploreInterests.id, d.id), eq(exploreInterests.userId, uid))
        );
      return NextResponse.json({ ok: true });
    }
    case "mark_notifications_read": {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.userId, uid));
      return NextResponse.json({ ok: true });
    }
  }
}
