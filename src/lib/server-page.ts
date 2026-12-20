import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/session";
import { buildMePayload } from "@/lib/me-loader";
import type { MePayload } from "@/types/cera";

export async function requireAuthenticatedMePayload(): Promise<MePayload> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/login");
  }
  return buildMePayload(ctx);
}
