import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import {
  db,
  userProfiles,
  personalCredentials,
  businesses,
  businessCredentials,
  supportTickets,
  notifications,
} from "@/db";
import { getAuthenticatedContext } from "@/lib/session";
import { newId } from "@/lib/utils";

export function isAdminEmail(email: string): boolean {
  const allowlist = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowlist.includes(email.toLowerCase());
}

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdminEmail(ctx.user.email)) {
    return NextResponse.json(
      { error: "Forbidden: Admin privileges required" },
      { status: 403 }
    );
  }

  const [pCreds, profiles, bCreds, bizList, tickets] = await Promise.all([
    db
      .select()
      .from(personalCredentials)
      .orderBy(desc(personalCredentials.createdAt)),
    db.select().from(userProfiles).orderBy(desc(userProfiles.updatedAt)),
    db
      .select()
      .from(businessCredentials)
      .orderBy(desc(businessCredentials.createdAt)),
    db.select().from(businesses).orderBy(desc(businesses.updatedAt)),
    db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt)),
  ]);

  return NextResponse.json({
    personalCredentials: pCreds,
    profiles,
    businessCredentials: bCreds,
    businesses: bizList,
    tickets,
  });
}

const ReviewSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("review_personal_credential"),
    credentialId: z.string(),
    status: z.enum(["verified", "rejected"]),
    reviewNote: z.string().max(300).default(""),
  }),
  z.object({
    action: z.literal("review_business_credential"),
    credentialId: z.string(),
    status: z.enum(["verified", "rejected"]),
  }),
  z.object({
    action: z.literal("resolve_ticket"),
    ticketId: z.string(),
    status: z.enum(["in_review", "resolved"]),
  }),
]);

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdminEmail(ctx.user.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review action", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const d = parsed.data;

  if (d.action === "review_personal_credential") {
    const [cred] = await db
      .select()
      .from(personalCredentials)
      .where(eq(personalCredentials.id, d.credentialId))
      .limit(1);

    if (!cred) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await db
      .update(personalCredentials)
      .set({
        status: d.status,
        reviewNote: d.reviewNote.trim(),
      })
      .where(eq(personalCredentials.id, cred.id));

    const allUserCreds = await db
      .select()
      .from(personalCredentials)
      .where(eq(personalCredentials.userId, cred.userId));

    const hasVerified = allUserCreds.some((c) => c.status === "verified");
    const hasPending = allUserCreds.some((c) => c.status === "pending_review");

    await db
      .update(userProfiles)
      .set({
        verificationStatus: hasVerified
          ? "verified"
          : hasPending
          ? "pending"
          : "unverified",
        updatedAt: new Date(),
      })
      .where(eq(userProfiles.userId, cred.userId));

    await db.insert(notifications).values({
      id: newId("notif"),
      userId: cred.userId,
      contextType: "personal",
      title: `Credential ${d.status === "verified" ? "Verified" : "Reviewed"}`,
      body: `"${cred.title}" was marked ${d.status}${
        d.reviewNote ? `: ${d.reviewNote}` : "."
      }`,
      category: "verification",
      isRead: false,
    });

    return NextResponse.json({ ok: true });
  }

  if (d.action === "review_business_credential") {
    const [cred] = await db
      .select()
      .from(businessCredentials)
      .where(eq(businessCredentials.id, d.credentialId))
      .limit(1);

    if (!cred) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await db
      .update(businessCredentials)
      .set({ status: d.status })
      .where(eq(businessCredentials.id, cred.id));

    const allBizCreds = await db
      .select()
      .from(businessCredentials)
      .where(eq(businessCredentials.businessId, cred.businessId));

    const hasVerified = allBizCreds.some((c) => c.status === "verified");
    const hasPending = allBizCreds.some((c) => c.status === "pending_review");

    await db
      .update(businesses)
      .set({
        verificationStatus: hasVerified
          ? "verified"
          : hasPending
          ? "pending"
          : "unverified",
        updatedAt: new Date(),
      })
      .where(eq(businesses.id, cred.businessId));

    return NextResponse.json({ ok: true });
  }

  if (d.action === "resolve_ticket") {
    await db
      .update(supportTickets)
      .set({ status: d.status })
      .where(eq(supportTickets.id, d.ticketId));
    return NextResponse.json({ ok: true });
  }
}
