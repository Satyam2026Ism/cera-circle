import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, integrationConnections } from "@/db";
import { checkBusinessAccess, getAuthenticatedContext } from "@/lib/session";
import { newId } from "@/lib/utils";
import {
  encryptTokensJson,
  verifyOAuthState,
} from "@/lib/integrations/crypto";
import { getConnectorAdapter } from "@/lib/integrations/registry";
import { findContextConnection } from "@/lib/integrations/service";
import { OAUTH_STATE_COOKIE } from "../../route";

function resolveBaseUrl(req: NextRequest): string {
  const fwdHost = req.headers.get("x-forwarded-host");
  const fwdProto = req.headers.get("x-forwarded-proto") || "https";
  if (fwdHost) {
    return `${fwdProto}://${fwdHost}`;
  }
  return req.nextUrl.origin;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const baseUrl = resolveBaseUrl(req);
  const errorRedirect = (msg: string) => {
    const u = new URL("/me", baseUrl);
    u.searchParams.set("section", "control");
    u.searchParams.set("screen", "connected_authority");
    u.searchParams.set("int_error", msg);
    const res = NextResponse.redirect(u);
    res.cookies.delete(OAUTH_STATE_COOKIE);
    return res;
  };

  const oauthErr = req.nextUrl.searchParams.get("error");
  if (oauthErr) {
    return errorRedirect(`OAuth cancelled or denied (${oauthErr})`);
  }

  const code = req.nextUrl.searchParams.get("code");
  const stateParam = req.nextUrl.searchParams.get("state");
  const nonceCookie = req.cookies.get(OAUTH_STATE_COOKIE)?.value;

  if (!code || !stateParam || !nonceCookie) {
    return errorRedirect("Missing OAuth state or verification code.");
  }

  const parsedState = verifyOAuthState<{
    userId: string;
    contextType: "personal" | "business";
    businessId: string | null;
    providerKey: string;
    nonce: string;
    createdAt: number;
  }>(stateParam);

  if (
    !parsedState ||
    parsedState.nonce !== nonceCookie ||
    parsedState.providerKey !== provider ||
    Date.now() - parsedState.createdAt > 10 * 60 * 1000
  ) {
    return errorRedirect("Invalid or expired OAuth state. Try connecting again.");
  }

  const ctx = await getAuthenticatedContext();
  if (!ctx || ctx.user.id !== parsedState.userId) {
    return errorRedirect("Authenticated session mismatch. Sign in and retry.");
  }

  if (parsedState.contextType === "business") {
    if (!parsedState.businessId) {
      return errorRedirect("Missing target business workspace ID.");
    }
    const access = await checkBusinessAccess(
      ctx.user.id,
      parsedState.businessId
    );
    if (!access.allowed) {
      return errorRedirect("You no longer have access to this business workspace.");
    }
  }

  const adapter = getConnectorAdapter(provider);
  if (!adapter || adapter.meta.authMode !== "oauth") {
    return errorRedirect(`Unknown OAuth provider: ${provider}`);
  }

  try {
    const oauthResult = await adapter.handleCallback({ code, baseUrl });
    const encryptedTokensJson = encryptTokensJson(oauthResult.tokens);

    const existing = await findContextConnection({
      providerKey: provider,
      contextType: parsedState.contextType,
      userId: ctx.user.id,
      businessId:
        parsedState.contextType === "business" ? parsedState.businessId : null,
    });

    if (existing) {
      await db
        .update(integrationConnections)
        .set({
          status: "connected",
          accountLabel: oauthResult.accountLabel,
          encryptedTokensJson,
          scopesJson: oauthResult.scopes,
          metadataJson: {
            ...(existing.metadataJson || {}),
            ...(oauthResult.metadata || {}),
          },
          updatedAt: new Date(),
        })
        .where(eq(integrationConnections.id, existing.id));
    } else {
      await db.insert(integrationConnections).values({
        id: newId("int"),
        providerKey: provider,
        contextType: parsedState.contextType,
        userId: ctx.user.id,
        businessId:
          parsedState.contextType === "business"
            ? parsedState.businessId
            : null,
        status: "connected",
        accountLabel: oauthResult.accountLabel,
        encryptedTokensJson,
        scopesJson: oauthResult.scopes,
        metadataJson: oauthResult.metadata || {},
      });
    }

    const okUrl = new URL("/me", baseUrl);
    okUrl.searchParams.set("section", "control");
    okUrl.searchParams.set("screen", "connected_authority");
    okUrl.searchParams.set("int_connected", provider);
    const res = NextResponse.redirect(okUrl);
    res.cookies.delete(OAUTH_STATE_COOKIE);
    return res;
  } catch (err) {
    return errorRedirect(
      err instanceof Error ? err.message : `Failed to connect ${provider}`
    );
  }
}
