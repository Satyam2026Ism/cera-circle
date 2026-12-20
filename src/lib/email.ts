import { Resend } from "resend";

function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return null;
  return new Resend(key);
}

const FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL?.trim() || "CERA Circle <onboarding@resend.dev>";

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; error?: string }> {
  const resend = getResend();
  if (!resend) {
    console.info("[CERA Mail Dev Fallback]", params.to, params.subject);
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }

  try {
    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    });
    if (result.error) {
      console.warn("[CERA Mail Sandbox/Notice]", result.error.message);
      return { sent: false, error: result.error.message };
    }
    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Email send failed";
    console.warn("[CERA Mail Error]", message);
    return { sent: false, error: message };
  }
}

export async function sendTeamInviteEmail(params: {
  to: string;
  businessName: string;
  inviterName: string;
  role: string;
  inviteUrl: string;
}) {
  return sendTransactionalEmail({
    to: params.to,
    subject: `You're invited to ${params.businessName} on CERA Circle`,
    html: `
      <div style="font-family: Arial, sans-serif; background:#0A0B0E; color:#FFFFFF; padding:32px; border-radius:12px;">
        <h2 style="color:#FF6B00; margin:0 0 12px;">cera. circle</h2>
        <p style="font-size:16px; line-height:1.5;">
          <strong>${params.inviterName}</strong> has invited you to join
          <strong>${params.businessName}</strong> as <strong>${params.role}</strong>.
        </p>
        <p style="margin:24px 0;">
          <a href="${params.inviteUrl}" style="background:#FF6B00; color:#FFFFFF; padding:12px 24px; border-radius:999px; text-decoration:none; font-weight:bold;">
            Review Access & Accept Invitation
          </a>
        </p>
        <p style="color:#9CA3AF; font-size:12px;">
          If the button does not open, copy this link: ${params.inviteUrl}
        </p>
      </div>
    `,
  });
}
