import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
  ceraMemoryItems,
  ceraProfileItems,
  connectedAccounts,
  db,
  personalPortfolioItems,
  personalSkills,
  user,
  userProfiles,
} from "@/db";
import { getAuthenticatedContext } from "@/lib/session";
import { newId } from "@/lib/utils";

const OnboardingSchema = z.object({
  selectedIndustries: z.array(z.string()).optional(),
  professionalRoles: z.array(z.string()).optional(),
  whatBringsYouHere: z.array(z.string()).optional(),
  fullName: z.string().min(1).max(120).optional(),
  designation: z.string().max(120).optional(),
  location: z.string().max(120).optional(),
  phone: z.string().max(40).optional(),
  bio: z.string().max(800).optional(),
  ambitions: z.string().max(500).optional(),
  workingStyle: z.string().max(120).optional(),
  availabilityLabel: z.string().max(120).optional(),
  pricingModel: z.string().max(80).optional(),
  ecosystemPrefs: z.record(z.string(), z.boolean()).optional(),
  skills: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        proficiency: z.enum(["expert", "advanced", "intermediate"]).default("advanced"),
      })
    )
    .optional(),
  portfolioLinks: z
    .array(
      z.object({
        title: z.string().min(1).max(120),
        url: z.string().max(500),
      })
    )
    .optional(),
  dnaHighlights: z.array(z.string().max(240)).optional(),
  onboardingStep: z.number().int().min(1).max(10).optional(),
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
      { error: "Invalid onboarding fields", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const uid = ctx.user.id;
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
      ...(data.professionalRoles !== undefined
        ? { professionalRoles: data.professionalRoles }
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
      ...(data.phone !== undefined ? { phone: data.phone.trim() } : {}),
      ...(data.bio !== undefined ? { bio: data.bio.trim() } : {}),
      ...(data.ambitions !== undefined ? { ambitions: data.ambitions.trim() } : {}),
      ...(data.workingStyle !== undefined
        ? { workingStyle: data.workingStyle.trim() }
        : {}),
      ...(data.availabilityLabel !== undefined
        ? { availabilityLabel: data.availabilityLabel.trim() }
        : {}),
      ...(data.pricingModel !== undefined
        ? { pricingModel: data.pricingModel.trim() }
        : {}),
      ...(data.ecosystemPrefs !== undefined
        ? { ecosystemPrefs: data.ecosystemPrefs }
        : {}),
      ...(data.onboardingStep !== undefined
        ? { onboardingStep: data.onboardingStep }
        : {}),
      ...(data.onboardingCompleted !== undefined
        ? { onboardingCompleted: data.onboardingCompleted }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(userProfiles.userId, uid));

  if (data.fullName?.trim()) {
    await db
      .update(user)
      .set({ name: data.fullName.trim(), updatedAt: new Date() })
      .where(eq(user.id, uid));
  }

  if (data.phone?.trim()) {
    await db
      .update(connectedAccounts)
      .set({
        accountLabel: data.phone.trim(),
        status: "connected",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(connectedAccounts.userId, uid),
          eq(connectedAccounts.provider, "phone")
        )
      );
  }

  if (data.skills && data.skills.length > 0) {
    const existingSkills = await db
      .select({ name: personalSkills.name })
      .from(personalSkills)
      .where(eq(personalSkills.userId, uid));
    const existingNames = new Set(existingSkills.map((s) => s.name.toLowerCase()));
    const freshSkills = data.skills.filter(
      (s) => !existingNames.has(s.name.toLowerCase())
    );
    if (freshSkills.length > 0) {
      await db.insert(personalSkills).values(
        freshSkills.slice(0, 12).map((s, idx) => ({
          id: newId("skl"),
          userId: uid,
          name: s.name.trim(),
          proficiency: s.proficiency,
          sortOrder: idx,
        }))
      );
    }
  }

  if (data.portfolioLinks && data.portfolioLinks.length > 0) {
    await db.insert(personalPortfolioItems).values(
      data.portfolioLinks.slice(0, 6).map((l) => ({
        id: newId("port"),
        userId: uid,
        title: l.title.trim(),
        mediaType: "project",
        category: "Onboarding Reference",
        summary: `Added during Individual Setup`,
        externalUrl: l.url.trim(),
        mediaUrl: "/images/cera/portfolio-wave.jpg",
        isHighlight: true,
      }))
    );
  }

  if (data.dnaHighlights && data.dnaHighlights.length > 0) {
    await db.insert(ceraProfileItems).values(
      data.dnaHighlights.slice(0, 4).map((item, i) => ({
        id: newId("cp"),
        userId: uid,
        contextType: "personal",
        category: i === 0 ? "capability" : "working_style",
        title: item.trim(),
        description: "Synthesized during CERA Individual Setup",
        tags: data.professionalRoles || [],
        sourceModule: "CERA",
        status: "confirmed",
      }))
    );
    await db.insert(ceraMemoryItems).values({
      id: newId("cmem"),
      userId: uid,
      contextType: "personal",
      title: "Personal Setup DNA",
      content: data.dnaHighlights.join(" • "),
      category: "Working Context",
      sourceLabel: "Individual Setup V01–V10",
      isActive: true,
    });
  }

  return NextResponse.json({ ok: true });
}
