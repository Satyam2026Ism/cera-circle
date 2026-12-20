import crypto from "crypto";
import {
  buildGoogleAuthUrl,
  exchangeGoogleAuthCode,
  fetchGoogleEmail,
  getValidGoogleAccessToken,
  isGoogleOAuthConfigured,
} from "./google-common";
import type {
  ConnectionTestResult,
  ConnectorActionDef,
  ConnectorAdapter,
  ExecuteActionContext,
  ExecuteActionResult,
  OAuthCallbackResult,
} from "../types";

const GMAIL_SCOPES = [
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/userinfo.email",
];

function sanitizeHeaderValue(v: string): string {
  return v.replace(/[\r\n]+/g, " ").trim();
}

function encodeHeaderText(v: string): string {
  const clean = sanitizeHeaderValue(v);
  if (/^[\x20-\x7E]*$/.test(clean)) {
    return clean;
  }
  return `=?UTF-8?B?${Buffer.from(clean, "utf8").toString("base64")}?=`;
}

function encodeQuotedPrintable(text: string): string {
  const normalized = text.replace(/\r?\n/g, "\r\n");
  const bytes = Buffer.from(normalized, "utf8");
  let out = "";
  let lineLen = 0;

  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 0x0d && bytes[i + 1] === 0x0a) {
      out += "\r\n";
      lineLen = 0;
      i++;
      continue;
    }
    let token: string;
    if (
      (b >= 33 && b <= 60) ||
      (b >= 62 && b <= 126) ||
      b === 0x20 ||
      b === 0x09
    ) {
      token = String.fromCharCode(b);
    } else {
      token = "=" + b.toString(16).toUpperCase().padStart(2, "0");
    }

    if (lineLen + token.length > 73) {
      out += "=\r\n";
      lineLen = 0;
    }
    out += token;
    lineLen += token.length;
  }
  return out;
}

function wrapBase64(b64: string): string {
  return (b64.match(/.{1,76}/g) || []).join("\r\n");
}

function encodeRawMimeEmail(params: {
  from?: string;
  to: string;
  subject: string;
  bodyText: string;
  attachment?: {
    fileName: string;
    mimeType: string;
    buffer: Buffer;
  } | null;
}): string {
  const cleanTo = sanitizeHeaderValue(params.to);
  const cleanFrom = params.from ? sanitizeHeaderValue(params.from) : "";
  const fromDomain = cleanFrom.includes("@")
    ? cleanFrom.split("@")[1]
    : "gmail.com";

  const headers: string[] = [];
  if (cleanFrom) {
    headers.push(`From: ${cleanFrom}`);
  }
  headers.push(`To: ${cleanTo}`);
  headers.push(`Subject: ${encodeHeaderText(params.subject)}`);
  headers.push(`Date: ${new Date().toUTCString()}`);
  headers.push(`Message-ID: <cera-${crypto.randomUUID()}@${fromDomain}>`);
  headers.push("MIME-Version: 1.0");

  let mimeBody: string;

  if (params.attachment) {
    const boundary = `cera_boundary_${crypto.randomBytes(8).toString("hex")}`;
    const safeFilename = encodeHeaderText(params.attachment.fileName).replace(
      /"/g,
      "'"
    );
    const asciiFilename = sanitizeHeaderValue(params.attachment.fileName)
      .replace(/[^\x20-\x7E]/g, "_")
      .replace(/"/g, "'");
    const safeMime = sanitizeHeaderValue(
      params.attachment.mimeType || "application/octet-stream"
    );

    headers.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);

    mimeBody = [
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      "Content-Transfer-Encoding: quoted-printable",
      "",
      encodeQuotedPrintable(params.bodyText),
      "",
      `--${boundary}`,
      `Content-Type: ${safeMime}; name="${safeFilename}"`,
      `Content-Disposition: attachment; filename="${asciiFilename}"`,
      "Content-Transfer-Encoding: base64",
      "",
      wrapBase64(params.attachment.buffer.toString("base64")),
      "",
      `--${boundary}--`,
    ].join("\r\n");
  } else {
    headers.push('Content-Type: text/plain; charset="UTF-8"');
    headers.push("Content-Transfer-Encoding: quoted-printable");
    mimeBody = encodeQuotedPrintable(params.bodyText);
  }

  const fullMessage = `${headers.join("\r\n")}\r\n\r\n${mimeBody}`;
  return Buffer.from(fullMessage, "utf8").toString("base64url");
}

export const gmailAdapter: ConnectorAdapter = {
  providerKey: "gmail",
  meta: {
    providerKey: "gmail",
    name: "Gmail",
    tagline: "Send proposals, vendor enquiries & project updates with thread tracking",
    description:
      "Send scoped emails directly from your connected Google account and save the outgoing messageId & threadId on your CERA Task.",
    authMode: "oauth",
    isReadyNow: true,
    categoryLabel: "Google Workspace",
    setupHint:
      "Uses your existing Google Cloud project. Enable Gmail API in Google Cloud Console and add the redirect URI.",
    setupSteps: [
      "Open Google Cloud Console -> APIs & Services -> Library -> Enable 'Gmail API'.",
      "Under Credentials -> your OAuth Client ID -> add Authorized redirect URI: <APP_URL>/api/v1/integrations/gmail/callback.",
      "Under OAuth consent screen -> Test users -> add your Gmail email while app status is Testing.",
    ],
  },

  isEnvConfigured() {
    return isGoogleOAuthConfigured();
  },

  getAuthUrl({ state, baseUrl }) {
    return buildGoogleAuthUrl({
      scopes: GMAIL_SCOPES,
      state,
      redirectUri: `${baseUrl}/api/v1/integrations/gmail/callback`,
    });
  },

  async handleCallback({ code, baseUrl }): Promise<OAuthCallbackResult> {
    const tokens = await exchangeGoogleAuthCode({
      code,
      redirectUri: `${baseUrl}/api/v1/integrations/gmail/callback`,
    });
    const email = await fetchGoogleEmail(tokens.access_token || "");
    if (!email) {
      throw new Error("Could not resolve connected Google email address.");
    }
    return {
      accountLabel: email,
      tokens: tokens as unknown as Record<string, unknown>,
      scopes: (tokens.scope || GMAIL_SCOPES.join(" ")).split(/\s+/),
      metadata: { email },
    };
  },

  async testConnection({
    connection,
    decryptedTokens,
    onTokensRefreshed,
  }): Promise<ConnectionTestResult> {
    try {
      const accessToken = await getValidGoogleAccessToken(
        decryptedTokens,
        onTokensRefreshed
      );
      const email = await fetchGoogleEmail(accessToken);
      return {
        ok: true,
        status: "connected",
        accountLabel: email || connection.accountLabel,
        message: `Connected cleanly as ${email || connection.accountLabel}`,
      };
    } catch (err) {
      return {
        ok: false,
        status: "expired",
        message:
          err instanceof Error ? err.message : "Gmail connection verification failed",
      };
    }
  },

  listActions(): ConnectorActionDef[] {
    return [
      {
        actionId: "send_proposal_email",
        label: "Send Email / Proposal via Gmail",
        description:
          "Send a proposal, vendor enquiry, or project update from your connected Gmail and attach an R2 Storage FileVersion.",
        requiresApproval: true,
        riskLevel: "high",
        fields: [
          {
            name: "to",
            label: "Recipient Email",
            type: "email",
            required: true,
            placeholder: "client@company.com",
          },
          {
            name: "subject",
            label: "Email Subject",
            type: "text",
            required: true,
            placeholder: "Proposal & Scope — CERA Project Update",
          },
          {
            name: "body",
            label: "Message Body",
            type: "textarea",
            required: true,
            placeholder: "Hi, sharing the approved version from our workspace...",
          },
          {
            name: "attachmentVersionId",
            label: "Attach FileVersion from My Storage (Optional)",
            type: "file_version",
            required: false,
            hint: "Fetches the exact version securely from Cloudflare R2 and attaches it to the outgoing Gmail.",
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
        summary: "Gmail is not connected in this workspace.",
        errorMessage:
          "Connect Gmail inside Me -> Control -> Connected Accounts & Integrations, or attach a manual proof below.",
      };
    }

    const to = String(ctx.payload.to || "").trim();
    const subject = String(ctx.payload.subject || "").trim();
    const bodyText = String(ctx.payload.body || "").trim();
    const attachmentVersionId = String(
      ctx.payload.attachmentVersionId || ""
    ).trim();

    if (!to || !subject || !bodyText) {
      return {
        ok: false,
        status: "failed",
        errorCode: "INVALID_INPUT",
        summary: "Recipient, subject, and message body are required.",
        errorMessage: "Please fill recipient email, subject, and body.",
      };
    }

    try {
      const accessToken = await getValidGoogleAccessToken(
        ctx.decryptedTokens,
        ctx.onTokensRefreshed
      );

      let attachment: {
        fileName: string;
        mimeType: string;
        buffer: Buffer;
        versionLabel: string;
      } | null = null;

      if (attachmentVersionId) {
        const resolved = await ctx.resolveFileVersion(attachmentVersionId);
        if (!resolved) {
          return {
            ok: false,
            status: "failed",
            errorCode: "FILE_NOT_FOUND",
            summary: "Selected My Storage FileVersion was not found or inaccessible.",
            errorMessage: "Could not access selected FileVersion from storage.",
          };
        }
        if (resolved.sizeBytes > 18 * 1024 * 1024) {
          return {
            ok: false,
            status: "failed",
            errorCode: "FILE_TOO_LARGE",
            summary: "Attachment exceeds Gmail direct 18 MB safe limit.",
            errorMessage:
              "File is too large to email as a direct attachment. Share an R2 link or upload a lighter version.",
          };
        }
        attachment = {
          fileName: resolved.fileName,
          mimeType: resolved.mimeType,
          buffer: resolved.buffer,
          versionLabel: resolved.versionLabel,
        };
      }

      const raw = encodeRawMimeEmail({
        from: ctx.connection.accountLabel,
        to,
        subject,
        bodyText,
        attachment,
      });

      const res = await fetch(
        "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ raw }),
        }
      );

      const resData = (await res.json().catch(() => ({}))) as {
        id?: string;
        threadId?: string;
        error?: { message?: string; code?: number };
      };

      if (!res.ok || !resData.id) {
        return {
          ok: false,
          status: "failed",
          errorCode: "GMAIL_API_ERROR",
          summary: "Gmail API rejected the send request.",
          errorMessage:
            resData.error?.message ||
            `Gmail returned HTTP ${res.status}. Ensure Gmail API is enabled in Google Cloud Console.`,
        };
      }

      return {
        ok: true,
        status: "success",
        summary: `Sent via Gmail (${ctx.connection.accountLabel}) to ${to}`,
        receipt: {
          provider: "gmail",
          messageId: resData.id,
          threadId: resData.threadId || resData.id,
          from: ctx.connection.accountLabel,
          to,
          subject,
          attachmentName: attachment?.fileName || null,
          attachmentVersion: attachment?.versionLabel || null,
          sentAt: new Date().toISOString(),
        },
        notificationTitle: "Gmail sent from CERA Work",
        notificationBody: `Sent "${subject}" to ${to} (Thread #${resData.threadId || resData.id}).`,
      };
    } catch (err) {
      return {
        ok: false,
        status: "failed",
        errorCode: "GMAIL_EXECUTION_FAILED",
        summary: "Could not send email via Gmail.",
        errorMessage: err instanceof Error ? err.message : "Gmail send failed",
      };
    }
  },
};
