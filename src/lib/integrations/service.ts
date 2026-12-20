import { and, desc, eq, isNull } from "drizzle-orm";
import {
  db,
  integrationConnections,
  integrationExecutionLogs,
  storageFiles,
  storageFileVersions,
} from "@/db";
import { checkBusinessAccess, type AuthenticatedContext } from "@/lib/session";
import { readStoredObjectBuffer } from "@/lib/storage";
import {
  decryptTokensJson,
  encryptTokensJson,
} from "@/lib/integrations/crypto";
import { listConnectorAdapters } from "@/lib/integrations/registry";
import type { ResolvedFileVersion } from "@/lib/integrations/types";

export function contextWhereConnections(
  contextType: "personal" | "business",
  userId: string,
  businessId: string | null
) {
  if (contextType === "business" && businessId) {
    return and(
      eq(integrationConnections.contextType, "business"),
      eq(integrationConnections.businessId, businessId)
    );
  }
  return and(
    eq(integrationConnections.contextType, "personal"),
    eq(integrationConnections.userId, userId),
    isNull(integrationConnections.businessId)
  );
}

export function contextWhereLogs(
  contextType: "personal" | "business",
  userId: string,
  businessId: string | null
) {
  if (contextType === "business" && businessId) {
    return and(
      eq(integrationExecutionLogs.contextType, "business"),
      eq(integrationExecutionLogs.businessId, businessId)
    );
  }
  return and(
    eq(integrationExecutionLogs.contextType, "personal"),
    eq(integrationExecutionLogs.userId, userId),
    isNull(integrationExecutionLogs.businessId)
  );
}

export function sanitizeConnectionForClient(
  row: typeof integrationConnections.$inferSelect
) {
  return {
    id: row.id,
    providerKey: row.providerKey,
    contextType: row.contextType as "personal" | "business",
    businessId: row.businessId,
    status: row.status as
      | "connected"
      | "expired"
      | "revoked"
      | "error"
      | "disconnected",
    accountLabel: row.accountLabel,
    scopes: row.scopesJson || [],
    metadata: sanitizeMetadata(row.metadataJson || {}),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function sanitizeMetadata(
  meta: Record<string, unknown>
): Record<string, unknown> {
  // Never leak any accidentally stored secret fields
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (
      k.toLowerCase().includes("token") ||
      k.toLowerCase().includes("secret")
    ) {
      continue;
    }
    clean[k] = v;
  }
  return clean;
}

export function serializeExecutionLogForClient(
  row: typeof integrationExecutionLogs.$inferSelect
) {
  return {
    id: row.id,
    connectionId: row.connectionId,
    providerKey: row.providerKey,
    contextType: row.contextType as "personal" | "business",
    businessId: row.businessId,
    actionId: row.actionId,
    taskId: row.taskId,
    projectName: row.projectName,
    enquiryId: row.enquiryId,
    idempotencyKey: row.idempotencyKey,
    status: row.status as
      | "pending_approval"
      | "running"
      | "success"
      | "failed"
      | "unknown",
    requestSummary: row.requestSummaryJson || {},
    receipt: row.receiptJson || {},
    errorMessage: row.errorMessage,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function buildConnectorCatalog() {
  return listConnectorAdapters().map((adapter) => ({
    ...adapter.meta,
    envConfigured: adapter.isEnvConfigured(),
    actions: adapter.listActions(),
  }));
}

export async function findContextConnection(params: {
  providerKey: string;
  contextType: "personal" | "business";
  userId: string;
  businessId: string | null;
}) {
  const rows = await db
    .select()
    .from(integrationConnections)
    .where(
      and(
        eq(integrationConnections.providerKey, params.providerKey),
        contextWhereConnections(
          params.contextType,
          params.userId,
          params.businessId
        )
      )
    )
    .limit(1);
  return rows[0] || null;
}

export async function resolveFileVersionForContext(
  ctx: AuthenticatedContext,
  versionId: string
): Promise<ResolvedFileVersion | null> {
  const [ver] = await db
    .select()
    .from(storageFileVersions)
    .where(eq(storageFileVersions.id, versionId))
    .limit(1);
  if (!ver) return null;

  const [file] = await db
    .select()
    .from(storageFiles)
    .where(eq(storageFiles.id, ver.fileId))
    .limit(1);
  if (!file) return null;

  if (file.contextType === "personal") {
    if (file.ownerUserId !== ctx.user.id) return null;
  } else if (file.contextType === "business" && file.businessId) {
    const access = await checkBusinessAccess(ctx.user.id, file.businessId);
    if (!access.allowed) return null;
  } else {
    return null;
  }

  const bucketType = ver.bucketType === "public" ? "public" : "private";
  const buffer = await readStoredObjectBuffer(bucketType, ver.storageKey);

  return {
    versionId: ver.id,
    fileId: file.id,
    fileName: file.name,
    versionLabel: ver.versionLabel,
    isApproved: ver.isApproved,
    mimeType: file.mimeType || "application/octet-stream",
    sizeBytes: ver.sizeBytes || buffer.length,
    storageKey: ver.storageKey,
    bucketType,
    buffer,
  };
}

export async function saveRefreshedTokens(
  connectionId: string,
  nextTokens: Record<string, unknown>
) {
  await db
    .update(integrationConnections)
    .set({
      encryptedTokensJson: encryptTokensJson(nextTokens),
      status: "connected",
      updatedAt: new Date(),
    })
    .where(eq(integrationConnections.id, connectionId));
}

export function readDecryptedTokens(
  connection: typeof integrationConnections.$inferSelect | null
): Record<string, unknown> {
  if (!connection || !connection.encryptedTokensJson) return {};
  try {
    return decryptTokensJson<Record<string, unknown>>(
      connection.encryptedTokensJson
    );
  } catch {
    return {};
  }
}

export async function loadIntegrationsForContext(params: {
  contextType: "personal" | "business";
  userId: string;
  businessId: string | null;
}) {
  const [rawConnections, rawLogs] = await Promise.all([
    db
      .select()
      .from(integrationConnections)
      .where(
        contextWhereConnections(
          params.contextType,
          params.userId,
          params.businessId
        )
      )
      .orderBy(desc(integrationConnections.updatedAt)),
    db
      .select()
      .from(integrationExecutionLogs)
      .where(
        contextWhereLogs(
          params.contextType,
          params.userId,
          params.businessId
        )
      )
      .orderBy(desc(integrationExecutionLogs.createdAt))
      .limit(50),
  ]);

  return {
    catalog: buildConnectorCatalog(),
    connections: rawConnections.map(sanitizeConnectionForClient),
    executionLogs: rawLogs.map(serializeExecutionLogForClient),
  };
}
