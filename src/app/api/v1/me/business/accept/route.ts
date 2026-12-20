import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, businesses, businessMemberships, userProfiles } from "@/db";
import { getAuthenticatedContext } from "@/lib/session";

export async function GET(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = req.nextUrl.searchParams.get("token")?.trim();
  if (!token) {
    return NextResponse.json({ error: "token required" }, { status: 400 });
  }

  const [mem] = await db
    .select()
    .from(businessMemberships)
    .where(eq(businessMemberships.inviteToken, token))
    .limit(1);

  if (!mem || mem.status === "revoked") {
    return NextResponse.json(
      { error: "Invitation not found or revoked" },
      { status: 404 }
    );
  }

  const [biz] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.id, mem.businessId))
    .limit(1);

  if (!biz) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: mem.id,
    businessName: biz.name,
    industry: biz.industry,
    role: mem.title || mem.role,
    department: mem.department,
    permissions: mem.permissions,
    status: mem.status,
  });
}

const DecisionSchema = z.object({
  token: z.string().optional(),
  membershipId: z.string().optional(),
  decision: z.enum(["accept", "decline"]).default("accept"),
});

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = DecisionSchema.safeParse(body);
  if (!parsed.success || (!parsed.data.token && !parsed.data.membershipId)) {
    return NextResponse.json(
      { error: "Provide invite token or membershipId" },
      { status: 400 }
    );
  }

  const { token, membershipId, decision } = parsed.data;

  const [mem] = await db
    .select()
    .from(businessMemberships)
    .where(
      token
        ? and(
            eq(businessMemberships.inviteToken, token),
            eq(businessMemberships.status, "invited")
          )
        : and(
            eq(businessMemberships.id, membershipId!),
            eq(businessMemberships.invitedEmail, ctx.user.email.toLowerCase()),
            eq(businessMemberships.status, "invited")
          )
    )
    .limit(1);

  if (!mem) {
    return NextResponse.json(
      { error: "Invitation invalid, expired, or not addressed to you" },
      { status: 404 }
    );
  }

  if (decision === "decline") {
    await db
      .update(businessMemberships)
      .set({
        status: "revoked",
        inviteToken: null,
        updatedAt: new Date(),
      })
      .where(eq(businessMemberships.id, mem.id));

    return NextResponse.json({ ok: true, declined: true });
  }

  await db
    .update(businessMemberships)
    .set({
      userId: ctx.user.id,
      displayName: ctx.user.name,
      status: "active",
      inviteToken: null,
      updatedAt: new Date(),
    })
    .where(eq(businessMemberships.id, mem.id));

  await db
    .update(userProfiles)
    .set({
      activeContextType: "business",
      activeBusinessId: mem.businessId,
      updatedAt: new Date(),
    })
    .where(eq(userProfiles.userId, ctx.user.id));

  return NextResponse.json({ ok: true, businessId: mem.businessId });
}
