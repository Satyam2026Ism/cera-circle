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
    "Requires official Meta Business App + WhatsApp Cloud API Phone ID or BSP (Interakt / Gupshup / Twilio). Paused until credentials are ready.",
  setupSteps: [
    "Register a Meta Business App with WhatsApp Business Cloud API or sign up for a BSP.",
    "Add WHATSAPP_CLOUD_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and Webhook Verify Token when ready.",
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
  name: "Instagram Graph API",
  tagline: "Publish approved reels/posts & save permalinks & reach",
  description:
    "Meta OAuth for Instagram Business/Creator accounts linked to a Facebook Page, publishing approved FileVersions from CERA Storage.",
  categoryLabel: "Social & Media",
  setupHint:
    "Requires Meta Developer App + Instagram Professional Account linked to a Facebook Page + Meta App Review.",
  setupSteps: [
    "Create a Meta Developer App with Instagram Graph API permissions.",
    "Link an Instagram Business/Creator account to a Facebook Page and complete Meta App Review.",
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

export const crmAdapter = makeStubAdapter({
  providerKey: "crm",
  name: "CRM (HubSpot / Zoho)",
  tagline: "Auto-create Projects on Closed Won & push status notes back",
  description:
    "Pluggable CrmAdapter for HubSpot or Zoho CRM once your target CRM provider is confirmed.",
  categoryLabel: "Sales & CRM",
  setupHint:
    "CRM connector is paused until target CRM (HubSpot vs Zoho CRM) is selected. Pluggable CrmAdapter interface is ready.",
  setupSteps: [
    "Confirm whether client uses HubSpot or Zoho CRM.",
    "Configure CRM Client ID/Secret and webhook secret to enable bidirectional deal sync.",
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
