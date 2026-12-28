import type {
  ConnectionTestResult,
  ConnectorActionDef,
  ConnectorAdapter,
  ExecuteActionResult,
  OAuthCallbackResult,
  ProviderKey,
} from "../types";

function makeStubAdapter(config: {
  providerKey: ProviderKey;
  name: string;
  tagline: string;
  description: string;
  categoryLabel: string;
  setupHint: string;
  setupSteps: string[];
  actions: ConnectorActionDef[];
}): ConnectorAdapter {
  return {
    providerKey: config.providerKey,
    meta: {
      providerKey: config.providerKey,
      name: config.name,
      tagline: config.tagline,
      description: config.description,
      authMode: "phase2_stub",
      isReadyNow: false,
      categoryLabel: config.categoryLabel,
      setupHint: config.setupHint,
      setupSteps: config.setupSteps,
    },
    isEnvConfigured() {
      return false;
    },
    getAuthUrl() {
      throw new Error(config.setupHint);
    },
    async handleCallback(): Promise<OAuthCallbackResult> {
      throw new Error(config.setupHint);
    },
    async testConnection(): Promise<ConnectionTestResult> {
      return {
        ok: false,
        status: "error",
        message: config.setupHint,
      };
    },
    listActions() {
      return config.actions;
    },
    async executeAction(): Promise<ExecuteActionResult> {
      return {
        ok: false,
        status: "failed",
        errorCode: "PHASE2_SETUP_REQUIRED",
        summary: `${config.name} connector is not activated yet.`,
        errorMessage: `${config.setupHint} Use the Manual Fallback below to upload proof or attach a link without blocking this task.`,
      };
    },
  };
}

export const whatsappAdapter = makeStubAdapter({
  providerKey: "whatsapp",
  name: "WhatsApp Business API",
  tagline: "Template alerts & delivery receipts (sent/delivered/read)",
  description:
    "Official Meta WhatsApp Cloud API / BSP integration for enquiry alerts, task approvals & vendor reply logging.",
  categoryLabel: "Messaging & Vendors",
  setupHint:
    "Requires an active WhatsApp Business Account or BSP (Interakt / Gupshup / Twilio). Manual Fallback is active until linked.",
  setupSteps: [
    "Prepare a verified Meta Business Account and dedicated business phone number (or an Interakt / Gupshup / Twilio account).",
    "Confirm your business display name in WhatsApp Business Manager so message templates can be approved.",
    "Until live linking is enabled, CERA's Manual Fallback lets you log WhatsApp alerts & proofs without blocking tasks.",
  ],
  actions: [
    {
      actionId: "send_whatsapp_template",
      label: "Send Official WhatsApp Template",
      description:
        "Send an approved WhatsApp Business notification (uses Manual Fallback until Meta Cloud API keys are added).",
      requiresApproval: true,
      riskLevel: "high",
      fields: [
        {
          name: "phone",
          label: "Recipient Phone (E.164)",
          type: "text",
          required: true,
          placeholder: "+919876543210",
        },
        {
          name: "templateSummary",
          label: "Message Summary",
          type: "textarea",
          required: true,
          placeholder: "Vendor enquiry / approval reminder...",
        },
      ],
    },
  ],
});

export const instagramAdapter = makeStubAdapter({
  providerKey: "instagram",
  name: "Instagram API",
  tagline: "Publish approved reels/posts & save permalinks & reach",
  description:
    "Connect an Instagram Professional (Business or Creator) account directly via Instagram Login or via a linked Facebook Page to publish approved FileVersions from CERA Storage.",
  categoryLabel: "Social & Media",
  setupHint:
    "Supports Instagram Professional (Business or Creator) directly via Instagram Login OR via a linked Facebook Page.",
  setupSteps: [
    "In Instagram Settings -> Account Type & Tools, switch your profile to Professional (Business or Creator).",
    "Connect directly via Instagram Login (no Facebook Page required) OR via a linked Facebook Page in Meta Business Suite.",
    "Until live linking opens, CERA's Manual Fallback lets you attach post URLs & proofs from CERA Storage.",
  ],
  actions: [
    {
      actionId: "publish_instagram_media",
      label: "Publish Approved Asset to Instagram",
      description:
        "Publish an approved FileVersion image or reel to Instagram (uses Manual Fallback until Meta OAuth is configured).",
      requiresApproval: true,
      riskLevel: "high",
      fields: [
        {
          name: "mediaVersionId",
          label: "Select Approved FileVersion",
          type: "file_version",
          required: true,
        },
        {
          name: "caption",
          label: "Post Caption",
          type: "textarea",
          required: true,
          placeholder: "Launch highlights...",
        },
      ],
    },
  ],
});

export const linkedinAdapter = makeStubAdapter({
  providerKey: "linkedin",
  name: "LinkedIn",
  tagline: "Publish company page & creator updates directly from project milestones",
  description:
    "Sign in with your LinkedIn account or Company Page Admin role to share approved case studies, launches, and event recaps from CERA Storage.",
  categoryLabel: "Social & Media",
  setupHint:
    "Connect your LinkedIn profile or Company Page (Super Admin role for company posts). Manual Fallback active until live linking opens.",
  setupSteps: [
    "Keep your LinkedIn personal login handy (for Company Page posts, ensure you are listed as a Page Super Admin).",
    "Prepare approved visuals or PDFs in CERA Storage to attach to posts and milestone announcements.",
    "Until live OAuth opens, use Manual Fallback to log published LinkedIn post URLs directly on your task.",
  ],
  actions: [
    {
      actionId: "publish_linkedin_post",
      label: "Publish Update to LinkedIn",
      description:
        "Post an approved update or asset to LinkedIn (uses Manual Fallback until LinkedIn OAuth is activated).",
      requiresApproval: true,
      riskLevel: "medium",
      fields: [
        {
          name: "mediaVersionId",
          label: "Optional Approved Asset from Storage",
          type: "file_version",
          required: false,
        },
        {
          name: "caption",
          label: "Post Copy",
          type: "textarea",
          required: true,
          placeholder: "Excited to share our latest project launch...",
        },
      ],
    },
  ],
});

export const xAdapter = makeStubAdapter({
  providerKey: "x",
  name: "X (Twitter)",
  tagline: "Share real-time announcements, event threads & media updates",
  description:
    "Connect your X account to publish launch updates, live event highlights, and approved media directly from CERA Work.",
  categoryLabel: "Social & Media",
  setupHint:
    "Connect any active X (Twitter) handle. Manual Fallback is active so you can attach post links today.",
  setupSteps: [
    "Keep your active X (@handle) login ready.",
    "Draft concise launch copy or event highlights in CERA Work and attach approved Storage media.",
    "Until live publishing opens, use Manual Fallback to record live X post links & screenshots on tasks.",
  ],
  actions: [
    {
      actionId: "publish_x_post",
      label: "Publish Post to X",
      description:
        "Share a post or announcement on X (uses Manual Fallback until X OAuth is activated).",
      requiresApproval: true,
      riskLevel: "medium",
      fields: [
        {
          name: "mediaVersionId",
          label: "Optional Media Asset",
          type: "file_version",
          required: false,
        },
        {
          name: "text",
          label: "Post Text (up to 280 chars)",
          type: "textarea",
          required: true,
          placeholder: "Live now! Check out the highlights...",
        },
      ],
    },
  ],
});

export const facebookAdapter = makeStubAdapter({
  providerKey: "facebook",
  name: "Facebook Pages",
  tagline: "Publish brand updates, event recaps & reels to your Facebook Page",
  description:
    "Optional Facebook Page publishing for brands that manage communities and events on Facebook alongside CERA Circle.",
  categoryLabel: "Social & Media",
  setupHint:
    "Requires Page Admin access to a Facebook Page (separate from standalone Instagram Login). Manual Fallback active.",
  setupSteps: [
    "Ensure you have Admin / Full Control access on the Facebook Page you want to publish to.",
    "Approved graphics and video recaps from CERA Storage can be attached cleanly to Page updates.",
    "Until live linking opens, log published Page post links via Manual Fallback.",
  ],
  actions: [
    {
      actionId: "publish_facebook_page_post",
      label: "Publish to Facebook Page",
      description:
        "Publish an update or video to your Facebook Page (uses Manual Fallback until Meta Page OAuth is activated).",
      requiresApproval: true,
      riskLevel: "medium",
      fields: [
        {
          name: "mediaVersionId",
          label: "Optional Approved Asset",
          type: "file_version",
          required: false,
        },
        {
          name: "caption",
          label: "Post Message",
          type: "textarea",
          required: true,
          placeholder: "Event recap & highlights...",
        },
      ],
    },
  ],
});

export const crmAdapter = makeStubAdapter({
  providerKey: "crm",
  name: "CRM (HubSpot / Zoho)",
  tagline: "Auto-create Projects on Closed Won & push status notes back",
  description:
    "Pluggable CrmAdapter for HubSpot or Zoho CRM once your target CRM provider is confirmed.",
  categoryLabel: "Sales & CRM",
  setupHint:
    "Supports HubSpot or Zoho CRM workspaces. Manual Fallback is active until your CRM account is linked.",
  setupSteps: [
    "Ensure you have Admin / Integrations access inside your HubSpot or Zoho CRM workspace.",
    "Decide which deal stage (e.g. Closed Won) should auto-create a CERA Project and sync notes back.",
    "Until live CRM sync is linked, CERA logs deal updates cleanly via Manual Fallback.",
  ],
  actions: [
    {
      actionId: "push_crm_note",
      label: "Push Status Note to CRM Deal",
      description:
        "Log an approved quotation or milestone completion note back to CRM.",
      requiresApproval: true,
      riskLevel: "medium",
      fields: [
        {
          name: "dealId",
          label: "CRM Deal ID",
          type: "text",
          required: true,
          placeholder: "e.g. deal_90412",
        },
        {
          name: "summaryNote",
          label: "Summary Note",
          type: "textarea",
          required: true,
          placeholder: "Quotation v2.0 approved in CERA Work.",
        },
      ],
    },
  ],
});
