"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { usePathname } from "next/navigation";
import { MePayload } from "@/types/cera";
import { AppShell, PrimaryTab } from "@/components/shell/AppShell";
import { OnboardingWizard } from "@/components/auth/AuthOnboardingView";

interface WorkspaceContextValue {
  data: MePayload;
  refresh: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}

function resolveTabFromPathname(pathname: string): PrimaryTab {
  if (pathname === "/" || pathname.startsWith("/circle")) return "circle";
  if (pathname.startsWith("/work")) return "work";
  if (pathname.startsWith("/cera")) return "cera";
  if (pathname.startsWith("/explore")) return "explore";
  if (pathname.startsWith("/me")) return "me";
  return "circle";
}

export function WorkspaceProvider({
  initialData,
  children,
}: {
  initialData: MePayload;
  children: React.ReactNode;
}) {
  const [data, setData] = useState<MePayload>(initialData);
  const pathname = usePathname();

  const refresh = useCallback(async () => {
    const res = await fetch("/api/v1/me", { cache: "no-store" });
    if (res.ok) {
      const next = (await res.json()) as MePayload;
      setData(next);
    }
  }, []);

  if (data.personal.profile && !data.personal.profile.onboardingCompleted) {
    return (
      <OnboardingWizard
        initialName={data.personal.profile.fullName || data.user.name}
        onComplete={refresh}
      />
    );
  }

  const activeTab = resolveTabFromPathname(pathname);

  return (
    <WorkspaceContext.Provider value={{ data, refresh }}>
      <AppShell data={data} activeTab={activeTab} onRefresh={refresh}>
        {children}
      </AppShell>
    </WorkspaceContext.Provider>
  );
}
