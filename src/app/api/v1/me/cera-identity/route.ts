import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
  db,
  ceraProfileItems,
  ceraDimensions,
  ceraGrowthGoals,
  ceraMemoryItems,
  ceraIndexDisputes,
} from "@/db";
import { getAuthenticatedContext } from "@/lib/session";
import { newId } from "@/lib/utils";

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("upsert_knows_me"),
    id: z.string().optional(),
    category: z.enum([
      "capability",
      "working_style",
      "preferences",
      "collaboration",
      "goals",
      "context",
    ]),
    title: z.string().min(1).max(120),
    description: z.string().max(400).default(""),
    tags: z.array(z.string()).default([]),
    status: z.enum(["confirmed", "inferred", "rejected"]).default("confirmed"),
  }),
  z.object({
    action: z.literal("set_knows_me_status"),
    id: z.string(),
    status: z.enum(["confirmed", "inferred", "rejected"]),
  }),
  z.object({
    action: z.literal("delete_knows_me"),
    id: z.string(),
  }),
  z.object({
    action: z.literal("toggle_dimension"),
    dimensionCode: z.string(),
    isEnabled: z.boolean(),
    notes: z.string().max(300).optional(),
  }),
  z.object({
    action: z.literal("add_growth_goal"),
    title: z.string().min(1).max(140),
    progressPercent: z.number().int().min(0).max(100).default(10),
    suggestedAction: z.string().max(240).default(""),
    strengthFocus: z.string().max(100).default(""),
  }),
  z.object({
    action: z.literal("update_growth_goal"),
    id: z.string(),
    progressPercent: z.number().int().min(0).max(100),
  }),
  z.object({
    action: z.literal("delete_growth_goal"),
    id: z.string(),
  }),
  z.object({
    action: z.literal("add_memory"),
    title: z.string().min(1).max(120),
    content: z.string().min(1).max(600),
    category: z.string().max(80).default("Working Context"),
  }),
  z.object({
    action: z.literal("delete_memory"),
    id: z.string(),
  }),
  z.object({
    action: z.literal("reset_memory"),
  }),
  z.object({
    action: z.literal("submit_index_dispute"),
    dimension: z.string().min(1),
    reason: z.string().min(5).max(500),
  }),
]);

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid CERA Identity payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const uid = ctx.user.id;

  switch (d.action) {
    case "upsert_knows_me": {
      if (d.id) {
        await db
          .update(ceraProfileItems)
          .set({
            category: d.category,
            title: d.title.trim(),
            description: d.description.trim(),
            tags: d.tags,
            status: "confirmed",
            sourceModule: "Me",
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(ceraProfileItems.id, d.id),
              eq(ceraProfileItems.userId, uid)
            )
          );
        return NextResponse.json({ ok: true, id: d.id });
      }
      const id = newId("cp");
      await db.insert(ceraProfileItems).values({
        id,
        userId: uid,
        contextType: ctx.activeContextType,
        businessId: ctx.activeBusinessId,
        category: d.category,
        title: d.title.trim(),
        description: d.description.trim(),
        tags: d.tags,
        sourceModule: "Me",
        status: d.status,
      });
      return NextResponse.json({ ok: true, id });
    }
    case "set_knows_me_status": {
      await db
        .update(ceraProfileItems)
        .set({ status: d.status, updatedAt: new Date() })
        .where(
          and(eq(ceraProfileItems.id, d.id), eq(ceraProfileItems.userId, uid))
        );
      return NextResponse.json({ ok: true });
    }
    case "delete_knows_me": {
      await db
        .delete(ceraProfileItems)
        .where(
          and(eq(ceraProfileItems.id, d.id), eq(ceraProfileItems.userId, uid))
        );
      return NextResponse.json({ ok: true });
    }
    case "toggle_dimension": {
      await db
        .update(ceraDimensions)
        .set({
          isEnabled: d.isEnabled,
          ...(d.notes !== undefined ? { notes: d.notes } : {}),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(ceraDimensions.userId, uid),
            eq(ceraDimensions.dimensionCode, d.dimensionCode)
          )
        );
      return NextResponse.json({ ok: true });
    }
    case "add_growth_goal": {
      const id = newId("goal");
      await db.insert(ceraGrowthGoals).values({
        id,
        userId: uid,
        title: d.title.trim(),
        progressPercent: d.progressPercent,
        suggestedAction: d.suggestedAction.trim(),
        strengthFocus: d.strengthFocus.trim(),
      });
      return NextResponse.json({ ok: true, id });
    }
    case "update_growth_goal": {
      await db
        .update(ceraGrowthGoals)
        .set({
          progressPercent: d.progressPercent,
          status: d.progressPercent >= 100 ? "completed" : "active",
        })
        .where(
          and(eq(ceraGrowthGoals.id, d.id), eq(ceraGrowthGoals.userId, uid))
        );
      return NextResponse.json({ ok: true });
    }
    case "delete_growth_goal": {
      await db
        .delete(ceraGrowthGoals)
        .where(
          and(eq(ceraGrowthGoals.id, d.id), eq(ceraGrowthGoals.userId, uid))
        );
      return NextResponse.json({ ok: true });
    }
    case "add_memory": {
      const id = newId("mem");
      await db.insert(ceraMemoryItems).values({
        id,
        userId: uid,
        contextType: ctx.activeContextType,
        businessId: ctx.activeBusinessId,
        title: d.title.trim(),
        content: d.content.trim(),
        category: d.category.trim(),
        sourceLabel: "Added manually",
      });
      return NextResponse.json({ ok: true, id });
    }
    case "delete_memory": {
      await db
        .delete(ceraMemoryItems)
        .where(
          and(eq(ceraMemoryItems.id, d.id), eq(ceraMemoryItems.userId, uid))
        );
      return NextResponse.json({ ok: true });
    }
    case "reset_memory": {
      await db
        .delete(ceraMemoryItems)
        .where(
          and(
            eq(ceraMemoryItems.userId, uid),
            eq(ceraMemoryItems.contextType, ctx.activeContextType)
          )
        );
      return NextResponse.json({ ok: true });
    }
    case "submit_index_dispute": {
      const id = newId("disp");
      await db.insert(ceraIndexDisputes).values({
        id,
        userId: uid,
        contextType: ctx.activeContextType,
        businessId: ctx.activeBusinessId,
        dimension: d.dimension,
        reason: d.reason.trim(),
        status: "open",
      });
      return NextResponse.json({ ok: true, id });
    }
  }
}
