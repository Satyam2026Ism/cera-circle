import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, user, userProfiles } from "@/db";
import { getAuthenticatedContext } from "@/lib/session";

const OnboardingSchema = z.object({
  selectedIndustries: z.array(z.string()).optional(),
  whatBringsYouHere: z.array(z.string()).optional(),
  fullName: z.string().min(1).max(120).optional(),
  designation: z.string().max(120).optional(),
  location: z.string().max(120).optional(),
  onboardingStep: z.number().int().min(1).max(5).optional(),
  onboardingCompleted: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = OnboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid onboarding fields" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const primaryIndustry =
    data.selectedIndustries && data.selectedIndustries.length > 0
      ? data.selectedIndustries[0]
      : undefined;

  await db
    .update(userProfiles)
    .set({
      ...(data.selectedIndustries !== undefined
        ? { selectedIndustries: data.selectedIndustries }
        : {}),
      ...(primaryIndustry ? { industry: primaryIndustry } : {}),
      ...(data.whatBringsYouHere !== undefined
        ? { whatBringsYouHere: data.whatBringsYouHere }
        : {}),
      ...(data.fullName !== undefined ? { fullName: data.fullName.trim() } : {}),
      ...(data.designation !== undefined
        ? { designation: data.designation.trim() }
        : {}),
      ...(data.location !== undefined ? { location: data.location.trim() } : {}),
      ...(data.onboardingStep !== undefined
        ? { onboardingStep: data.onboardingStep }
        : {}),
      ...(data.onboardingCompleted !== undefined
        ? { onboardingCompleted: data.onboardingCompleted }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(userProfiles.userId, ctx.user.id));

  if (data.fullName?.trim()) {
    await db
      .update(user)
      .set({ name: data.fullName.trim(), updatedAt: new Date() })
      .where(eq(user.id, ctx.user.id));
  }

  return NextResponse.json({ ok: true });
}
