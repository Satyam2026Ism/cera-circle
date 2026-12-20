import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db, businesses, businessMemberships, userProfiles } from "@/db";
import { ensureUserBootstrapped } from "@/lib/bootstrap-user";

export interface AuthenticatedContext {
  user: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
    emailVerified: boolean;
    twoFactorEnabled?: boolean | null;
  };
  profile: typeof userProfiles.$inferSelect;
  sessionToken: string;
  sessionId: string;
  activeContextType: "personal" | "business";
  activeBusinessId: string | null;
  activeBusiness: typeof businesses.$inferSelect | null;
}

export async function getAuthenticatedContext(): Promise<AuthenticatedContext | null> {
  const reqHeaders = await headers();
  const sessionData = await auth.api.getSession({
    headers: reqHeaders,
  });

  if (!sessionData?.user || !sessionData?.session) {
    return null;
  }

  const profile = await ensureUserBootstrapped({
    id: sessionData.user.id,
    name: sessionData.user.name,
    email: sessionData.user.email,
    image: sessionData.user.image,
  });

  let activeContextType: "personal" | "business" =
    profile.activeContextType === "business" ? "business" : "personal";
  let activeBusinessId: string | null = profile.activeBusinessId || null;
  let activeBusiness: typeof businesses.$inferSelect | null = null;

  // Enforce strict server-side membership check before honoring business context
  if (activeContextType === "business" && activeBusinessId) {
    const access = await checkBusinessAccess(sessionData.user.id, activeBusinessId);
    if (!access.allowed) {
      activeContextType = "personal";
      activeBusinessId = null;
    } else {
      activeBusiness = access.business;
    }
  } else {
    activeContextType = "personal";
    activeBusinessId = null;
  }

  return {
    user: sessionData.user,
    profile,
    sessionToken: sessionData.session.token,
    sessionId: sessionData.session.id,
    activeContextType,
    activeBusinessId,
    activeBusiness,
  };
}

export async function checkBusinessAccess(userId: string, businessId: string) {
  const [biz] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .limit(1);

  if (!biz) {
    return { allowed: false as const, business: null, membership: null };
  }

  if (biz.ownerId === userId) {
    return {
      allowed: true as const,
      business: biz,
      role: "owner",
      permissions: ["full_access", "admin", "projects", "clients", "offers", "portfolio", "credentials"],
    };
  }

  const [membership] = await db
    .select()
    .from(businessMemberships)
    .where(
      and(
        eq(businessMemberships.businessId, businessId),
        eq(businessMemberships.userId, userId),
        eq(businessMemberships.status, "active")
      )
    )
    .limit(1);

  if (!membership) {
    return { allowed: false as const, business: null, membership: null };
  }

  return {
    allowed: true as const,
    business: biz,
    role: membership.role,
    permissions: membership.permissions,
    membership,
  };
}

export function hasBusinessPermission(
  permissions: string[],
  required: string
): boolean {
  return (
    permissions.includes("full_access") ||
    permissions.includes("admin") ||
    permissions.includes(required)
  );
}
