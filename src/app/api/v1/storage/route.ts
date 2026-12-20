import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, storageFiles, storageFileVersions } from "@/db";
import { checkBusinessAccess, getAuthenticatedContext } from "@/lib/session";
import {
  createPresignedDownload,
  createPresignedUpload,
  deleteStoredObject,
  sanitizeStorageKey,
} from "@/lib/storage";
import { newId } from "@/lib/utils";

const StorageActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("presign"),
    fileName: z.string().min(1).max(200),
    mimeType: z.string().max(120).default("application/octet-stream"),
    bucketType: z.enum(["private", "public"]).default("private"),
    contextType: z.enum(["personal", "business"]).optional(),
    businessId: z.string().nullable().optional(),
    category: z.string().max(60).default("storage"),
  }),
  z.object({
    action: z.literal("commit"),
    fileId: z.string().optional(), // Provide fileId when uploading a new version of an existing file!
    name: z.string().min(1).max(200),
    mimeType: z.string().max(120).default("application/octet-stream"),
    sizeBytes: z.number().int().min(0).default(0),
    folder: z.string().max(60).default("General"),
    bucketType: z.enum(["private", "public"]).default("private"),
    contextType: z.enum(["personal", "business"]).optional(),
    businessId: z.string().nullable().optional(),
    storageKey: z.string().min(1),
    changeNote: z.string().max(240).default("Initial upload"),
    linkedEntityType: z.string().nullable().optional(),
    linkedEntityId: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("approve_version"),
    versionId: z.string(),
  }),
  z.object({
    action: z.literal("rename"),
    fileId: z.string(),
    name: z.string().min(1).max(200),
  }),
  z.object({
    action: z.literal("toggle_share"),
    fileId: z.string(),
    isShared: z.boolean(),
  }),
  z.object({
    action: z.literal("download_url"),
    versionId: z.string(),
  }),
  z.object({
    action: z.literal("delete_file"),
    fileId: z.string(),
  }),
]);

async function verifyFileAccess(
  userId: string,
  file: typeof storageFiles.$inferSelect
): Promise<boolean> {
  if (file.contextType === "personal") {
    return file.ownerUserId === userId;
  }
  if (file.contextType === "business" && file.businessId) {
    const access = await checkBusinessAccess(userId, file.businessId);
    return access.allowed;
  }
  return false;
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = StorageActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid storage request", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const uid = ctx.user.id;

  switch (d.action) {
    case "presign": {
      const targetContext = d.contextType || ctx.activeContextType;
      const targetBizId =
        targetContext === "business"
          ? d.businessId || ctx.activeBusinessId
          : null;

      if (targetContext === "business") {
        if (!targetBizId) {
          return NextResponse.json(
            { error: "No active business workspace selected" },
            { status: 400 }
          );
        }
        const access = await checkBusinessAccess(uid, targetBizId);
        if (!access.allowed) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      }

      const safeName = sanitizeStorageKey(d.fileName);
      const uniquePrefix = newId("obj");
      const scopeSegment =
        targetContext === "business" && targetBizId
          ? `business/${targetBizId}`
          : `personal/${uid}`;
      const key = `${scopeSegment}/${sanitizeStorageKey(d.category)}/${uniquePrefix}-${safeName}`;

      const presigned = await createPresignedUpload({
        key,
        contentType: d.mimeType,
        bucketType: d.bucketType,
      });

      return NextResponse.json(presigned);
    }

    case "commit": {
      const targetContext = d.contextType || ctx.activeContextType;
      const targetBizId =
        targetContext === "business"
          ? d.businessId || ctx.activeBusinessId
          : null;

      if (targetContext === "business") {
        if (!targetBizId) {
          return NextResponse.json(
            { error: "No active business workspace selected" },
            { status: 400 }
          );
        }
        const access = await checkBusinessAccess(uid, targetBizId);
        if (!access.allowed) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      }

      const expectedPrefix =
        targetContext === "business" && targetBizId
          ? `business/${targetBizId}/`
          : `personal/${uid}/`;
      const cleanKey = sanitizeStorageKey(d.storageKey);
      if (!cleanKey.startsWith(expectedPrefix)) {
        return NextResponse.json(
          { error: "Storage object scope does not match target workspace context" },
          { status: 403 }
        );
      }

      if (d.fileId) {
        // Uploading a new version of an existing file (Version Protection: never overwrite approved versions!)
        const [existingFile] = await db
          .select()
          .from(storageFiles)
          .where(eq(storageFiles.id, d.fileId))
          .limit(1);

        if (!existingFile || !(await verifyFileAccess(uid, existingFile))) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const existingVersions = await db
          .select()
          .from(storageFileVersions)
          .where(eq(storageFileVersions.fileId, d.fileId))
          .orderBy(desc(storageFileVersions.versionMajor), desc(storageFileVersions.versionMinor));

        const latest = existingVersions[0];
        let nextMajor = latest ? latest.versionMajor : 1;
        let nextMinor = latest ? latest.versionMinor + 1 : 0;

        // If latest version is approved/locked, bump major version (e.g., v1.0 -> v2.0)
        if (latest?.isApproved) {
          nextMajor = latest.versionMajor + 1;
          nextMinor = 0;
        }

        const versionId = newId("ver");
        const versionLabel = `v${nextMajor}.${nextMinor}`;

        await db.insert(storageFileVersions).values({
          id: versionId,
          fileId: d.fileId,
          versionLabel,
          versionMajor: nextMajor,
          versionMinor: nextMinor,
          storageKey: d.storageKey,
          bucketType: d.bucketType,
          sizeBytes: d.sizeBytes,
          uploadedByUserId: uid,
          isApproved: false,
          changeNote: d.changeNote.trim() || `Uploaded ${versionLabel}`,
        });

        await db
          .update(storageFiles)
          .set({ updatedAt: new Date() })
          .where(eq(storageFiles.id, d.fileId));

        return NextResponse.json({
          ok: true,
          fileId: d.fileId,
          versionId,
          versionLabel,
        });
      }

      const fileId = newId("file");
      const versionId = newId("ver");

      await db.insert(storageFiles).values({
        id: fileId,
        contextType: targetContext,
        ownerUserId: uid,
        businessId: targetBizId,
        folder: d.folder.trim() || "General",
        name: d.name.trim(),
        mimeType: d.mimeType,
        linkedEntityType: d.linkedEntityType || null,
        linkedEntityId: d.linkedEntityId || null,
      });

      await db.insert(storageFileVersions).values({
        id: versionId,
        fileId,
        versionLabel: "v1.0",
        versionMajor: 1,
        versionMinor: 0,
        storageKey: d.storageKey,
        bucketType: d.bucketType,
        sizeBytes: d.sizeBytes,
        uploadedByUserId: uid,
        isApproved: false,
        changeNote: d.changeNote.trim() || "Initial upload",
      });

      return NextResponse.json({
        ok: true,
        fileId,
        versionId,
        versionLabel: "v1.0",
      });
    }

    case "approve_version": {
      const [ver] = await db
        .select()
        .from(storageFileVersions)
        .where(eq(storageFileVersions.id, d.versionId))
        .limit(1);

      if (!ver) {
        return NextResponse.json({ error: "Version not found" }, { status: 404 });
      }

      const [file] = await db
        .select()
        .from(storageFiles)
        .where(eq(storageFiles.id, ver.fileId))
        .limit(1);

      if (!file || !(await verifyFileAccess(uid, file))) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      await db
        .update(storageFileVersions)
        .set({
          isApproved: true,
          approvedByUserId: uid,
          approvedAt: new Date(),
        })
        .where(eq(storageFileVersions.id, ver.id));

      return NextResponse.json({ ok: true });
    }

    case "rename": {
      const [file] = await db
        .select()
        .from(storageFiles)
        .where(eq(storageFiles.id, d.fileId))
        .limit(1);

      if (!file || !(await verifyFileAccess(uid, file))) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      await db
        .update(storageFiles)
        .set({ name: d.name.trim(), updatedAt: new Date() })
        .where(eq(storageFiles.id, file.id));

      return NextResponse.json({ ok: true });
    }

    case "toggle_share": {
      const [file] = await db
        .select()
        .from(storageFiles)
        .where(eq(storageFiles.id, d.fileId))
        .limit(1);

      if (!file || !(await verifyFileAccess(uid, file))) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      await db
        .update(storageFiles)
        .set({ isShared: d.isShared, updatedAt: new Date() })
        .where(eq(storageFiles.id, file.id));

      return NextResponse.json({ ok: true });
    }

    case "download_url": {
      const [ver] = await db
        .select()
        .from(storageFileVersions)
        .where(eq(storageFileVersions.id, d.versionId))
        .limit(1);

      if (!ver) {
        return NextResponse.json({ error: "Version not found" }, { status: 404 });
      }

      const [file] = await db
        .select()
        .from(storageFiles)
        .where(eq(storageFiles.id, ver.fileId))
        .limit(1);

      if (!file || !(await verifyFileAccess(uid, file))) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const url = await createPresignedDownload({
        key: ver.storageKey,
        bucketType: ver.bucketType === "public" ? "public" : "private",
        fileName: file.name,
      });

      return NextResponse.json({ url });
    }

    case "delete_file": {
      const [file] = await db
        .select()
        .from(storageFiles)
        .where(eq(storageFiles.id, d.fileId))
        .limit(1);

      if (!file || !(await verifyFileAccess(uid, file))) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const versions = await db
        .select()
        .from(storageFileVersions)
        .where(eq(storageFileVersions.fileId, file.id));

      if (versions.some((v) => v.isApproved)) {
        return NextResponse.json(
          {
            error:
              "Approved versions are protected by audit policy and cannot be deleted.",
          },
          { status: 400 }
        );
      }

      for (const v of versions) {
        await deleteStoredObject(
          v.bucketType === "public" ? "public" : "private",
          v.storageKey
        );
      }

      await db.delete(storageFiles).where(eq(storageFiles.id, file.id));
      return NextResponse.json({ ok: true });
    }
  }
}
