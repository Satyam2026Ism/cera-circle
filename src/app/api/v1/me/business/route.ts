import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
  db,
  businesses,
  businessMemberships,
  businessCredentials,
  businessPortfolioItems,
  businessDepartments,
  businessRoles,
  ceraMemoryItems,
  userProfiles,
} from "@/db";
import {
  checkBusinessAccess,
  getAuthenticatedContext,
  hasBusinessPermission,
} from "@/lib/session";
import { newId, slugify } from "@/lib/utils";

const CreateBusinessSchema = z.object({
  name: z.string().min(2).max(140),
  industry: z.string().min(1).max(120),
  companyType: z.enum(["startup", "sme", "enterprise", "other"]).default("startup"),
  location: z.string().max(140).default(""),
  website: z.string().max(240).default(""),
  shortDescription: z.string().max(600).default(""),
  logoUrl: z.string().max(1000).default(""),
  serviceCategories: z.array(z.string()).optional(),
  productLines: z.array(z.string()).optional(),
  highlights: z
    .array(z.object({ title: z.string(), subtitle: z.string(), icon: z.string() }))
    .optional(),
  departments: z
    .array(
      z.object({
        name: z.string().min(1).max(100),
        description: z.string().max(240).default(""),
        bannerUrl: z.string().max(500).default(""),
        roles: z
          .array(
            z.object({
              title: z.string().min(1).max(100),
              responsibilities: z.string().max(300).default(""),
              skills: z.array(z.string()).default([]),
            })
          )
          .default([]),
      })
    )
    .optional(),
  dnaSummary: z.string().max(800).optional(),
  isDraft: z.boolean().default(false),
  switchActive: z.boolean().default(true),
});

const PatchBusinessSchema = z.object({
  businessId: z.string().min(1),
  name: z.string().min(2).max(140).optional(),
  logoUrl: z.string().max(1000).optional(),
  coverUrl: z.string().max(1000).optional(),
  industry: z.string().max(120).optional(),
  companyType: z.enum(["startup", "sme", "enterprise", "other"]).optional(),
  location: z.string().max(140).optional(),
  website: z.string().max(240).optional(),
  shortDescription: z.string().max(400).optional(),
  establishedYear: z.string().max(10).optional(),
  teamSizeLabel: z.string().max(40).optional(),
  fteCount: z.number().int().min(1).optional(),
  monthlyCapacityLabel: z.string().max(80).optional(),
  productsCount: z.number().int().min(0).optional(),
  clientsCount: z.number().int().min(0).optional(),
  projectsCount: z.number().int().min(0).optional(),
  locationsCount: z.number().int().min(1).optional(),
  serviceCategories: z.array(z.string()).optional(),
  productLines: z.array(z.string()).optional(),
  equipmentList: z.array(z.string()).optional(),
  facilitiesList: z.array(z.string()).optional(),
  officeLocations: z.array(z.string()).optional(),
  serviceAreas: z.array(z.string()).optional(),
  majorClients: z.array(z.string()).optional(),
  highlights: z
    .array(z.object({ title: z.string(), subtitle: z.string(), icon: z.string() }))
    .optional(),
  isDraft: z.boolean().optional(),
});

const BusinessSubActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_credential"),
    businessId: z.string(),
    category: z.enum(["registration", "iso", "cmmi", "tax", "other"]),
    title: z.string().min(1).max(140),
    subtitle: z.string().max(160).default(""),
    registrationCode: z.string().max(100).default(""),
    documentFileId: z.string().nullable().optional(),
    documentName: z.string().max(200).default(""),
  }),
  z.object({
    action: z.literal("delete_credential"),
    businessId: z.string(),
    id: z.string(),
  }),
  z.object({
    action: z.literal("add_portfolio"),
    businessId: z.string(),
    title: z.string().min(1).max(140),
    sector: z.string().max(80).default("Enterprise"),
    mediaType: z.enum(["project", "case_study", "video", "image"]).default("project"),
    summary: z.string().max(400).default(""),
    mediaUrl: z.string().max(1000).default(""),
    storageFileId: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("delete_portfolio"),
    businessId: z.string(),
    id: z.string(),
  }),
  z.object({
    action: z.literal("save_departments_roles"),
    businessId: z.string(),
    departments: z.array(
      z.object({
        id: z.string().optional(),
        name: z.string().min(1).max(100),
        description: z.string().max(240).default(""),
        bannerUrl: z.string().max(500).default(""),
        isApproved: z.boolean().default(true),
        roles: z
          .array(
            z.object({
              title: z.string().min(1).max(100),
              responsibilities: z.string().max(300).default(""),
              skills: z.array(z.string()).default([]),
            })
          )
          .default([]),
      })
    ),
  }),
  z.object({
    action: z.literal("add_department"),
    businessId: z.string(),
    name: z.string().min(1).max(100),
    description: z.string().max(240).default(""),
  }),
  z.object({
    action: z.literal("delete_department"),
    businessId: z.string(),
    id: z.string(),
  }),
  z.object({
    action: z.literal("add_role"),
    businessId: z.string(),
    departmentId: z.string(),
    title: z.string().min(1).max(100),
    responsibilities: z.string().max(300).default(""),
    skills: z.array(z.string()).default([]),
  }),
  z.object({
    action: z.literal("delete_role"),
    businessId: z.string(),
    id: z.string(),
  }),
]);

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);

  // Check if it's a sub-action (credential / portfolio) vs creating a business
  if (body && typeof body.action === "string") {
    const parsedAction = BusinessSubActionSchema.safeParse(body);
    if (!parsedAction.success) {
      return NextResponse.json(
        { error: "Invalid business action", issues: parsedAction.error.issues },
        { status: 400 }
      );
    }

    const d = parsedAction.data;
    const access = await checkBusinessAccess(ctx.user.id, d.businessId);
    if (!access.allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (d.action === "add_credential") {
      if (!hasBusinessPermission(access.permissions, "credentials")) {
        return NextResponse.json({ error: "Missing credentials permission" }, { status: 403 });
      }
      const id = newId("bcred");
      await db.insert(businessCredentials).values({
        id,
        businessId: d.businessId,
        category: d.category,
        title: d.title.trim(),
        subtitle: d.subtitle.trim(),
        registrationCode: d.registrationCode.trim(),
        documentFileId: d.documentFileId || null,
        documentName: d.documentName,
        status: "pending_review",
      });
      return NextResponse.json({ ok: true, id });
    }

    if (d.action === "delete_credential") {
      if (!hasBusinessPermission(access.permissions, "credentials")) {
        return NextResponse.json({ error: "Missing credentials permission" }, { status: 403 });
      }
      await db
        .delete(businessCredentials)
        .where(
          and(
            eq(businessCredentials.id, d.id),
            eq(businessCredentials.businessId, d.businessId)
          )
        );
      return NextResponse.json({ ok: true });
    }

    if (d.action === "add_portfolio") {
      if (!hasBusinessPermission(access.permissions, "portfolio")) {
        return NextResponse.json({ error: "Missing portfolio permission" }, { status: 403 });
      }
      const id = newId("bport");
      await db.insert(businessPortfolioItems).values({
        id,
        businessId: d.businessId,
        title: d.title.trim(),
        sector: d.sector.trim(),
        mediaType: d.mediaType,
        summary: d.summary.trim(),
        mediaUrl: d.mediaUrl,
        storageFileId: d.storageFileId || null,
      });
      return NextResponse.json({ ok: true, id });
    }

    if (d.action === "delete_portfolio") {
      if (!hasBusinessPermission(access.permissions, "portfolio")) {
        return NextResponse.json({ error: "Missing portfolio permission" }, { status: 403 });
      }
      await db
        .delete(businessPortfolioItems)
        .where(
          and(
            eq(businessPortfolioItems.id, d.id),
            eq(businessPortfolioItems.businessId, d.businessId)
          )
        );
      return NextResponse.json({ ok: true });
    }

    if (d.action === "save_departments_roles") {
      if (!hasBusinessPermission(access.permissions, "admin")) {
        return NextResponse.json({ error: "Admin permission required" }, { status: 403 });
      }
      await db
        .delete(businessDepartments)
        .where(eq(businessDepartments.businessId, d.businessId));

      for (let i = 0; i < d.departments.length; i++) {
        const dept = d.departments[i];
        const deptId = newId("bdept");
        await db.insert(businessDepartments).values({
          id: deptId,
          businessId: d.businessId,
          name: dept.name.trim(),
          description: dept.description.trim(),
          bannerUrl: dept.bannerUrl || "/images/cera/hero-skyline.jpg",
          sortOrder: i,
          isApproved: dept.isApproved,
        });
        if (dept.roles.length > 0) {
          await db.insert(businessRoles).values(
            dept.roles.map((r) => ({
              id: newId("brole"),
              businessId: d.businessId,
              departmentId: deptId,
              title: r.title.trim(),
              responsibilities: r.responsibilities.trim(),
              skillsJson: r.skills,
            }))
          );
        }
      }
      return NextResponse.json({ ok: true });
    }

    if (d.action === "add_department") {
      if (!hasBusinessPermission(access.permissions, "admin")) {
        return NextResponse.json({ error: "Admin permission required" }, { status: 403 });
      }
      const id = newId("bdept");
      await db.insert(businessDepartments).values({
        id,
        businessId: d.businessId,
        name: d.name.trim(),
        description: d.description.trim(),
        bannerUrl: "/images/cera/portfolio-wave.jpg",
        sortOrder: 99,
        isApproved: true,
      });
      return NextResponse.json({ ok: true, id });
    }

    if (d.action === "delete_department") {
      if (!hasBusinessPermission(access.permissions, "admin")) {
        return NextResponse.json({ error: "Admin permission required" }, { status: 403 });
      }
      await db
        .delete(businessDepartments)
        .where(
          and(
            eq(businessDepartments.id, d.id),
            eq(businessDepartments.businessId, d.businessId)
          )
        );
      return NextResponse.json({ ok: true });
    }

    if (d.action === "add_role") {
      if (!hasBusinessPermission(access.permissions, "admin")) {
        return NextResponse.json({ error: "Admin permission required" }, { status: 403 });
      }
      const id = newId("brole");
      await db.insert(businessRoles).values({
        id,
        businessId: d.businessId,
        departmentId: d.departmentId,
        title: d.title.trim(),
        responsibilities: d.responsibilities.trim(),
        skillsJson: d.skills,
      });
      return NextResponse.json({ ok: true, id });
    }

    if (d.action === "delete_role") {
      if (!hasBusinessPermission(access.permissions, "admin")) {
        return NextResponse.json({ error: "Admin permission required" }, { status: 403 });
      }
      await db
        .delete(businessRoles)
        .where(
          and(
            eq(businessRoles.id, d.id),
            eq(businessRoles.businessId, d.businessId)
          )
        );
      return NextResponse.json({ ok: true });
    }
  }

  const parsed = CreateBusinessSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid business fields", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const businessId = newId("biz");
  const baseSlug = slugify(d.name);

  await db.insert(businesses).values({
    id: businessId,
    ownerId: ctx.user.id,
    name: d.name.trim(),
    slug: `${baseSlug}-${businessId.slice(-4)}`,
    industry: d.industry,
    companyType: d.companyType,
    location: d.location.trim(),
    website: d.website.trim(),
    shortDescription: d.shortDescription.trim(),
    logoUrl: d.logoUrl,
    officeLocations: d.location.trim() ? [d.location.trim()] : [],
    serviceAreas: d.location.trim() ? [d.location.trim()] : ["India"],
    serviceCategories: d.serviceCategories || [],
    productLines: d.productLines || [],
    highlights:
      d.highlights && d.highlights.length > 0
        ? d.highlights
        : [
            { title: "Accountable Execution", subtitle: "Structured delivery", icon: "award" },
            { title: "Verified Identity", subtitle: "Transparent terms", icon: "shield" },
          ],
    isDraft: d.isDraft,
    verificationStatus: "unverified",
  });

  if (d.departments && d.departments.length > 0) {
    for (let i = 0; i < d.departments.length; i++) {
      const dept = d.departments[i];
      const deptId = newId("bdept");
      await db.insert(businessDepartments).values({
        id: deptId,
        businessId,
        name: dept.name.trim(),
        description: dept.description.trim(),
        bannerUrl: dept.bannerUrl || "/images/cera/hero-skyline.jpg",
        sortOrder: i,
        isApproved: true,
      });
      if (dept.roles && dept.roles.length > 0) {
        await db.insert(businessRoles).values(
          dept.roles.map((r) => ({
            id: newId("brole"),
            businessId,
            departmentId: deptId,
            title: r.title.trim(),
            responsibilities: r.responsibilities.trim(),
            skillsJson: r.skills,
          }))
        );
      }
    }
  }

  if (d.dnaSummary?.trim()) {
    await db.insert(ceraMemoryItems).values({
      id: newId("cmem"),
      userId: ctx.user.id,
      contextType: "business",
      businessId,
      title: `${d.name.trim()} Business DNA`,
      content: d.dnaSummary.trim(),
      category: "Working Context",
      sourceLabel: "Business Setup Journey",
      isActive: true,
    });
  }

  await db.insert(businessMemberships).values({
    id: newId("mem"),
    businessId,
    userId: ctx.user.id,
    invitedEmail: ctx.user.email,
    displayName: ctx.user.name,
    title: "Account Owner",
    department: "Leadership",
    role: "owner",
    permissions: [
      "full_access",
      "admin",
      "projects",
      "clients",
      "offers",
      "portfolio",
      "credentials",
    ],
    status: "active",
  });

  if (d.switchActive && !d.isDraft) {
    await db
      .update(userProfiles)
      .set({
        activeContextType: "business",
        activeBusinessId: businessId,
        updatedAt: new Date(),
      })
      .where(eq(userProfiles.userId, ctx.user.id));
  }

  return NextResponse.json({ ok: true, id: businessId });
}

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = PatchBusinessSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid business update payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { businessId, ...updates } = parsed.data;
  const access = await checkBusinessAccess(ctx.user.id, businessId);
  if (!access.allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!hasBusinessPermission(access.permissions, "admin")) {
    return NextResponse.json(
      { error: "Forbidden: Admin or Full Access permission required" },
      { status: 403 }
    );
  }

  await db
    .update(businesses)
    .set({
      ...updates,
      updatedAt: new Date(),
    })
    .where(eq(businesses.id, businessId));

  return NextResponse.json({ ok: true });
}
