import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import * as fs from "fs/promises";
import * as path from "path";

export type BucketType = "private" | "public";

const LOCAL_STORAGE_ROOT = path.resolve(process.cwd(), ".local-storage");

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_PRIVATE_BUCKET?.trim()
  );
}

function getR2Client(): S3Client {
  const accountId = process.env.R2_ACCOUNT_ID!;
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });
}

function getBucketName(bucketType: BucketType): string {
  if (bucketType === "public" && process.env.R2_PUBLIC_BUCKET?.trim()) {
    return process.env.R2_PUBLIC_BUCKET.trim();
  }
  return process.env.R2_PRIVATE_BUCKET?.trim() || "cera-private";
}

export function sanitizeStorageKey(key: string): string {
  return key
    .replace(/\\/g, "/")
    .replace(/\.\.+/g, "")
    .replace(/^\/+/, "")
    .replace(/[^a-zA-Z0-9._/-]/g, "_");
}

function resolveLocalPath(bucketType: BucketType, key: string): string {
  const safeKey = sanitizeStorageKey(key);
  const root = path.resolve(LOCAL_STORAGE_ROOT, bucketType);
  const target = path.resolve(root, safeKey);
  if (!target.startsWith(root)) {
    throw new Error("Invalid storage key path");
  }
  return target;
}

export async function createPresignedUpload(params: {
  key: string;
  contentType: string;
  bucketType: BucketType;
}): Promise<{
  provider: "r2" | "local";
  uploadUrl: string;
  key: string;
  publicUrl: string | null;
}> {
  const safeKey = sanitizeStorageKey(params.key);

  if (isR2Configured()) {
    const client = getR2Client();
    const bucket = getBucketName(params.bucketType);
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: safeKey,
      ContentType: params.contentType,
    });
    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
    const publicBase = process.env.R2_PUBLIC_URL?.trim()?.replace(/\/+$/, "");
    const publicUrl =
      params.bucketType === "public" && publicBase
        ? `${publicBase}/${safeKey}`
        : null;

    return {
      provider: "r2",
      uploadUrl,
      key: safeKey,
      publicUrl,
    };
  }

  // Local fallback before R2 keys are provided
  const publicUrl =
    params.bucketType === "public"
      ? `/api/v1/storage/public/${safeKey}`
      : null;

  return {
    provider: "local",
    uploadUrl: `/api/v1/storage/local-upload?bucket=${params.bucketType}&key=${encodeURIComponent(
      safeKey
    )}`,
    key: safeKey,
    publicUrl,
  };
}

export async function createPresignedDownload(params: {
  key: string;
  bucketType: BucketType;
  fileName?: string;
}): Promise<string> {
  const safeKey = sanitizeStorageKey(params.key);

  if (isR2Configured()) {
    if (params.bucketType === "public" && process.env.R2_PUBLIC_URL?.trim()) {
      return `${process.env.R2_PUBLIC_URL.trim().replace(/\/+$/, "")}/${safeKey}`;
    }
    const client = getR2Client();
    const bucket = getBucketName(params.bucketType);
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: safeKey,
      ResponseContentDisposition: params.fileName
        ? `inline; filename="${params.fileName.replace(/"/g, "")}"`
        : undefined,
    });
    return getSignedUrl(client, command, { expiresIn: 300 });
  }

  return `/api/v1/storage/local-file?bucket=${params.bucketType}&key=${encodeURIComponent(
    safeKey
  )}`;
}

export async function writeLocalObject(
  bucketType: BucketType,
  key: string,
  buffer: Buffer
): Promise<void> {
  const target = resolveLocalPath(bucketType, key);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer);
}

export async function readLocalObject(
  bucketType: BucketType,
  key: string
): Promise<Buffer> {
  const target = resolveLocalPath(bucketType, key);
  return fs.readFile(target);
}

export async function readStoredObjectBuffer(
  bucketType: BucketType,
  key: string
): Promise<Buffer> {
  const safeKey = sanitizeStorageKey(key);
  if (isR2Configured()) {
    const client = getR2Client();
    const bucket = getBucketName(bucketType);
    const res = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: safeKey,
      })
    );
    const bytes = await res.Body?.transformToByteArray();
    if (!bytes) {
      throw new Error("Empty object body returned from R2");
    }
    return Buffer.from(bytes);
  }
  return readLocalObject(bucketType, safeKey);
}

export async function putStoredObjectBuffer(
  bucketType: BucketType,
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<{ key: string; publicUrl: string | null }> {
  const safeKey = sanitizeStorageKey(key);
  if (isR2Configured()) {
    const client = getR2Client();
    const bucket = getBucketName(bucketType);
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: safeKey,
        Body: buffer,
        ContentType: contentType,
      })
    );
    const publicBase = process.env.R2_PUBLIC_URL?.trim()?.replace(/\/+$/, "");
    return {
      key: safeKey,
      publicUrl:
        bucketType === "public" && publicBase ? `${publicBase}/${safeKey}` : null,
    };
  }
  await writeLocalObject(bucketType, safeKey, buffer);
  return {
    key: safeKey,
    publicUrl:
      bucketType === "public" ? `/api/v1/storage/public/${safeKey}` : null,
  };
}

export async function deleteStoredObject(
  bucketType: BucketType,
  key: string
): Promise<void> {
  const safeKey = sanitizeStorageKey(key);
  if (isR2Configured()) {
    const client = getR2Client();
    const bucket = getBucketName(bucketType);
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: safeKey,
      })
    );
    return;
  }

  try {
    const target = resolveLocalPath(bucketType, safeKey);
    await fs.unlink(target);
  } catch {
    // Ignore missing local files
  }
}
