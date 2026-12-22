import { NextRequest, NextResponse } from "next/server";
import { createHash, randomInt } from "crypto";
import { and, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db, user, userProfiles, verification } from "@/db";
import { sendTransactionalEmail } from "@/lib/email";
import { newId } from "@/lib/utils";

const OtpActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("send_otp"),
    mode: z.enum(["email", "mobile"]),
    email: z.string().email(),
    phone: z.string().max(40).optional().default(""),
    name: z.string().max(120).optional().default(""),
  }),
  z.object({
    action: z.literal("verify_otp"),
    mode: z.enum(["email", "mobile"]),
    email: z.string().email(),
    phone: z.string().max(40).optional().default(""),
    code: z.string().min(4).max(8),
  }),
]);

function hashOtp(email: string, code: string): string {
  const secret = process.env.BETTER_AUTH_SECRET || "cera-otp-fallback-salt";
  return createHash("sha256")
    .update(`${secret}:${email.toLowerCase().trim()}:${code.trim()}`)
    .digest("hex");
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = OtpActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid email and details." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const cleanEmail = d.email.toLowerCase().trim();
  const identifier = `signup-otp:${cleanEmail}`;

  if (d.action === "send_otp") {
    const code = String(randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await db.delete(verification).where(eq(verification.identifier, identifier));
    await db.insert(verification).values({
      id: newId("otp"),
      identifier,
      value: hashOtp(cleanEmail, code),
      expiresAt,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const mailRes = await sendTransactionalEmail({
      to: cleanEmail,
      subject: `${code} is your CERA Circle verification code`,
      html: `
        <div style="font-family: Arial, sans-serif; background:#0A0B0E; color:#FFFFFF; padding:28px; border-radius:12px;">
          <h2 style="color:#FF6B00; margin:0 0 8px;">cera. circle</h2>
          <p style="font-size:14px; line-height:1.5;">
            Hi ${d.name || "there"}, use this 6-digit verification code to verify your ${
              d.mode === "mobile" ? `phone (${d.phone || "Mobile"}) & account` : "email"
            } on CERA Circle:
          </p>
          <div style="margin:20px 0; padding:14px 20px; background:#141720; border:1px solid #FF6B00; border-radius:12px; display:inline-block; font-size:26px; font-weight:bold; letter-spacing:6px; color:#FF8C24;">
            ${code}
          </div>
          <p style="color:#9CA3AF; font-size:12px;">Expires in 10 minutes.</p>
        </div>
      `,
    });

    const isDemoPreviewAllowed =
      process.env.ENABLE_DEMO_CREDITS === "true" || !mailRes.sent;

    return NextResponse.json({
      ok: true,
      emailSent: mailRes.sent,
      note:
        d.mode === "mobile"
          ? mailRes.sent
            ? `SMS gateway not connected yet — sent 6-digit verification OTP to ${cleanEmail} instead.`
            : "No live SMS/Resend gateway for this address — use the Demo OTP preview code below."
          : mailRes.sent
          ? `Verification code sent to ${cleanEmail}.`
          : `Resend sandbox notice (${mailRes.error || "test mode"}) — use the Demo OTP code below.`,
      ...(isDemoPreviewAllowed ? { demoPreviewCode: code } : {}),
    });
  }

  // Verify 6-digit OTP
  const now = new Date();
  const [record] = await db
    .select()
    .from(verification)
    .where(
      and(
        eq(verification.identifier, identifier),
        eq(verification.value, hashOtp(cleanEmail, d.code)),
        gt(verification.expiresAt, now)
      )
    )
    .limit(1);

  if (!record) {
    return NextResponse.json(
      { error: "Invalid or expired verification code. Request a new code." },
      { status: 400 }
    );
  }

  await db.delete(verification).where(eq(verification.id, record.id));

  // If user already exists, mark emailVerified and save phone if provided
  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, cleanEmail))
    .limit(1);

  if (existingUser) {
    await db
      .update(user)
      .set({ emailVerified: true, updatedAt: new Date() })
      .where(eq(user.id, existingUser.id));

    if (d.phone.trim()) {
      await db
        .update(userProfiles)
        .set({ phone: d.phone.trim(), updatedAt: new Date() })
        .where(eq(userProfiles.userId, existingUser.id));
    }
  }

  return NextResponse.json({
    ok: true,
    verified: true,
  });
}
