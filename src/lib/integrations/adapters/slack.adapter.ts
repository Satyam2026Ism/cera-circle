import crypto from "crypto";
import type {
  ConnectionTestResult,
  ConnectorActionDef,
  ConnectorAdapter,
  ExecuteActionContext,
  ExecuteActionResult,
  OAuthCallbackResult,
} from "../types";

export interface SlackChannelSummary {
  id: string;
  name: string;
  isPrivate: boolean;
}

const SLACK_BOT_SCOPES = ["chat:write", "channels:read", "groups:read"];

export function isSlackConfigured(): boolean {
  return Boolean(
    process.env.SLACK_CLIENT_ID?.trim() &&
      process.env.SLACK_CLIENT_SECRET?.trim()
  );
}

export async function fetchSlackChannels(
  botToken: string
): Promise<SlackChannelSummary[]> {
  const res = await fetch(
    "https://slack.com/api/conversations.list?types=public_channel,private_channel&exclude_archived=true&limit=100",
    {
      headers: { Authorization: `Bearer ${botToken}` },
    }
  );
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    channels?: Array<{ id: string; name: string; is_private?: boolean }>;
  };
  if (!data.ok || !data.channels) {
    return [];
  }
  return data.channels.map((ch) => ({
    id: ch.id,
    name: ch.name,
    isPrivate: Boolean(ch.is_private),
  }));
}

export function verifySlackSignature(
  headers: Headers,
  rawBody: string
): boolean {
  const signingSecret = process.env.SLACK_SIGNING_SECRET?.trim();
  if (!signingSecret) return false;

  const timestamp = headers.get("x-slack-request-timestamp") || "";
  const signature = headers.get("x-slack-signature") || "";
  if (!timestamp || !signature) return false;

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || Math.abs(Math.floor(Date.now() / 1000) - tsNum) > 300) {
    return false;
  }

  const baseString = `v0:${timestamp}:${rawBody}`;
  const expected =
    "v0=" +
    crypto
      .createHmac("sha256", signingSecret)
      .update(baseString)
      .digest("hex");

  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  return (
    sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)
  );
}

export const slackAdapter: ConnectorAdapter = {
  providerKey: "slack",
  meta: {
    providerKey: "slack",
    name: "Slack",
    tagline: "Map projects to channels & send interactive approval cards",
    description:
      "Post CERA Task updates, overdue warnings, and PENDING_APPROVAL cards to Slack channels with Approve / Mark Complete action buttons.",
    authMode: "oauth",
    isReadyNow: true,
    categoryLabel: "Team Collaboration",
    setupHint:
      "Create a free Slack App at api.slack.com/apps and add SLACK_CLIENT_ID, SLACK_CLIENT_SECRET & SLACK_SIGNING_SECRET.",
    setupSteps: [
      "Go to https://api.slack.com/apps -> Create New App -> From scratch.",
      "Under OAuth & Permissions -> add Redirect URL: <APP_URL>/api/v1/integrations/slack/callback, and Bot Token Scopes: chat:write, channels:read, groups:read.",
      "Optional for interactive buttons from Slack back into CERA: turn on Interactivity and set Request URL to <PUBLIC_HTTPS_APP_URL>/api/v1/integrations/webhooks/slack.",
      "Copy Client ID, Client Secret, and Signing Secret from Basic Information into .env.local / Vercel.",
    ],
  },

  isEnvConfigured() {
    return isSlackConfigured();
  },

  getAuthUrl({ state, baseUrl }) {
    const clientId = process.env.SLACK_CLIENT_ID?.trim() || "";
    const url = new URL("https://slack.com/oauth/v2/authorize");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("scope", SLACK_BOT_SCOPES.join(","));
    url.searchParams.set(
      "redirect_uri",
      `${baseUrl}/api/v1/integrations/slack/callback`
    );
    url.searchParams.set("state", state);
    return url.toString();
  },

  async handleCallback({ code, baseUrl }): Promise<OAuthCallbackResult> {
    const clientId = process.env.SLACK_CLIENT_ID?.trim();
    const clientSecret = process.env.SLACK_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      throw new Error("SLACK_CLIENT_ID and SLACK_CLIENT_SECRET are required.");
    }

    const res = await fetch("https://slack.com/api/oauth.v2.access", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: `${baseUrl}/api/v1/integrations/slack/callback`,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      access_token?: string;
      scope?: string;
      bot_user_id?: string;
      team?: { id?: string; name?: string };
    };

    if (!data.ok || !data.access_token) {
      throw new Error(data.error || "Slack OAuth exchange failed");
    }

    const channels = await fetchSlackChannels(data.access_token);

    return {
      accountLabel: data.team?.name
        ? `${data.team.name} Workspace`
        : "Slack Workspace",
      tokens: {
        access_token: data.access_token,
        bot_user_id: data.bot_user_id,
        team_id: data.team?.id,
      },
      scopes: (data.scope || SLACK_BOT_SCOPES.join(",")).split(","),
      metadata: {
        teamId: data.team?.id || null,
        teamName: data.team?.name || null,
        channels,
        projectChannels: {},
      },
    };
  },

  async testConnection({
    connection,
    decryptedTokens,
  }): Promise<ConnectionTestResult> {
    const botToken = String(decryptedTokens.access_token || "");
    if (!botToken) {
      return {
        ok: false,
        status: "expired",
        message: "Missing Slack bot token. Reconnect Slack.",
      };
    }

    const authRes = await fetch("https://slack.com/api/auth.test", {
      method: "POST",
      headers: { Authorization: `Bearer ${botToken}` },
    });
    const authJson = (await authRes.json().catch(() => ({}))) as {
      ok?: boolean;
      team?: string;
      team_id?: string;
      error?: string;
    };

    if (!authJson.ok) {
      return {
        ok: false,
        status: authJson.error === "invalid_auth" ? "revoked" : "error",
        message: authJson.error || "Slack auth.test failed",
      };
    }

    const channels = await fetchSlackChannels(botToken);
    return {
      ok: true,
      status: "connected",
      accountLabel: authJson.team
        ? `${authJson.team} Workspace`
        : connection.accountLabel,
      message: `Connected to ${authJson.team || "Slack"} (${channels.length} channels available)`,
      metadata: {
        ...(connection.metadataJson || {}),
        teamId: authJson.team_id || null,
        teamName: authJson.team || null,
        channels,
      },
    };
  },

  listActions(): ConnectorActionDef[] {
    return [
      {
        actionId: "post_task_update",
        label: "Notify / Request Approval in Slack",
        description:
          "Send a rich interactive message to a mapped Slack channel with Approve & Mark Complete buttons.",
        requiresApproval: true,
        riskLevel: "medium",
        fields: [
          {
            name: "channelId",
            label: "Target Slack Channel",
            type: "text",
            required: true,
            placeholder: "C01234567 or #channel-name",
            hint: "Uses your mapped Project channel automatically if configured in Me -> Integrations.",
          },
          {
            name: "messageType",
            label: "Notification Type",
            type: "select",
            required: true,
            defaultValue: "pending_approval",
            options: [
              { value: "pending_approval", label: "Pending Approval Request" },
              { value: "assignment", label: "New Task Assignment" },
              { value: "overdue_warning", label: "Overdue Warning" },
              { value: "update", label: "Project Status Update" },
            ],
          },
          {
            name: "note",
            label: "Additional Note (Optional)",
            type: "textarea",
            required: false,
            placeholder: "Please approve so vendor production can start...",
          },
        ],
      },
    ];
  },

  async executeAction(ctx: ExecuteActionContext): Promise<ExecuteActionResult> {
    if (!ctx.connection || ctx.connection.status !== "connected") {
      return {
        ok: false,
        status: "failed",
        errorCode: "NOT_CONNECTED",
        summary: "Slack is not connected in this workspace.",
        errorMessage:
          "Connect Slack under Me -> Control -> Connected Accounts & Integrations, or attach a manual screenshot/link below.",
      };
    }

    const botToken = String(ctx.decryptedTokens.access_token || "");
    if (!botToken) {
      return {
        ok: false,
        status: "failed",
        errorCode: "TOKEN_MISSING",
        summary: "Slack token missing.",
        errorMessage: "Reconnect Slack to restore bot token.",
      };
    }

    const meta = (ctx.connection.metadataJson || {}) as {
      channels?: SlackChannelSummary[];
      projectChannels?: Record<string, string>;
    };

    const projectMappedChannel =
      ctx.projectName && meta.projectChannels?.[ctx.projectName]
        ? meta.projectChannels[ctx.projectName]
        : "";

    let channelInput = String(
      ctx.payload.channelId || projectMappedChannel || ""
    ).trim();
    if (!channelInput) {
      return {
        ok: false,
        status: "failed",
        errorCode: "CHANNEL_REQUIRED",
        summary: "No Slack channel selected or mapped for this project.",
        errorMessage:
          "Choose a Slack channel or map this project in Me -> Integrations.",
      };
    }

    // Resolve #channel-name -> channel ID if cached
    if (channelInput.startsWith("#") && Array.isArray(meta.channels)) {
      const targetName = channelInput.slice(1).toLowerCase();
      const matched = meta.channels.find(
        (c) => c.name.toLowerCase() === targetName
      );
      if (matched) channelInput = matched.id;
    }

    const messageType = String(ctx.payload.messageType || "update");
    const taskTitle = String(ctx.payload.taskTitle || "CERA Task");
    const note = String(ctx.payload.note || "").trim();
    const deepLink = `${ctx.baseUrl}/work`;

    const headerBadge =
      messageType === "pending_approval"
        ? "⏳ PENDING APPROVAL"
        : messageType === "overdue_warning"
        ? "⚠️ OVERDUE WARNING"
        : messageType === "assignment"
        ? "📌 NEW TASK ASSIGNED"
        : "📣 PROJECT UPDATE";

    const actionPayload = JSON.stringify({
      taskId: ctx.taskId || null,
      contextType: ctx.contextType,
      businessId: ctx.businessId,
      projectName: ctx.projectName || "General",
    });

    const blocks: Array<Record<string, unknown>> = [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*${headerBadge}* • *${ctx.projectName || "General"}*\n*Task:* ${taskTitle}${
            note ? `\n_${note}_` : ""
          }`,
        },
      },
      {
        type: "actions",
        elements: [
          ...(ctx.taskId
            ? [
                {
                  type: "button",
                  text: { type: "plain_text", text: "Approve" },
                  style: "primary",
                  action_id: "cera_task_approve",
                  value: actionPayload,
                },
                {
                  type: "button",
                  text: { type: "plain_text", text: "Mark Complete" },
                  action_id: "cera_task_complete",
                  value: actionPayload,
                },
              ]
            : []),
          {
            type: "button",
            text: { type: "plain_text", text: "Open in CERA" },
            url: deepLink,
            action_id: "cera_open_link",
          },
        ],
      },
    ];

    try {
      const postRes = await fetch("https://slack.com/api/chat.postMessage", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${botToken}`,
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({
          channel: channelInput,
          text: `${headerBadge}: ${taskTitle} (${ctx.projectName || "General"})`,
          blocks,
        }),
      });

      const postData = (await postRes.json().catch(() => ({}))) as {
        ok?: boolean;
        channel?: string;
        ts?: string;
        error?: string;
      };

      if (!postData.ok) {
        const hint =
          postData.error === "not_in_channel"
            ? "Invite the CERA Slack bot into that channel (/invite @YourAppName) and retry."
            : postData.error || "Slack chat.postMessage failed";
        return {
          ok: false,
          status: "failed",
          errorCode: "SLACK_POST_FAILED",
          summary: "Slack rejected the message.",
          errorMessage: hint,
        };
      }

      const resolvedName =
        meta.channels?.find((c) => c.id === (postData.channel || channelInput))
          ?.name || channelInput;

      return {
        ok: true,
        status: "success",
        summary: `Posted to Slack #${resolvedName}`,
        markTaskApprovalPending: messageType === "pending_approval",
        receipt: {
          provider: "slack",
          channelId: postData.channel || channelInput,
          channelName: resolvedName,
          ts: postData.ts || "",
          messageType,
          postedAt: new Date().toISOString(),
        },
        notificationTitle: "Slack notification sent",
        notificationBody: `Posted "${taskTitle}" to Slack #${resolvedName}.`,
      };
    } catch (err) {
      return {
        ok: false,
        status: "failed",
        errorCode: "SLACK_NETWORK_ERROR",
        summary: "Could not reach Slack API.",
        errorMessage: err instanceof Error ? err.message : "Slack request failed",
      };
    }
  },
};
