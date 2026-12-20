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

const YOUTUBE_SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/userinfo.email",
];

async function fetchOwnChannel(accessToken: string): Promise<{
  channelId?: string;
  channelTitle?: string;
}> {
  const res = await fetch(
    "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    return {};
  }
  const data = (await res.json().catch(() => ({}))) as {
    items?: Array<{ id?: string; snippet?: { title?: string } }>;
  };
  const ch = data.items?.[0];
  return {
    channelId: ch?.id,
    channelTitle: ch?.snippet?.title,
  };
}

export const youtubeAdapter: ConnectorAdapter = {
  providerKey: "youtube",
  meta: {
    providerKey: "youtube",
    name: "YouTube",
    tagline: "Publish approved video/aftermovie assets & sync watch stats",
    description:
      "Select an approved video asset from My Storage, choose Private / Unlisted / Public visibility, and upload directly to YouTube with saved link & view stats.",
    authMode: "oauth",
    isReadyNow: true,
    categoryLabel: "Media & Publishing",
    setupHint:
      "Uses your existing Google Cloud project. Enable YouTube Data API v3 and add the YouTube redirect URI.",
    setupSteps: [
      "Open Google Cloud Console -> APIs & Services -> Library -> Enable 'YouTube Data API v3'.",
      "Under Credentials -> your OAuth Client ID -> add Authorized redirect URI: <APP_URL>/api/v1/integrations/youtube/callback.",
      "Ensure your Google account has an active YouTube Channel and is listed in OAuth Test users.",
    ],
  },

  isEnvConfigured() {
    return isGoogleOAuthConfigured();
  },

  getAuthUrl({ state, baseUrl }) {
    return buildGoogleAuthUrl({
      scopes: YOUTUBE_SCOPES,
      state,
      redirectUri: `${baseUrl}/api/v1/integrations/youtube/callback`,
    });
  },

  async handleCallback({ code, baseUrl }): Promise<OAuthCallbackResult> {
    const tokens = await exchangeGoogleAuthCode({
      code,
      redirectUri: `${baseUrl}/api/v1/integrations/youtube/callback`,
    });
    const accessToken = tokens.access_token || "";
    const [email, channel] = await Promise.all([
      fetchGoogleEmail(accessToken),
      fetchOwnChannel(accessToken),
    ]);

    const accountLabel = channel.channelTitle
      ? `${channel.channelTitle}${email ? ` (${email})` : ""}`
      : email || "YouTube Channel";

    return {
      accountLabel,
      tokens: tokens as unknown as Record<string, unknown>,
      scopes: (tokens.scope || YOUTUBE_SCOPES.join(" ")).split(/\s+/),
      metadata: {
        email,
        channelId: channel.channelId || null,
        channelTitle: channel.channelTitle || null,
      },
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
      const res = await fetch(
        "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        return {
          ok: false,
          status: res.status === 401 ? "expired" : "error",
          message:
            err.error?.message ||
            `YouTube API returned HTTP ${res.status}. Enable YouTube Data API v3 in Google Cloud Console.`,
        };
      }
      const data = (await res.json().catch(() => ({}))) as {
        items?: Array<{ id?: string; snippet?: { title?: string } }>;
      };
      const ch = data.items?.[0];
      return {
        ok: true,
        status: "connected",
        accountLabel: ch?.snippet?.title || connection.accountLabel,
        message: ch?.snippet?.title
          ? `Connected to YouTube channel "${ch.snippet.title}"`
          : "OAuth token valid (create a YouTube channel on this Google account before uploading)",
        metadata: {
          ...(connection.metadataJson || {}),
          channelId: ch?.id || null,
          channelTitle: ch?.snippet?.title || null,
        },
      };
    } catch (err) {
      return {
        ok: false,
        status: "expired",
        message:
          err instanceof Error ? err.message : "YouTube connection test failed",
      };
    }
  },

  listActions(): ConnectorActionDef[] {
    return [
      {
        actionId: "upload_video",
        label: "Publish Storage Video to YouTube",
        description:
          "Upload a video FileVersion from My Storage directly to YouTube and attach the URL & privacy state onto this Task.",
        requiresApproval: true,
        riskLevel: "high",
        fields: [
          {
            name: "videoVersionId",
            label: "Select Video FileVersion from My Storage",
            type: "file_version",
            required: true,
            hint: "Approved video FileVersions (isApproved = true) are strongly recommended for client publishing.",
          },
          {
            name: "title",
            label: "YouTube Video Title",
            type: "text",
            required: true,
            placeholder: "Launch Event Aftermovie — Client Preview",
          },
          {
            name: "privacyStatus",
            label: "Visibility",
            type: "select",
            required: true,
            defaultValue: "unlisted",
            options: [
              { value: "unlisted", label: "Unlisted (Client Preview)" },
              { value: "private", label: "Private" },
              { value: "public", label: "Public" },
            ],
          },
          {
            name: "description",
            label: "Description",
            type: "textarea",
            required: false,
            placeholder: "Published from CERA Circle project workspace",
          },
        ],
      },
      {
        actionId: "sync_video_stats",
        label: "Sync YouTube Video Watch Stats",
        description:
          "Fetch live view, like, and comment counts for an already uploaded YouTube video ID.",
        requiresApproval: false,
        riskLevel: "low",
        fields: [
          {
            name: "videoId",
            label: "YouTube Video ID",
            type: "text",
            required: true,
            placeholder: "dQw4w9WgXcQ",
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
        summary: "YouTube is not connected in this workspace.",
        errorMessage:
          "Connect YouTube under Me -> Control -> Connected Accounts & Integrations, or attach a manual video link below.",
      };
    }

    try {
      const accessToken = await getValidGoogleAccessToken(
        ctx.decryptedTokens,
        ctx.onTokensRefreshed
      );

      if (ctx.actionId === "sync_video_stats") {
        const videoId = String(ctx.payload.videoId || "").trim();
        if (!videoId) {
          return {
            ok: false,
            status: "failed",
            errorCode: "INVALID_INPUT",
            summary: "YouTube Video ID is required.",
            errorMessage: "Provide the YouTube video ID to sync stats.",
          };
        }

        const res = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=statistics,status,snippet&id=${encodeURIComponent(
            videoId
          )}`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const data = (await res.json().catch(() => ({}))) as {
          items?: Array<{
            id: string;
            snippet?: { title?: string };
            status?: { privacyStatus?: string; uploadStatus?: string };
            statistics?: {
              viewCount?: string;
              likeCount?: string;
              commentCount?: string;
            };
          }>;
          error?: { message?: string };
        };

        if (!res.ok || !data.items?.length) {
          return {
            ok: false,
            status: "failed",
            errorCode: "YOUTUBE_STATS_ERROR",
            summary: "Could not read YouTube video statistics.",
            errorMessage:
              data.error?.message || "Video ID not found or inaccessible.",
          };
        }

        const v = data.items[0];
        return {
          ok: true,
          status: "success",
          summary: `Synced YouTube stats: ${v.statistics?.viewCount || "0"} views`,
          receipt: {
            provider: "youtube",
            videoId: v.id,
            url: `https://youtu.be/${v.id}`,
            title: v.snippet?.title || "",
            privacyStatus: v.status?.privacyStatus || "unknown",
            uploadStatus: v.status?.uploadStatus || "processed",
            viewCount: Number(v.statistics?.viewCount || 0),
            likeCount: Number(v.statistics?.likeCount || 0),
            commentCount: Number(v.statistics?.commentCount || 0),
            syncedAt: new Date().toISOString(),
          },
        };
      }

      // Default: upload_video
      const videoVersionId = String(ctx.payload.videoVersionId || "").trim();
      const title = String(ctx.payload.title || "").trim();
      const description = String(ctx.payload.description || "").trim();
      const privacyRaw = String(ctx.payload.privacyStatus || "unlisted").trim();
      const privacyStatus =
        privacyRaw === "public" || privacyRaw === "private"
          ? privacyRaw
          : "unlisted";

      if (!videoVersionId || !title) {
        return {
          ok: false,
          status: "failed",
          errorCode: "INVALID_INPUT",
          summary: "Video file and title are required.",
          errorMessage: "Select a video FileVersion from My Storage and enter a title.",
        };
      }

      const resolved = await ctx.resolveFileVersion(videoVersionId);
      if (!resolved) {
        return {
          ok: false,
          status: "failed",
          errorCode: "FILE_NOT_FOUND",
          summary: "Selected My Storage FileVersion was not found.",
          errorMessage: "Could not read selected video file from R2 storage.",
        };
      }

      const contentType = resolved.mimeType.startsWith("video/")
        ? resolved.mimeType
        : "video/mp4";

      // Step 1: Initiate YouTube Resumable Upload Session
      const initRes = await fetch(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json; charset=UTF-8",
            "X-Upload-Content-Length": String(resolved.buffer.length),
            "X-Upload-Content-Type": contentType,
          },
          body: JSON.stringify({
            snippet: {
              title: title.slice(0, 100),
              description:
                description ||
                `Published from CERA Circle (${ctx.projectName || "Workspace"})`,
            },
            status: {
              privacyStatus,
              selfDeclaredMadeForKids: false,
            },
          }),
        }
      );

      if (!initRes.ok) {
        const errJson = (await initRes.json().catch(() => ({}))) as {
          error?: {
            message?: string;
            errors?: Array<{ reason?: string; message?: string }>;
          };
        };
        const reason = errJson.error?.errors?.[0]?.reason || "";
        const friendlyMsg =
          reason === "youtubeSignupRequired" || initRes.status === 401
            ? "This Google account does not have a YouTube channel created yet. Open studio.youtube.com (or youtube.com/create_channel) while signed into this Google account, click 'Create channel' once, then retry."
            : errJson.error?.message ||
              `YouTube returned HTTP ${initRes.status}. Check YouTube Data API v3 is enabled and your account has a channel.`;
        return {
          ok: false,
          status: "failed",
          errorCode: reason || "YOUTUBE_INIT_FAILED",
          summary: "YouTube rejected upload initialization.",
          errorMessage: friendlyMsg,
        };
      }

      const uploadUrl = initRes.headers.get("location");
      if (!uploadUrl) {
        return {
          ok: false,
          status: "failed",
          errorCode: "MISSING_UPLOAD_URL",
          summary: "YouTube did not return a resumable upload location.",
          errorMessage: "Missing upload session URL from YouTube.",
        };
      }

      // Step 2: Upload bytes directly from server R2 buffer
      const putRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": contentType,
          "Content-Length": String(resolved.buffer.length),
        },
        body: new Uint8Array(resolved.buffer),
      });

      const uploaded = (await putRes.json().catch(() => ({}))) as {
        id?: string;
        snippet?: { title?: string; channelTitle?: string };
        status?: { privacyStatus?: string };
        error?: { message?: string };
      };

      if (!putRes.ok || !uploaded.id) {
        return {
          ok: false,
          status: "failed",
          errorCode: "YOUTUBE_UPLOAD_FAILED",
          summary: "YouTube video upload failed during transfer.",
          errorMessage:
            uploaded.error?.message || `YouTube upload failed (HTTP ${putRes.status})`,
        };
      }

      const url = `https://youtu.be/${uploaded.id}`;
      return {
        ok: true,
        status: "success",
        summary: `Published "${title}" (${uploaded.status?.privacyStatus || privacyStatus}) to YouTube`,
        receipt: {
          provider: "youtube",
          videoId: uploaded.id,
          url,
          watchUrl: `https://www.youtube.com/watch?v=${uploaded.id}`,
          title: uploaded.snippet?.title || title,
          channelTitle:
            uploaded.snippet?.channelTitle || ctx.connection.accountLabel,
          privacyStatus: uploaded.status?.privacyStatus || privacyStatus,
          sourceFileName: resolved.fileName,
          sourceVersion: resolved.versionLabel,
          viewCount: 0,
          uploadedAt: new Date().toISOString(),
        },
        notificationTitle: "YouTube video uploaded",
        notificationBody: `"${title}" is live on YouTube (${url}).`,
      };
    } catch (err) {
      return {
        ok: false,
        status: "failed",
        errorCode: "YOUTUBE_EXCEPTION",
        summary: "YouTube execution failed.",
        errorMessage: err instanceof Error ? err.message : "YouTube upload error",
      };
    }
  },
};
