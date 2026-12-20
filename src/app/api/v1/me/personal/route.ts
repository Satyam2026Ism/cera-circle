import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
  db,
  user,
  userProfiles,
  personalSkills,
  personalExperiences,
  personalPortfolioItems,
  personalCredentials,
  personalAchievements,
} from "@/db";
import { getAuthenticatedContext } from "@/lib/session";
import { newId } from "@/lib/utils";

const PatchProfileSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  designation: z.string().max(120).optional(),
  industry: z.string().max(120).optional(),
  location: z.string().max(120).optional(),
  phone: z.string().max(40).optional(),
  avatarUrl: z.string().max(1000).optional(),
  coverUrl: z.string().max(1000).optional(),
  bio: z.string().max(600).optional(),
  ambitions: z.string().max(600).optional(),
  professionalRequirements: z.string().max(600).optional(),
  selectedIndustries: z.array(z.string()).optional(),
});

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_skill"),
    name: z.string().min(1).max(60),
    proficiency: z.enum(["expert", "advanced", "intermediate"]).default("expert"),
  }),
  z.object({
    action: z.literal("update_skill"),
    id: z.string(),
    proficiency: z.enum(["expert", "advanced", "intermediate"]),
  }),
  z.object({
    action: z.literal("delete_skill"),
    id: z.string(),
  }),
  z.object({
    action: z.literal("add_experience"),
    company: z.string().min(1).max(120),
    role: z.string().min(1).max(120),
    location: z.string().max(120).default(""),
    startDate: z.string().max(40).default(""),
    endDate: z.string().max(40).default(""),
    isCurrent: z.boolean().default(false),
    description: z.string().max(500).default(""),
  }),
  z.object({
    action: z.literal("delete_experience"),
    id: z.string(),
  }),
  z.object({
    action: z.literal("add_portfolio"),
    title: z.string().min(1).max(140),
    mediaType: z.enum(["video", "pdf", "project", "image"]).default("project"),
    category: z.string().max(60).default("Case Study"),
    summary: z.string().max(400).default(""),
    mediaUrl: z.string().max(1000).default(""),
    storageFileId: z.string().nullable().optional(),
    externalUrl: z.string().max(1000).default(""),
  }),
  z.object({
    action: z.literal("delete_portfolio"),
    id: z.string(),
  }),
  z.object({
    action: z.literal("add_credential"),
    category: z.enum(["education", "certification", "legal_id", "other"]),
    title: z.string().min(1).max(140),
    issuer: z.string().max(140).default(""),
    credentialNumber: z.string().max(100).default(""),
    issueDate: z.string().max(40).default(""),
    documentFileId: z.string().nullable().optional(),
    documentName: z.string().max(200).default(""),
  }),
  z.object({
    action: z.literal("delete_credential"),
    id: z.string(),
  }),
  z.object({
    action: z.literal("add_achievement"),
    title: z.string().min(1).max(100),
    badgeKey: z.string().max(40).default("impact"),
    description: z.string().max(300).default(""),
  }),
  z.object({
    action: z.literal("delete_achievement"),
    id: z.string(),
  }),
]);

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = PatchProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid profile payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const updates = parsed.data;
  await db
    .update(userProfiles)
    .set({
      ...updates,
      updatedAt: new Date(),
    })
    .where(eq(userProfiles.userId, ctx.user.id));

  if (updates.fullName || updates.avatarUrl) {
    await db
      .update(user)
      .set({
        ...(updates.fullName ? { name: updates.fullName } : {}),
        ...(updates.avatarUrl ? { image: updates.avatarUrl } : {}),
        updatedAt: new Date(),
      })
      .where(eq(user.id, ctx.user.id));
  }

  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid personal action payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const uid = ctx.user.id;

  switch (data.action) {
    case "add_skill": {
      const id = newId("skill");
      await db.insert(personalSkills).values({
        id,
        userId: uid,
        name: data.name.trim(),
        proficiency: data.proficiency,
      });
      return NextResponse.json({ ok: true, id });
    }
    case "update_skill": {
      await db
        .update(personalSkills)
        .set({ proficiency: data.proficiency })
        .where(and(eq(personalSkills.id, data.id), eq(personalSkills.userId, uid)));
      return NextResponse.json({ ok: true });
    }
    case "delete_skill": {
      await db
        .delete(personalSkills)
        .where(and(eq(personalSkills.id, data.id), eq(personalSkills.userId, uid)));
      return NextResponse.json({ ok: true });
    }
    case "add_experience": {
      const id = newId("exp");
      await db.insert(personalExperiences).values({
        id,
        userId: uid,
        company: data.company.trim(),
        role: data.role.trim(),
        location: data.location.trim(),
        startDate: data.startDate.trim(),
        endDate: data.isCurrent ? "Present" : data.endDate.trim(),
        isCurrent: data.isCurrent,
        description: data.description.trim(),
      });
      return NextResponse.json({ ok: true, id });
    }
    case "delete_experience": {
      await db
        .delete(personalExperiences)
        .where(
          and(
            eq(personalExperiences.id, data.id),
            eq(personalExperiences.userId, uid)
          )
        );
      return NextResponse.json({ ok: true });
    }
    case "add_portfolio": {
      const id = newId("port");
      await db.insert(personalPortfolioItems).values({
        id,
        userId: uid,
        title: data.title.trim(),
        mediaType: data.mediaType,
        category: data.category.trim(),
        summary: data.summary.trim(),
        mediaUrl: data.mediaUrl,
        storageFileId: data.storageFileId || null,
        externalUrl: data.externalUrl,
      });
      return NextResponse.json({ ok: true, id });
    }
    case "delete_portfolio": {
      await db
        .delete(personalPortfolioItems)
        .where(
          and(
            eq(personalPortfolioItems.id, data.id),
            eq(personalPortfolioItems.userId, uid)
          )
        );
      return NextResponse.json({ ok: true });
    }
    case "add_credential": {
      const id = newId("cred");
      // Honest verification rule: never auto-verify credentials without human/admin review
      await db.insert(personalCredentials).values({
        id,
        userId: uid,
        category: data.category,
        title: data.title.trim(),
        issuer: data.issuer.trim(),
        credentialNumber: data.credentialNumber.trim(),
        issueDate: data.issueDate.trim(),
        documentFileId: data.documentFileId || null,
        documentName: data.documentName,
        status: "pending_review",
      });
      await db
        .update(userProfiles)
        .set({ verificationStatus: "pending", updatedAt: new Date() })
        .where(eq(userProfiles.userId, uid));
      return NextResponse.json({ ok: true, id });
    }
    case "delete_credential": {
      await db
        .delete(personalCredentials)
        .where(
          and(
            eq(personalCredentials.id, data.id),
            eq(personalCredentials.userId, uid)
          )
        );
      return NextResponse.json({ ok: true });
    }
    case "add_achievement": {
      const id = newId("ach");
      await db.insert(personalAchievements).values({
        id,
        userId: uid,
        title: data.title.trim(),
        badgeKey: data.badgeKey,
        description: data.description.trim(),
      });
      return NextResponse.json({ ok: true, id });
    }
    case "delete_achievement": {
      await db
        .delete(personalAchievements)
        .where(
          and(
            eq(personalAchievements.id, data.id),
            eq(personalAchievements.userId, uid)
          )
        );
      return NextResponse.json({ ok: true });
    }
  }
}
