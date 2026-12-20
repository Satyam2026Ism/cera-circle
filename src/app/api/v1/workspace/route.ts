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
        })
      )
      .min(1)
      .max(6),
  }),
  z.object({
    action: z.literal("update_task"),
    id: z.string(),
    status: z.enum(["today", "upcoming", "overdue", "completed"]).optional(),
    executionMethod: z
      .enum(["do_myself", "assign_team", "use_tool", "ask_cera", "source_externally"])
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
    title: z.string().min(2).max(140),
    category: z.string().max(80).default("General"),
    summary: z.string().max(400).default(""),
    commercialModel: z.string().max(80).default("Project Based"),
    pricingLabel: z.string().max(80).default("On Request"),
    serviceArea: z.string().max(120).default("India"),
    visibility: z
      .enum(["public", "teaser", "confidential", "private"])
      .default("public"),
  }),
  z.object({
    action: z.literal("create_interest"),
    itemType: z.enum(["saved", "requirement"]).default("requirement"),
    ecosystemId: z.string().default("EX01"),
    category: z.string().max(80).default(""),
    location: z.string().max(120).default(""),
    budgetRange: z.string().max(80).default(""),
    timeline: z.string().max(80).default(""),
    summary: z.string().min(2).max(500),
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
        title: d.title.trim(),
        expectedResult: d.expectedResult.trim(),
        deadline: d.deadline.trim(),
        executionMethod: d.executionMethod,
        projectName: d.projectName.trim() || "General",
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
        title: t.title.trim(),
        expectedResult: t.expectedResult.trim(),
        deadline: t.deadline.trim() || "Soon",
        executionMethod: t.executionMethod,
        projectName: t.projectName.trim() || "General",
        status: "today",
      }));
      await db.insert(workTasks).values(rows);
      return NextResponse.json({ ok: true, count: rows.length });
    }
    case "update_task": {
      await db
        .update(workTasks)
        .set({
          ...(d.status ? { status: d.status } : {}),
          ...(d.executionMethod ? { executionMethod: d.executionMethod } : {}),
        })
        .where(
          and(eq(workTasks.id, d.id), eq(workTasks.ownerUserId, uid))
        );
      return NextResponse.json({ ok: true });
    }
    case "save_cera_draft": {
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
      const id = newId("lst");
      await db.insert(exploreListings).values({
        id,
        contextType: ctx.activeContextType,
        ownerUserId: uid,
        businessId: ctx.activeBusinessId,
        ecosystemId: d.ecosystemId,
        title: d.title.trim(),
        category: d.category.trim(),
        summary: d.summary.trim(),
        commercialModel: d.commercialModel.trim(),
        pricingLabel: d.pricingLabel.trim(),
        serviceArea: d.serviceArea.trim(),
        visibility: d.visibility,
        status: "under_review",
        completenessPercent: d.summary.length > 20 ? 85 : 65,
      });
      return NextResponse.json({ ok: true, id });
    }
    case "create_interest": {
      const id = newId("int");
      await db.insert(exploreInterests).values({
        id,
        userId: uid,
        itemType: d.itemType,
        ecosystemId: d.ecosystemId,
        category: d.category.trim(),
        location: d.location.trim(),
        budgetRange: d.budgetRange.trim(),
        timeline: d.timeline.trim(),
        summary: d.summary.trim(),
        status: "submitted",
      });
      return NextResponse.json({ ok: true, id });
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
