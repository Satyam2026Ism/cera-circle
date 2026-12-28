export interface FindYoursField {
  label: string;
  value: string;
  whereToFind: string;
  copyable?: boolean;
}

export interface FindYoursPortalLink {
  label: string;
  url: string;
}

export interface FindYoursBundle {
  providerKey: string;
  providerName: string;
  envConfigured: boolean;
  envStatusText: string;
  autoFields: FindYoursField[];
  portalLinks: FindYoursPortalLink[];
  securityNote: string;
}

export function generateWebhookVerifyToken(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  for (let i = 0; i < 18; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `cera_verify_${suffix}`;
}

export function buildFindYoursBundle(params: {
  providerKey: string;
  providerName: string;
  origin: string;
  userEmail: string;
  userName: string;
  businessName: string;
  envConfigured: boolean;
  verifyToken: string;
}): FindYoursBundle {
  const {
    providerKey,
    providerName,
    userEmail,
    userName,
    businessName,
    envConfigured,
  } = params;

  const suggestedCompany = businessName.trim() || userName.trim() || "CERA Circle Company";

  switch (providerKey) {
    case "gmail":
      return {
        providerKey,
        providerName,
        envConfigured,
        envStatusText: envConfigured
          ? "1-click Google Connect is live! Just click Connect on the Gmail card and sign in."
          : "1-click Gmail Connect is currently awaiting activation by your CERA administrator.",
        autoFields: [
          {
            label: "Your Google Account Email to Sign In With",
            value: userEmail || "Sign in with any Gmail / Google Workspace email",
            whereToFind: "Choose this account when the Google permission popup opens",
            copyable: Boolean(userEmail),
          },
          {
            label: "What CERA Will Access (Scoped Only)",
            value: "Send outgoing emails & track your reply threads",
            whereToFind: "Shown on the Google permission consent screen — you can revoke anytime",
            copyable: false,
          },
          {
            label: "How to Connect",
            value: "Click Connect on the Gmail card -> Allow Access",
            whereToFind: "No technical or developer setup needed",
            copyable: false,
          },
        ],
        portalLinks: [
          { label: "Open Gmail Inbox", url: "https://mail.google.com" },
          { label: "Manage Google App Permissions", url: "https://myaccount.google.com/permissions" },
        ],
        securityNote:
          "You never need to configure servers or API keys — standard Google OAuth keeps your password private and lets you disconnect in 1 click.",
      };

    case "youtube":
      return {
        providerKey,
        providerName,
        envConfigured,
        envStatusText: envConfigured
          ? "1-click YouTube Connect is live! Make sure your Google account has a YouTube channel."
          : "1-click YouTube Connect is currently awaiting activation by your CERA administrator.",
        autoFields: [
          {
            label: "Google Account Email",
            value: userEmail || "Choose your YouTube Channel's Google account",
            whereToFind: "Check top-right avatar in YouTube Studio to confirm which email owns your channel",
            copyable: Boolean(userEmail),
          },
          {
            label: "Channel Prerequisite",
            value: "An active YouTube Channel (Personal or Brand Account)",
            whereToFind: "YouTube Studio -> Settings -> Channel -> Basic info",
            copyable: false,
          },
          {
            label: "Supported Video Visibility",
            value: "Private, Unlisted, or Public (choose before each upload)",
            whereToFind: "Selected inside your CERA Work task when publishing",
            copyable: false,
          },
        ],
        portalLinks: [
          { label: "Open YouTube Studio", url: "https://studio.youtube.com" },
          { label: "Create / Switch Channel", url: "https://www.youtube.com/channel_switcher" },
        ],
        securityNote:
          "Your channel remains fully under your Google Account — CERA only uploads videos you explicitly approve.",
      };

    case "slack":
      return {
        providerKey,
        providerName,
        envConfigured,
        envStatusText: envConfigured
          ? "1-click Slack Connect is live! Sign into your Slack workspace and map channels."
          : "Slack 1-click connect is being enabled by your CERA administrator — Manual Fallback keeps tasks moving.",
        autoFields: [
          {
            label: "Account Role Needed in Slack",
            value: "Workspace Member (or Workspace Admin if app approvals are restricted)",
            whereToFind: "Slack -> Workspace Name -> Settings & administration -> Manage apps",
            copyable: false,
          },
          {
            label: "Suggested Channel Name for Your Workspace",
            value: `#cera-${suggestedCompany.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "projects"}`,
            whereToFind: "Create this #channel in Slack, then map projects to it right inside this card",
            copyable: true,
          },
          {
            label: "What CERA Posts to Slack",
            value: "Task assignments, overdue alerts & Approve / Complete buttons",
            whereToFind: "Configured per project under Project-to-Slack Channel Mapping",
            copyable: false,
          },
        ],
        portalLinks: [
          { label: "Open Slack Web Workspace", url: "https://app.slack.com/client" },
          { label: "Slack App Management", url: "https://slack.com/apps" },
        ],
        securityNote:
          "CERA only posts to the specific Slack channels you map — it does not read unrelated private DMs.",
      };

    case "tally":
      return {
        providerKey,
        providerName,
        envConfigured: true,
        envStatusText: "Account Tally Layer 1 (XML/CSV Export) is active right now — no server setup needed.",
        autoFields: [
          {
            label: "Detected Company Name from Your Workspace",
            value: suggestedCompany,
            whereToFind: "Must match your Company Name inside TallyPrime (F11 / Alter Company)",
            copyable: true,
          },
          {
            label: "Where to Import Exported XML in TallyPrime",
            value: "Gateway of Tally -> Import -> Vouchers",
            whereToFind: "Download the .xml inside any Work task -> Tools & Receipts -> Account Tally",
            copyable: false,
          },
        ],
        portalLinks: [
          { label: "TallyPrime Import Guide", url: "https://help.tallysolutions.com" },
        ],
        securityNote:
          "Your TallyPrime ledger stays offline on your accountant's machine; you control every XML/CSV import.",
      };

    case "whatsapp":
      return {
        providerKey,
        providerName,
        envConfigured: false,
        envStatusText: "WhatsApp Business live sync is in Phase 2 — Manual Fallback is active so tasks work today.",
        autoFields: [
          {
            label: "What Your Business Needs Ready",
            value: "Meta Business Portfolio + Dedicated WhatsApp Business Phone Number",
            whereToFind: "Meta Business Suite -> Business Settings -> WhatsApp Accounts",
            copyable: false,
          },
          {
            label: "Suggested Business Display Name",
            value: suggestedCompany,
            whereToFind: "WhatsApp Business Manager -> Phone Numbers -> Display Name (must match legal/brand name)",
            copyable: true,
          },
          {
            label: "Popular Indian BSP Alternatives (Optional)",
            value: "Interakt, Gupshup, Wati, or Twilio",
            whereToFind: "Check if your team already pays for a WhatsApp provider to reuse your existing number",
            copyable: false,
          },
        ],
        portalLinks: [
          { label: "WhatsApp Business Manager", url: "https://business.facebook.com/wa/manage/phone-numbers/" },
          { label: "Meta Business Suite", url: "https://business.facebook.com/" },
        ],
        securityNote:
          "When Phase 2 linking goes live, you'll simply sign in with your Meta Business or BSP account directly from this card — no code or .env files needed.",
      };

    case "instagram":
      return {
        providerKey,
        providerName,
        envConfigured: false,
        envStatusText:
          "Instagram live publishing is in Phase 2 — works via Direct Instagram Login OR via a linked Facebook Page.",
        autoFields: [
          {
            label: "Account Type Required",
            value: "Instagram Professional Account (Business or Creator)",
            whereToFind:
              "Instagram App -> Settings and activity -> Account type and tools -> Switch to professional account",
            copyable: false,
          },
          {
            label: "2 Ways to Link Your Account",
            value: "Option 1: Direct Instagram Login (standalone)  |  Option 2: Linked Facebook Page (Meta Business Suite)",
            whereToFind:
              "Choose standalone Instagram Login unless you already manage your Instagram inside Meta Business Suite",
            copyable: false,
          },
        ],
        portalLinks: [
          { label: "Open Instagram Web", url: "https://www.instagram.com/" },
          { label: "Meta Business Suite (Optional)", url: "https://business.facebook.com/" },
          {
            label: "Switch to Professional Account Guide",
            url: "https://help.instagram.com/502981923235522",
          },
        ],
        securityNote:
          "Both Direct Instagram Login and Linked Facebook Page publishing are supported once live OAuth is enabled — Manual Fallback works today.",
      };

    case "linkedin":
      return {
        providerKey,
        providerName,
        envConfigured: false,
        envStatusText: "LinkedIn live publishing is in Phase 2 — Manual Fallback is active today.",
        autoFields: [
          {
            label: "Supported Account Types",
            value: "Personal LinkedIn Profile OR LinkedIn Company Page (Super Admin)",
            whereToFind: "Check your Company Page -> Admin settings -> Manage admins",
            copyable: false,
          },
          {
            label: "Suggested Company Page Name",
            value: suggestedCompany,
            whereToFind: "Verify your brand Page URL at linkedin.com/company/...",
            copyable: true,
          },
        ],
        portalLinks: [
          { label: "Open LinkedIn Feed", url: "https://www.linkedin.com/feed/" },
          { label: "LinkedIn Company Pages", url: "https://www.linkedin.com/company/setup/new/" },
        ],
        securityNote:
          "You only authorize standard post sharing — CERA never accesses private InMail messages.",
      };

    case "x":
      return {
        providerKey,
        providerName,
        envConfigured: false,
        envStatusText: "X (Twitter) live publishing is in Phase 2 — Manual Fallback is active today.",
        autoFields: [
          {
            label: "Account Prerequisite",
            value: "Active X (@handle) account",
            whereToFind: "Check your handle in X Profile -> Settings & privacy",
            copyable: false,
          },
          {
            label: "Supported Post Format",
            value: "280-char announcements + image/video attachments from CERA Storage",
            whereToFind: "Choose approved assets right inside Work -> Tools & Receipts",
            copyable: false,
          },
        ],
        portalLinks: [
          { label: "Open X Home", url: "https://x.com/home" },
        ],
        securityNote:
          "Manual Fallback lets you log live X post URLs cleanly onto your tasks right away.",
      };

    case "facebook":
      return {
        providerKey,
        providerName,
        envConfigured: false,
        envStatusText: "Facebook Pages publishing is in Phase 2 — Manual Fallback is active today.",
        autoFields: [
          {
            label: "Account Role Needed",
            value: "Facebook Page with Full Control / Admin Access",
            whereToFind: "Facebook Page -> Professional dashboard -> Page access",
            copyable: false,
          },
          {
            label: "Suggested Page Name",
            value: suggestedCompany,
            whereToFind: "Meta Business Suite -> All tools -> Page settings",
            copyable: true,
          },
        ],
        portalLinks: [
          { label: "Meta Business Suite", url: "https://business.facebook.com/" },
          { label: "Manage Facebook Pages", url: "https://www.facebook.com/pages/?category=your_pages" },
        ],
        securityNote:
          "Only needed if you want to post to a Facebook Page — standalone Instagram Login works without this.",
      };

    case "crm":
    default:
      return {
        providerKey,
        providerName,
        envConfigured: false,
        envStatusText: "CRM live sync (HubSpot / Zoho) is in Phase 2 — Manual Fallback is active today.",
        autoFields: [
          {
            label: "Supported CRMs",
            value: "HubSpot CRM or Zoho CRM",
            whereToFind: "Confirm which CRM your sales team uses to track client deals",
            copyable: false,
          },
          {
            label: "What to Check Before Linking",
            value: "Admin permissions + your 'Closed Won' pipeline stage name",
            whereToFind: "HubSpot Settings -> Integrations | OR | Zoho CRM -> Setup -> Marketplace / APIs",
            copyable: false,
          },
        ],
        portalLinks: [
          { label: "Open HubSpot Login", url: "https://app.hubspot.com/" },
          { label: "Open Zoho CRM", url: "https://crm.zoho.com/" },
        ],
        securityNote:
          "Once enabled, connecting HubSpot or Zoho will be a guided workspace sign-in — no technical config needed.",
      };
  }
}
