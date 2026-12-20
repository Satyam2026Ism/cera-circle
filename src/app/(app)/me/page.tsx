"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useWorkspace } from "@/components/shell/WorkspaceContext";
import { MeSectionTab, MeWorkspace } from "@/components/me/MeWorkspace";
import { formatBetterAuthError } from "@/lib/auth-errors";

function normalizeRoute(
  rawSection: string | null,
  rawScreen: string | null
): { section: MeSectionTab; screen?: string } {
  if (rawSection === "integrations") {
    return { section: "control", screen: "connected_authority" };
  }
  if (
    rawSection === "business" ||
    rawSection === "cera_identity" ||
    rawSection === "control"
  ) {
    return { section: rawSection, screen: rawScreen ?? undefined };
  }
  if (rawSection === "cera-identity") {
    return { section: "cera_identity", screen: rawScreen ?? undefined };
  }
  return { section: "personal", screen: rawScreen ?? undefined };
}

function MePageInner() {
  const { data, refresh } = useWorkspace();
  const searchParams = useSearchParams();

  const { section, screen } = normalizeRoute(
    searchParams.get("section"),
    searchParams.get("screen")
  );
  const inviteToken = searchParams.get("invite") ?? undefined;
  const intConnected = searchParams.get("int_connected");
  const intError = searchParams.get("int_error");
  const authError = formatBetterAuthError(
    searchParams.get("error"),
    searchParams.get("error_description")
  );

  return (
    <div className="space-y-3">
      {intConnected && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-300">
          Connected {intConnected.toUpperCase()} cleanly to the active workspace!
        </div>
      )}
      {intError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-300">
          Connector note: {intError}
        </div>
      )}
      {authError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-300">
          {authError}
        </div>
      )}
      <MeWorkspace
        key={`${section}:${screen ?? ""}:${inviteToken ?? ""}`}
        data={data}
        initialSection={section}
        initialScreen={screen}
        inviteToken={inviteToken}
        onRefresh={refresh}
      />
    </div>
  );
}

export default function MePage() {
  return (
    <Suspense
      fallback={
        <div className="h-40 animate-pulse rounded-3xl border border-white/10 bg-white/[0.03]" />
      }
    >
      <MePageInner />
    </Suspense>
  );
}
