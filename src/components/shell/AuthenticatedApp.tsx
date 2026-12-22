"use client";

import React, { useCallback, useState } from "react";
import { MePayload } from "@/types/cera";
import { AppShell, PrimaryTab } from "@/components/shell/AppShell";
import { OnboardingWizard } from "@/components/auth/AuthOnboardingView";
import { MeSectionTab, MeWorkspace } from "@/components/me/MeWorkspace";
import { CircleTab } from "@/components/tabs/CircleTab";
import { WorkTab } from "@/components/tabs/WorkTab";
import { CeraTab } from "@/components/tabs/CeraTab";
import { ExploreTab } from "@/components/tabs/ExploreTab";

export function AuthenticatedApp({
  initialData,
  activeTab,
  meSection,
  meScreen,
  inviteToken,
}: {
  initialData: MePayload;
  activeTab: PrimaryTab;
  meSection?: MeSectionTab;
  meScreen?: string;
  inviteToken?: string;
}) {
  const [data, setData] = useState<MePayload>(initialData);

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

  return (
    <AppShell data={data} activeTab={activeTab} onRefresh={refresh}>
      {activeTab === "circle" && <CircleTab data={data} onRefresh={refresh} />}
      {activeTab === "work" && <WorkTab data={data} onRefresh={refresh} />}
      {activeTab === "cera" && <CeraTab data={data} onRefresh={refresh} />}
      {activeTab === "explore" && (
        <ExploreTab data={data} onRefresh={refresh} />
      )}
      {activeTab === "me" && (
        <MeWorkspace
          data={data}
          initialSection={meSection}
          initialScreen={meScreen}
          inviteToken={inviteToken}
          onRefresh={refresh}
        />
      )}
    </AppShell>
  );
}
