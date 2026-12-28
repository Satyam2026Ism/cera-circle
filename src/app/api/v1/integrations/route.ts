import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
  db,
  integrationConnections,
  integrationExecutionLogs,
  notifications,
  workTasks,
} from "@/db";
import { checkBusinessAccess, getAuthenticatedContext } from "@/lib/session";
import { newId } from "@/lib/utils";
import {
  encryptTokensJson,
  signOAuthState,
} from "@/lib/integrations/crypto";
import { getConnectorAdapter } from "@/lib/integrations/registry";
import {
  findContextConnection,
  loadIntegrationsForContext,
  readDecryptedTokens,
  resolveFileVersionForContext,
  saveRefreshedTokens,
  serializeExecutionLogForClient,
} from "@/lib/integrations/service";

export const maxDuration = 60;

export const OAUTH_STATE_COOKIE = "cera_int_oauth_state";

function resolveBaseUrl(req: NextRequest): string {
  const fwdHost = req.headers.get("x-forwarded-host");
  const fwdProto = req.headers.get("x-forwarded-proto") || "https";
  if (fwdHost) {
    return `${fwdProto}://${fwdHost}`;
  }
  return req.nextUrl.origin;
}

const IntegrationsPostSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("start_oauth"),
    providerKey: z.enum(["gmail", "slack", "youtube", "crm", "whatsapp", "instagram", "linkedin", "x", "facebook"]),
  }),
  z.object({
    action: z.literal("connect_tally"),
    companyName: z.string().min(1).max(140).default("CERA Circle Company"),
  }),
  z.object({
    action: z.literal("disconnect"),
    providerKey: z.enum(["gmail", "slack", "youtube", "tally", "crm", "whatsapp", "instagram", "linkedin", "x", "facebook"]),
  }),
  z.object({
    action: z.literal("test_connection"),
    providerKey: z.enum(["gmail", "slack", "youtube", "tally", "crm", "whatsapp", "instagram", "linkedin", "x", "facebook"]),
  }),
  z.object({
    action: z.literal("update_slack_mapping"),
    projectName: z.string().min(1).max(100),
    channelId: z.string().max(100),
  }),
  z.object({
    action: z.literal("execute"),
    providerKey: z.enum(["gmail", "slack", "youtube", "tally", "crm", "whatsapp", "instagram", "linkedin", "x", "facebook"]),
    actionId: z.string().min(1),
    idempotencyKey: z.string().min(6).max(120),
    taskId: z.string().nullable().optional(),
    projectName: z.string().nullable().optional(),
    enquiryId: z.string().nullable().optional(),
    payload: z.record(z.string(), z.unknown()).default({}),
  }),
  z.object({
    action: z.literal("manual_fallback"),
    providerKey: z.enum(["gmail", "slack", "youtube", "tally", "crm", "whatsapp", "instagram", "linkedin", "x", "facebook"]),
    taskId: z.string().nullable().optional(),
    projectName: z.string().nullable().optional(),
    proofUrl: z.string().max(500).optional(),
    proofStorageKey: z.string().max(300).optional(),
    proofFileName: z.string().max(200).optional(),
    note: z.string().max(500).default(""),
  }),
  z.object({
    action: z.literal("refresh_youtube_stats"),
    logId: z.string().min(1),
  }),
]);

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contextType =
    ctx.activeContextType === "business" && ctx.activeBusinessId
      ? "business"
      : "personal";
  const businessId = contextType === "business" ? ctx.activeBusinessId : null;

  if (contextType === "business" && businessId) {
    const access = await checkBusinessAccess(ctx.user.id, businessId);
    if (!access.allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const snapshot = await loadIntegrationsForContext({
    contextType,
    userId: ctx.user.id,
    businessId,
  });

  return NextResponse.json({
    contextType,
    businessId,
    ...snapshot,
  });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = IntegrationsPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid integration request", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const contextType =
    ctx.activeContextType === "business" && ctx.activeBusinessId
      ? "business"
      : "personal";
  const businessId = contextType === "business" ? ctx.activeBusinessId : null;
  const uid = ctx.user.id;

  if (contextType === "business" && businessId) {
    const access = await checkBusinessAccess(uid, businessId);
    if (!access.allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const baseUrl = resolveBaseUrl(req);
  const d = parsed.data;

  switch (d.action) {
    case "start_oauth": {
      const adapter = getConnectorAdapter(d.providerKey);
      if (!adapter || adapter.meta.authMode !== "oauth") {
        return NextResponse.json(
          { error: `${d.providerKey} does not support OAuth yet` },
          { status: 400 }
        );
      }
      if (!adapter.isEnvConfigured()) {
        return NextResponse.json(
          {
            error: adapter.meta.setupHint,
            setupSteps: adapter.meta.setupSteps,
          },
          { status: 400 }
        );
      }

      const nonce = newId("st");
      const stateToken = signOAuthState({
        userId: uid,
        contextType,
        businessId,
        providerKey: d.providerKey,
        nonce,
        createdAt: Date.now(),
      });

      const authUrl = adapter.getAuthUrl({ state: stateToken, baseUrl });
      const res = NextResponse.json({ authUrl });
      res.cookies.set(OAUTH_STATE_COOKIE, nonce, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 600,
        secure: process.env.NODE_ENV === "production",
      });
      return res;
    }

    case "connect_tally": {
      const existing = await findContextConnection({
        providerKey: "tally",
        contextType,
        userId: uid,
        businessId,
      });

      const metadata = {
        layer: "layer1_xml_export",
        companyName: d.companyName.trim(),
      };

      if (existing) {
        await db
          .update(integrationConnections)
          .set({
            status: "connected",
            accountLabel: d.companyName.trim(),
            scopesJson: ["tally:xml_export", "tally:csv_export"],
            metadataJson: metadata,
            updatedAt: new Date(),
          })
          .where(eq(integrationConnections.id, existing.id));
      } else {
        await db.insert(integrationConnections).values({
          id: newId("int"),
          providerKey: "tally",
          contextType,
          userId: uid,
          businessId,
          status: "connected",
          accountLabel: d.companyName.trim(),
          encryptedTokensJson: "",
          scopesJson: ["tally:xml_export", "tally:csv_export"],
          metadataJson: metadata,
        });
      }

      return NextResponse.json({ ok: true });
    }

    case "disconnect": {
      const existing = await findContextConnection({
        providerKey: d.providerKey,
        contextType,
        userId: uid,
        businessId,
      });

      if (existing) {
        await db
          .update(integrationConnections)
          .set({
            status: "disconnected",
            encryptedTokensJson: "",
            updatedAt: new Date(),
          })
          .where(eq(integrationConnections.id, existing.id));
      }

      return NextResponse.json({ ok: true });
    }

    case "test_connection": {
      const adapter = getConnectorAdapter(d.providerKey);
      const existing = await findContextConnection({
        providerKey: d.providerKey,
        contextType,
        userId: uid,
        businessId,
      });

      if (!adapter || !existing || existing.status === "disconnected") {
        return NextResponse.json(
          {
            ok: false,
            status: "error",
            message: "Connector is not linked in the active workspace.",
          },
          { status: 400 }
        );
      }

      const decrypted = readDecryptedTokens(existing);
      const result = await adapter.testConnection({
        connection: existing,
        decryptedTokens: decrypted,
        onTokensRefreshed: async (nextTokens) => {
          await saveRefreshedTokens(existing.id, nextTokens);
        },
      });

      await db
        .update(integrationConnections)
        .set({
          status: result.status,
          accountLabel: result.accountLabel || existing.accountLabel,
          metadataJson: result.metadata || existing.metadataJson,
          updatedAt: new Date(),
        })
        .where(eq(integrationConnections.id, existing.id));

      return NextResponse.json(result);
    }

    case "update_slack_mapping": {
      const existing = await findContextConnection({
        providerKey: "slack",
        contextType,
        userId: uid,
        businessId,
      });
      if (!existing || existing.status !== "connected") {
        return NextResponse.json(
          { error: "Connect Slack in this workspace first." },
          { status: 400 }
        );
      }
      const meta = (existing.metadataJson || {}) as Record<string, unknown>;
      const prevMap =
        (meta.projectChannels as Record<string, string> | undefined) || {};
      const nextMap = { ...prevMap };
      if (d.channelId.trim()) {
        nextMap[d.projectName.trim()] = d.channelId.trim();
      } else {
        delete nextMap[d.projectName.trim()];
      }
      await db
        .update(integrationConnections)
        .set({
          metadataJson: { ...meta, projectChannels: nextMap },
          updatedAt: new Date(),
        })
        .where(eq(integrationConnections.id, existing.id));

      return NextResponse.json({ ok: true, projectChannels: nextMap });
    }

    case "execute": {
      const adapter = getConnectorAdapter(d.providerKey);
      if (!adapter) {
        return NextResponse.json(
          { error: "Unknown connector provider" },
          { status: 400 }
        );
      }

      // Idempotency & Reconciliation Rule: never duplicate or blindly retry
      const [existingLog] = await db
        .select()
        .from(integrationExecutionLogs)
        .where(eq(integrationExecutionLogs.idempotencyKey, d.idempotencyKey))
        .limit(1);

      if (existingLog) {
        if (existingLog.status === "success") {
          return NextResponse.json({
            ok: true,
            deduplicated: true,
            log: serializeExecutionLogForClient(existingLog),
          });
        }
        return NextResponse.json(
          {
            ok: false,
            reconciliationRequired: true,
            error:
              existingLog.errorMessage ||
              "Previous attempt with this key did not succeed. Review details or confirm a fresh action.",
            log: serializeExecutionLogForClient(existingLog),
          },
          { status: 409 }
        );
      }

      // Validate task context ownership if taskId supplied
      let resolvedProjectName = d.projectName || null;
      let taskTitle = "";
      if (d.taskId) {
        const [task] = await db
          .select()
          .from(workTasks)
          .where(
            and(
              eq(workTasks.id, d.taskId),
              contextType === "business" && businessId
                ? and(
                    eq(workTasks.contextType, "business"),
                    eq(workTasks.businessId, businessId)
                  )
                : and(
                    eq(workTasks.contextType, "personal"),
                    eq(workTasks.ownerUserId, uid)
                  )
            )
          )
          .limit(1);
        if (!task) {
          return NextResponse.json(
            { error: "Task not found in active workspace" },
            { status: 404 }
          );
        }
        resolvedProjectName = resolvedProjectName || task.projectName;
        taskTitle = task.title;
      }

      const connection = await findContextConnection({
        providerKey: d.providerKey,
        contextType,
        userId: uid,
        businessId,
      });

      const logId = newId("log");
      await db.insert(integrationExecutionLogs).values({
        id: logId,
        connectionId: connection?.id || null,
        providerKey: d.providerKey,
        contextType,
        userId: uid,
        businessId,
        actionId: d.actionId,
        taskId: d.taskId || null,
        projectName: resolvedProjectName,
        enquiryId: d.enquiryId || null,
        idempotencyKey: d.idempotencyKey,
        status: "running",
        requestSummaryJson: {
          ...d.payload,
          taskTitle,
        },
        receiptJson: {},
        errorMessage: "",
        executedById: uid,
      });

      const decrypted = readDecryptedTokens(connection);
      const execResult = await adapter.executeAction({
        connection,
        decryptedTokens: decrypted,
        actionId: d.actionId,
        payload: { ...d.payload, taskTitle },
        idempotencyKey: d.idempotencyKey,
        logId,
        baseUrl,
        userId: uid,
        contextType,
        businessId,
        taskId: d.taskId,
        projectName: resolvedProjectName,
        resolveFileVersion: (versionId) =>
          resolveFileVersionForContext(ctx, versionId),
        onTokensRefreshed: connection
          ? async (nextTokens) => {
              await saveRefreshedTokens(connection.id, nextTokens);
            }
          : undefined,
      });

      await db
        .update(integrationExecutionLogs)
        .set({
          status: execResult.status,
          receiptJson: execResult.receipt || {},
          errorMessage: execResult.errorMessage || "",
          updatedAt: new Date(),
        })
        .where(eq(integrationExecutionLogs.id, logId));

      if (execResult.ok && execResult.markTaskApprovalPending && d.taskId) {
        await db
          .update(workTasks)
          .set({ approvalStatus: "pending_approval" })
          .where(eq(workTasks.id, d.taskId));
      }

      if (execResult.ok && execResult.notificationTitle) {
        await db.insert(notifications).values({
          id: newId("notif"),
          userId: uid,
          contextType,
          businessId,
          title: execResult.notificationTitle,
          body: execResult.notificationBody || execResult.summary,
          category: `integration_${d.providerKey}`,
        });
      }

      const [updatedLog] = await db
        .select()
        .from(integrationExecutionLogs)
        .where(eq(integrationExecutionLogs.id, logId))
        .limit(1);

      return NextResponse.json(
        {
          ok: execResult.ok,
          summary: execResult.summary,
          error: execResult.errorMessage || null,
          log: updatedLog ? serializeExecutionLogForClient(updatedLog) : null,
        },
        { status: execResult.ok ? 200 : 422 }
      );
    }

    case "manual_fallback": {
      if (
        !d.proofUrl?.trim() &&
        !d.proofStorageKey?.trim() &&
        !d.note.trim()
      ) {
        return NextResponse.json(
          { error: "Provide an external proof URL, uploaded file, or completion note." },
          { status: 400 }
        );
      }

      const logId = newId("log");
      const receipt = {
        mode: "manual_fallback",
        provider: d.providerKey,
        proofUrl: d.proofUrl?.trim() || null,
        proofStorageKey: d.proofStorageKey?.trim() || null,
        proofFileName: d.proofFileName?.trim() || null,
        note: d.note.trim(),
        attachedAt: new Date().toISOString(),
      };

      await db.insert(integrationExecutionLogs).values({
        id: logId,
        connectionId: null,
        providerKey: d.providerKey,
        contextType,
        userId: uid,
        businessId,
        actionId: "manual_fallback",
        taskId: d.taskId || null,
        projectName: d.projectName || null,
        enquiryId: null,
        idempotencyKey: `manual_${newId("key")}`,
        status: "success",
        requestSummaryJson: { note: d.note.trim() },
        receiptJson: receipt,
        errorMessage: "",
        executedById: uid,
      });

      const [savedLog] = await db
        .select()
        .from(integrationExecutionLogs)
        .where(eq(integrationExecutionLogs.id, logId))
        .limit(1);

      return NextResponse.json({
        ok: true,
        log: savedLog ? serializeExecutionLogForClient(savedLog) : null,
      });
    }

    case "refresh_youtube_stats": {
      const [logRow] = await db
        .select()
        .from(integrationExecutionLogs)
        .where(eq(integrationExecutionLogs.id, d.logId))
        .limit(1);

      if (
        !logRow ||
        logRow.providerKey !== "youtube" ||
        logRow.contextType !== contextType ||
        (contextType === "business"
          ? logRow.businessId !== businessId
          : logRow.userId !== uid)
      ) {
        return NextResponse.json(
          { error: "YouTube receipt not found in this workspace." },
          { status: 404 }
        );
      }

      const videoId = String(
        (logRow.receiptJson as { videoId?: string }).videoId || ""
      );
      if (!videoId) {
        return NextResponse.json(
          { error: "No videoId recorded on this execution log." },
          { status: 400 }
        );
      }

      const adapter = getConnectorAdapter("youtube")!;
      const connection = await findContextConnection({
        providerKey: "youtube",
        contextType,
        userId: uid,
        businessId,
      });
      const result = await adapter.executeAction({
        connection,
        decryptedTokens: readDecryptedTokens(connection),
        actionId: "sync_video_stats",
        payload: { videoId },
        idempotencyKey: `stats_${d.logId}_${Date.now()}`,
        logId: d.logId,
        baseUrl,
        userId: uid,
        contextType,
        businessId,
        resolveFileVersion: (versionId) =>
          resolveFileVersionForContext(ctx, versionId),
        onTokensRefreshed: connection
          ? async (nextTokens) => {
              await saveRefreshedTokens(connection.id, nextTokens);
            }
          : undefined,
      });

      if (!result.ok || !result.receipt) {
        return NextResponse.json(
          { error: result.errorMessage || "Could not refresh stats" },
          { status: 422 }
        );
      }

      const mergedReceipt = {
        ...(logRow.receiptJson || {}),
        ...result.receipt,
      };
      await db
        .update(integrationExecutionLogs)
        .set({ receiptJson: mergedReceipt, updatedAt: new Date() })
        .where(eq(integrationExecutionLogs.id, logRow.id));

      return NextResponse.json({ ok: true, receipt: mergedReceipt });
    }
  }
}

export { encryptTokensJson };
