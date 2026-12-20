import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, businessMemberships, notifications, user } from "@/db";
import {
  checkBusinessAccess,
  getAuthenticatedContext,
  hasBusinessPermission,
} from "@/lib/session";
import { sendTeamInviteEmail } from "@/lib/email";
import { newId } from "@/lib/utils";

const InviteSchema = z.object({
  businessId: z.string(),
  invitedEmail: z.string().email(),
  displayName: z.string().min(1).max(120),
  title: z.string().max(120).default("Team Member"),
  department: z.string().max(80).default("Operations"),
  role: z.enum(["admin", "member", "collaborator"]).default("member"),
  permissions: z.array(z.string()).min(1).default(["projects"]),
});

const PatchMemberSchema = z.object({
  businessId: z.string(),
  membershipId: z.string(),
  role: z.enum(["admin", "member", "collaborator"]).optional(),
  title: z.string().max(120).optional(),
  department: z.string().max(80).optional(),
  permissions: z.array(z.string()).optional(),
  status: z.enum(["active", "inactive", "revoked"]).optional(),
});

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = InviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid invitation payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const access = await checkBusinessAccess(ctx.user.id, d.businessId);
  if (!access.allowed || !hasBusinessPermission(access.permissions, "admin")) {
    return NextResponse.json(
      { error: "Forbidden: Admin permission required to invite members" },
      { status: 403 }
    );
  }

  const normalizedEmail = d.invitedEmail.toLowerCase().trim();
  const id = newId("bmem");
  const inviteToken = newId("inv");

  await db.insert(businessMemberships).values({
    id,
    businessId: d.businessId,
    invitedEmail: normalizedEmail,
    displayName: d.displayName.trim(),
    title: d.title.trim(),
    department: d.department.trim(),
    role: d.role,
    permissions: d.permissions,
    status: "invited",
    inviteToken,
  });

  // Auto in-app notification if this email already has a CERA Circle account
  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, normalizedEmail))
    .limit(1);

  if (existingUser) {
    await db.insert(notifications).values({
      id: newId("notif"),
      userId: existingUser.id,
      contextType: "personal",
      title: `Workspace Invite: ${access.business.name}`,
      body: `${ctx.user.name} invited you as ${d.title || d.role} (${d.department}). Open Me to review access.`,
      category: "invite",
      isRead: false,
    });
  }

  const baseUrl =
    req.headers.get("origin") ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";
  const inviteUrl = `${baseUrl}/me?invite=${inviteToken}`;

  const mailResult = await sendTeamInviteEmail({
    to: normalizedEmail,
    businessName: access.business.name,
    inviterName: ctx.user.name,
    role: d.title || d.role,
    inviteUrl,
  });

  return NextResponse.json({
    ok: true,
    id,
    inviteToken,
    inviteUrl,
    invitedEmail: normalizedEmail,
    businessName: access.business.name,
    inAppNotified: Boolean(existingUser),
    emailSent: mailResult.sent,
    emailNote: mailResult.error || null,
  });
}

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = PatchMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid member update", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { businessId, membershipId, ...updates } = parsed.data;
  const access = await checkBusinessAccess(ctx.user.id, businessId);
  if (!access.allowed || !hasBusinessPermission(access.permissions, "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [target] = await db
    .select()
    .from(businessMemberships)
    .where(
      and(
        eq(businessMemberships.id, membershipId),
        eq(businessMemberships.businessId, businessId)
      )
    )
    .limit(1);

  if (!target) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 });
  }
  if (target.role === "owner") {
    return NextResponse.json(
      { error: "Cannot modify primary business owner directly" },
      { status: 400 }
    );
  }

  await db
    .update(businessMemberships)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(businessMemberships.id, membershipId));

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const businessId = req.nextUrl.searchParams.get("businessId");
  const membershipId = req.nextUrl.searchParams.get("membershipId");
  if (!businessId || !membershipId) {
    return NextResponse.json(
      { error: "businessId and membershipId required" },
      { status: 400 }
    );
  }

  const access = await checkBusinessAccess(ctx.user.id, businessId);
  if (!access.allowed || !hasBusinessPermission(access.permissions, "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [target] = await db
    .select()
    .from(businessMemberships)
    .where(
      and(
        eq(businessMemberships.id, membershipId),
        eq(businessMemberships.businessId, businessId)
      )
    )
    .limit(1);

  if (!target || target.role === "owner") {
    return NextResponse.json(
      { error: "Cannot remove owner or missing membership" },
      { status: 400 }
    );
  }

  await db
    .delete(businessMemberships)
    .where(eq(businessMemberships.id, membershipId));

  return NextResponse.json({ ok: true });
}
