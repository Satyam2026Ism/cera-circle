"use client";

import React, { useEffect, useState } from "react";
import { Building2, CheckCircle2 } from "lucide-react";
import { MePayload } from "@/types/cera";
import {
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
  ToastBanner,
} from "@/components/ui/Primitives";
import {
  MePersonalSection,
  PersonalScreen,
} from "@/components/me/MePersonalSection";
import {
  BusinessScreen,
  MeBusinessSection,
} from "@/components/me/MeBusinessSection";
import {
  CeraIdentityScreen,
  MeCeraIdentitySection,
} from "@/components/me/MeCeraIdentitySection";
import {
  ControlScreen,
  MeControlSection,
} from "@/components/me/MeControlSection";

export type MeSectionTab = "personal" | "business" | "cera_identity" | "control";

export function MeWorkspace({
  data,
  initialSection = "personal",
  initialScreen,
  inviteToken,
  onRefresh,
}: {
  data: MePayload;
  initialSection?: MeSectionTab;
  initialScreen?: string;
  inviteToken?: string;
  onRefresh: () => Promise<void>;
}) {
  const [section, setSection] = useState<MeSectionTab>(initialSection);
  const [personalScreen, setPersonalScreen] = useState<PersonalScreen>(
    initialSection === "personal" && initialScreen
      ? (initialScreen as PersonalScreen)
      : "landing"
  );
  const [businessScreen, setBusinessScreen] = useState<BusinessScreen>(
    initialSection === "business" && initialScreen === "create"
      ? "create"
      : "selector"
  );
  const [ceraScreen, setCeraScreen] = useState<CeraIdentityScreen>("landing");
  const [controlScreen, setControlScreen] = useState<ControlScreen>(
    initialSection === "control" &&
      (initialScreen === "connected_authority" ||
        initialScreen === "privacy_security" ||
        initialScreen === "membership_support")
      ? initialScreen
      : "landing"
  );
  const [selectedBizId, setSelectedBizId] = useState<string | null>(
    data.activeContext.businessId || data.businesses[0]?.id || null
  );
  const [toast, setToast] = useState<string | null>(null);
  const [invitePreview, setInvitePreview] = useState<{
    token?: string | null;
    membershipId?: string;
    businessName: string;
    industry: string;
    role: string;
    department: string;
    permissions: string[];
  } | null>(null);
  const [acceptingInvite, setAcceptingInvite] = useState(false);

  useEffect(() => {
    if (!inviteToken) return;
    fetch(`/api/v1/me/business/accept?token=${encodeURIComponent(inviteToken)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((preview) => {
        if (preview && preview.status === "invited") {
          setInvitePreview({ token: inviteToken, ...preview });
        }
      })
      .catch(() => {});
  }, [inviteToken]);

  async function decideInvite(decision: "accept" | "decline") {
    if (!invitePreview) return;
    setAcceptingInvite(true);
    try {
      const res = await fetch("/api/v1/me/business/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(invitePreview.token ? { token: invitePreview.token } : {}),
          ...(invitePreview.membershipId
            ? { membershipId: invitePreview.membershipId }
            : {}),
          decision,
        }),
      });
      if (res.ok) {
        const payload = await res.json();
        setInvitePreview(null);
        if (decision === "accept" && payload.businessId) {
          setSelectedBizId(payload.businessId);
          setSection("business");
          setBusinessScreen("overview");
          showToast("Joined business workspace!");
        } else {
          showToast("Invitation declined");
        }
        await onRefresh();
      }
    } finally {
      setAcceptingInvite(false);
    }
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3500);
  }

  const tabs: Array<{ id: MeSectionTab; label: string }> = [
    { id: "personal", label: "Personal" },
    { id: "business", label: "Business" },
    { id: "cera_identity", label: "CERA Identity" },
    { id: "control", label: "Control" },
  ];

  return (
    <div className="space-y-4">
      {/* Screen 01 Primary 4-Section Pill Switcher: Personal | Business | CERA Identity | Control */}
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-[var(--cera-surface)] p-1.5 border border-[var(--cera-border-strong)] shadow-sm">
        {tabs.map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSection(tab.id);
                if (tab.id === "personal") setPersonalScreen("landing");
                if (tab.id === "business") setBusinessScreen("selector");
                if (tab.id === "cera_identity") setCeraScreen("landing");
                if (tab.id === "control") setControlScreen("landing");
              }}
              className={`rounded-xl py-2 px-1.5 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer truncate border ${
                active
                  ? "cera-btn-orange border-[#FF8C24] text-white"
                  : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-text-muted)] hover:border-[#FF6B00]/60 hover:text-[var(--cera-text)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Auto In-App Workspace Invitation Detection (Batch 05) */}
      {data.pendingInvites.length > 0 && (
        <div className="space-y-2">
          {data.pendingInvites.map((inv) => (
            <GlowCard
              key={inv.id}
              glow
              className="p-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/15 flex items-center justify-center text-[var(--cera-orange-text)] shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">
                    You&apos;re Invited to {inv.businessName}
                  </p>
                  <p className="text-[11px] text-[var(--cera-text-muted)] truncate">
                    {inv.role} • {inv.department}
                  </p>
                </div>
              </div>
              <OrangeButton
                onClick={() =>
                  setInvitePreview({
                    membershipId: inv.id,
                    token: inv.inviteToken,
                    businessName: inv.businessName,
                    industry: inv.industry,
                    role: inv.role,
                    department: inv.department,
                    permissions: inv.permissions,
                  })
                }
                className="px-3.5 py-1.5 text-xs shrink-0"
              >
                Review Access
              </OrangeButton>
            </GlowCard>
          ))}
        </div>
      )}

      {section === "personal" && (
        <MePersonalSection
          data={data}
          screen={personalScreen}
          onNavigate={setPersonalScreen}
          onGoToBusiness={() => {
            setSection("business");
            setBusinessScreen("selector");
          }}
          onRefresh={onRefresh}
          onToast={showToast}
        />
      )}

      {section === "business" && (
        <MeBusinessSection
          data={data}
          screen={businessScreen}
          selectedBusinessId={selectedBizId}
          onSelectBusiness={setSelectedBizId}
          onNavigate={setBusinessScreen}
          onRefresh={onRefresh}
          onToast={showToast}
        />
      )}

      {section === "cera_identity" && (
        <MeCeraIdentitySection
          data={data}
          screen={ceraScreen}
          onNavigate={setCeraScreen}
          onRefresh={onRefresh}
          onToast={showToast}
        />
      )}

      {section === "control" && (
        <MeControlSection
          data={data}
          screen={controlScreen}
          onNavigate={setControlScreen}
          onGoToBusiness={() => {
            setSection("business");
            setBusinessScreen("selector");
          }}
          onRefresh={onRefresh}
          onToast={showToast}
        />
      )}

      <ModalSheet
        open={Boolean(invitePreview)}
        onClose={() => setInvitePreview(null)}
        title="You're Invited"
        subtitle="Review your scoped permissions before joining this organisation."
      >
        {invitePreview && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#FF6B00]/50 bg-[var(--cera-nested-bg)] p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF6B00]/15 flex items-center justify-center text-[var(--cera-orange-text)]">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold">{invitePreview.businessName}</p>
                <p className="text-xs text-[var(--cera-text-muted)]">
                  {invitePreview.role} • {invitePreview.department}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold">Access Summary</p>
              <div className="flex flex-wrap gap-1.5">
                {invitePreview.permissions.map((p) => (
                  <StatusBadge
                    key={p}
                    label={p.replace(/_/g, " ")}
                    tone="orange"
                  />
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <OutlineButton
                disabled={acceptingInvite}
                onClick={() => decideInvite("decline")}
                className="flex-1"
              >
                Decline
              </OutlineButton>
              <OrangeButton
                loading={acceptingInvite}
                onClick={() => decideInvite("accept")}
                className="flex-1"
              >
                <CheckCircle2 className="w-4 h-4" /> Accept & Join
              </OrangeButton>
            </div>
          </div>
        )}
      </ModalSheet>

      <ToastBanner message={toast} onClear={() => setToast(null)} />
    </div>
  );
}
