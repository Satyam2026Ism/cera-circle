import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import {
  db,
  integrationConnections,
  integrationExecutionLogs,
  notifications,
  workTasks,
} from "@/db";
import { newId } from "@/lib/utils";
import { verifySlackSignature } from "@/lib/integrations/adapters/slack.adapter";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  if (!verifySlackSignature(req.headers, rawBody)) {
    return NextResponse.json(
      { error: "Invalid Slack request signature" },
      { status: 401 }
    );
  }

  const params = new URLSearchParams(rawBody);
  const rawPayload = params.get("payload");
  if (!rawPayload) {
    return NextResponse.json({ ok: true });
  }

  let payload: {
    type?: string;
    team?: { id?: string; domain?: string };
    user?: { id?: string; username?: string; name?: string };
    channel?: { id?: string; name?: string };
    message?: { ts?: string };
    response_url?: string;
    actions?: Array<{
      action_id?: string;
      value?: string;
      type?: string;
    }>;
  };

  try {
    payload = JSON.parse(rawPayload);
  } catch {
    return NextResponse.json({ error: "Bad payload" }, { status: 400 });
  }

  if (payload.type !== "block_actions" || !payload.actions?.length) {
    return NextResponse.json({ ok: true });
  }

  const act = payload.actions[0];
  if (
    act.action_id !== "cera_task_approve" &&
    act.action_id !== "cera_task_complete"
  ) {
    return NextResponse.json({ ok: true });
  }

  let taskMeta: {
    taskId?: string | null;
    contextType?: "personal" | "business";
    businessId?: string | null;
    projectName?: string;
  } = {};
  try {
    taskMeta = act.value ? JSON.parse(act.value) : {};
  } catch {
    taskMeta = {};
  }

  if (!taskMeta.taskId) {
    return NextResponse.json({ ok: true });
  }

  const [task] = await db
    .select()
    .from(workTasks)
    .where(eq(workTasks.id, taskMeta.taskId))
    .limit(1);

  if (!task) {
    return NextResponse.json({
      text: "CERA task could not be located.",
      replace_original: false,
    });
  }

  // Verify the Slack workspace (team.id) matches the task's authorized Slack connection
  const slackConnections = await db
    .select()
    .from(integrationConnections)
    .where(
      and(
        eq(integrationConnections.providerKey, "slack"),
        eq(integrationConnections.status, "connected"),
        task.contextType === "business" && task.businessId
          ? and(
              eq(integrationConnections.contextType, "business"),
              eq(integrationConnections.businessId, task.businessId)
            )
          : and(
              eq(integrationConnections.contextType, "personal"),
              eq(integrationConnections.userId, task.ownerUserId)
            )
      )
    )
    .limit(1);

  const slackConn = slackConnections[0];
  const expectedTeamId =
    (slackConn?.metadataJson as Record<string, unknown> | undefined)?.teamId;
  if (
    !slackConn ||
    (typeof expectedTeamId === "string" &&
      expectedTeamId &&
      payload.team?.id !== expectedTeamId)
  ) {
    return NextResponse.json(
      { error: "Slack workspace mismatch for target task" },
      { status: 403 }
    );
  }

  const actor =
    payload.user?.name || payload.user?.username || payload.user?.id || "Slack user";
  const isApprove = act.action_id === "cera_task_approve";

  await db
    .update(workTasks)
    .set(
      isApprove
        ? { approvalStatus: "approved" }
        : { status: "completed", approvalStatus: "approved" }
    )
    .where(
      and(
        eq(workTasks.id, task.id),
        eq(workTasks.contextType, task.contextType)
      )
    );

  const actionLabel = isApprove ? "Approved in Slack" : "Marked Complete in Slack";

  await db.insert(integrationExecutionLogs).values({
    id: newId("log"),
    connectionId: null,
    providerKey: "slack",
    contextType: task.contextType,
    userId: task.ownerUserId,
    businessId: task.businessId,
    actionId: act.action_id,
    taskId: task.id,
    projectName: task.projectName,
    enquiryId: null,
    idempotencyKey: `slack_btn_${payload.message?.ts || newId("ts")}_${act.action_id}_${task.id}`,
    status: "success",
    requestSummaryJson: { actor, channelId: payload.channel?.id || null },
    receiptJson: {
      provider: "slack",
      action: act.action_id,
      actor,
      channelName: payload.channel?.name || null,
      messageTs: payload.message?.ts || null,
      completedAt: new Date().toISOString(),
    },
    errorMessage: "",
    executedById: `slack:${payload.user?.id || "unknown"}`,
  });

  await db.insert(notifications).values({
    id: newId("notif"),
    userId: task.ownerUserId,
    contextType: task.contextType,
    businessId: task.businessId,
    title: `Task ${actionLabel}`,
    body: `${actor} clicked ${isApprove ? "Approve" : "Mark Complete"} on "${task.title}" in Slack.`,
    category: "integration_slack",
  });

  if (payload.response_url) {
    await fetch(payload.response_url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        replace_original: false,
        text: `✅ *${actionLabel}* by *${actor}* for task *${task.title}* (${task.projectName}). Audit receipt logged in CERA Circle.`,
      }),
    }).catch(() => {});
  }

  return NextResponse.json({ ok: true });
}
