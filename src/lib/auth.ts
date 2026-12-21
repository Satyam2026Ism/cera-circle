import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { twoFactor } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { sendTransactionalEmail } from "@/lib/email";

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
const hasResendKey = Boolean(process.env.RESEND_API_KEY?.trim());
const enforceEmailVerification =
  process.env.REQUIRE_EMAIL_VERIFICATION === "true" && hasResendKey;
const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined;
const vercelUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : undefined;
const vercelBranchUrl = process.env.VERCEL_BRANCH_URL
  ? `https://${process.env.VERCEL_BRANCH_URL}`
  : undefined;

export const auth = betterAuth({
  appName: "CERA Circle",
  baseURL:
    process.env.BETTER_AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    vercelProdUrl ||
    vercelUrl ||
    "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: enforceEmailVerification,
  },
  ...(hasResendKey
    ? {
        emailVerification: {
          sendOnSignUp: true,
          autoSignInAfterVerification: true,
          sendVerificationEmail: async ({
            user,
            url,
          }: {
            user: { email: string; name?: string | null };
            url: string;
          }) => {
            await sendTransactionalEmail({
              to: user.email,
              subject: "Verify your CERA Circle email",
              html: `
                <div style="font-family: Arial, sans-serif; background:#0A0B0E; color:#FFFFFF; padding:32px; border-radius:12px;">
                  <h2 style="color:#FF6B00; margin:0 0 12px;">cera. circle</h2>
                  <p style="font-size:15px; line-height:1.5;">
                    Hi ${user.name || "there"}, verify your email address to activate your CERA Circle workspace:
                  </p>
                  <p style="margin:24px 0;">
                    <a href="${url}" style="background:#FF6B00; color:#FFFFFF; padding:12px 24px; border-radius:999px; text-decoration:none; font-weight:bold;">
                      Verify Email Address
                    </a>
                  </p>
                  <p style="color:#9CA3AF; font-size:12px;">
                    If the button does not open, copy this link: ${url}
                  </p>
                </div>
              `,
            });
          },
        },
      }
    : {}),
  socialProviders:
    googleClientId && googleClientSecret
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        }
      : undefined,
  plugins: [
    twoFactor({
      issuer: "CERA Circle",
    }),
    nextCookies(),
  ],
  onAPIError: {
    errorURL: "/login",
  },
  trustedOrigins: [
    "http://localhost:3000",
    "https://*.vercel.app",
    ...(process.env.NEXT_PUBLIC_APP_URL ? [process.env.NEXT_PUBLIC_APP_URL] : []),
    ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
    ...(vercelProdUrl ? [vercelProdUrl] : []),
    ...(vercelUrl ? [vercelUrl] : []),
    ...(vercelBranchUrl ? [vercelBranchUrl] : []),
  ],
});

export type Session = typeof auth.$Infer.Session;
