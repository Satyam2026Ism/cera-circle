import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, userProfiles } from "@/db";
import { checkBusinessAccess, getAuthenticatedContext } from "@/lib/session";

const SwitchContextSchema = z.object({
  contextType: z.enum(["personal", "business"]),
  businessId: z.string().nullable().optional(),
});

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = SwitchContextSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid context switch payload" },
      { status: 400 }
    );
  }

  const { contextType, businessId } = parsed.data;

  if (contextType === "business") {
    if (!businessId) {
      return NextResponse.json(
        { error: "businessId is required for business context" },
        { status: 400 }
      );
    }
    const access = await checkBusinessAccess(ctx.user.id, businessId);
    if (!access.allowed) {
      return NextResponse.json(
        { error: "Forbidden: no active access to this business" },
        { status: 403 }
      );
    }
    await db
      .update(userProfiles)
      .set({
        activeContextType: "business",
        activeBusinessId: businessId,
        updatedAt: new Date(),
      })
      .where(eq(userProfiles.userId, ctx.user.id));

    return NextResponse.json({
      activeContextType: "business",
      activeBusinessId: businessId,
    });
  }

  await db
    .update(userProfiles)
    .set({
      activeContextType: "personal",
      activeBusinessId: null,
      updatedAt: new Date(),
    })
    .where(eq(userProfiles.userId, ctx.user.id));

  return NextResponse.json({
    activeContextType: "personal",
    activeBusinessId: null,
  });
}
