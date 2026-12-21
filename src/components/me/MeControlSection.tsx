"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  ChevronRight,
  Coins,
  Crown,
  Download,
  HelpCircle,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Palette,
  ShieldCheck,
  Sliders,
  Trash2,
} from "lucide-react";
import {
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
  SubScreenHeader,
  ToggleSwitch,
} from "@/components/ui/Primitives";
import { CeraSignatureEmblem } from "@/components/brand/CeraIcons";
import { BrandProviderIcon } from "@/components/brand/BrandVisuals";
import { IntegrationsManager } from "@/components/integrations/IntegrationsManager";
import { MePayload } from "@/types/cera";
import { CONNECTED_ACCOUNTS_CATALOG } from "@/lib/constants";
import { authClient } from "@/lib/auth-client";
import { formatShortDate } from "@/lib/utils";

export type ControlScreen =
  | "landing"
  | "privacy_security"
  | "connected_authority"
  | "membership_support";

export function MeControlSection({
  data,
  screen,
  onNavigate,
  onGoToBusiness,
  onRefresh,
  onToast,
}: {
  data: MePayload;
  screen: ControlScreen;
  onNavigate: (s: ControlScreen) => void;
  onGoToBusiness: () => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const router = useRouter();
  const settings = data.control.settings;
  const connections = data.control.connectedAccounts;
  const credits = data.control.credits;
  const tickets = data.control.supportTickets;
  const sessions = data.control.sessions;

  // Modals
  const [sessionsModal, setSessionsModal] = useState(false);
  const [twoFaModal, setTwoFaModal] = useState(false);
  const [twoFaPassword, setTwoFaPassword] = useState("");
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [totpVerifyCode, setTotpVerifyCode] = useState("");
  const [twoFaLoading, setTwoFaLoading] = useState(false);
  const [showIdentityAccounts, setShowIdentityAccounts] = useState(true);

  const [connModal, setConnModal] = useState<{
    provider: string;
    name: string;
    placeholder: string;
    currentLabel: string;
    isConnected: boolean;
  } | null>(null);
  const [connInput, setConnInput] = useState("");

  const [ticketModal, setTicketModal] = useState<
    "help" | "dispute" | "data_delete" | null
  >(null);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketDetails, setTicketDetails] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [topUpOpen, setTopUpOpen] = useState(false);

  const [pwdModal, setPwdModal] = useState(false);
  const [currPwd, setCurrPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);
  const [linkingGoogle, setLinkingGoogle] = useState(false);

  async function patchSetting(payload: Record<string, unknown>, msg?: string) {
    const res = await fetch("/api/v1/me/control", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await onRefresh();
      if (msg) onToast(msg);
    }
  }

  async function handleEnable2FA(e: React.FormEvent) {
    e.preventDefault();
    setTwoFaLoading(true);
    try {
      if (!totpUri) {
        const res = await authClient.twoFactor.enable({
          password: twoFaPassword,
        });
        if (res.error) {
          onToast(res.error.message || "Could not start 2FA setup");
          return;
        }
        const payload = res.data as {
          totpURI?: string;
          backupCodes?: string[];
        } | null;
        if (payload?.totpURI) {
          setTotpUri(payload.totpURI);
        }
        if (payload?.backupCodes?.length) {
          setBackupCodes(payload.backupCodes);
        }
      } else {
        const res = await authClient.twoFactor.verifyTotp({
          code: totpVerifyCode.trim(),
        });
        if (res.error) {
          onToast(res.error.message || "Invalid 6-digit code");
          return;
        }
        setTwoFaModal(false);
        setTotpUri(null);
        setBackupCodes([]);
        setTwoFaPassword("");
        setTotpVerifyCode("");
        await onRefresh();
        onToast("Two-Factor Authentication enabled!");
      }
    } finally {
      setTwoFaLoading(false);
    }
  }

  async function handleDisable2FA(e: React.FormEvent) {
    e.preventDefault();
    setTwoFaLoading(true);
    try {
      const res = await authClient.twoFactor.disable({
        password: twoFaPassword,
      });
      if (res.error) {
        onToast(res.error.message || "Could not disable 2FA");
        return;
      }
      setTwoFaModal(false);
      setTwoFaPassword("");
      await onRefresh();
      onToast("Two-Factor Authentication disabled");
    } finally {
      setTwoFaLoading(false);
    }
  }

  async function handleExportData() {
    const res = await fetch("/api/v1/me/control", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "export_data" }),
    });
    if (res.ok) {
      const json = await res.json();
      const blob = new Blob([JSON.stringify(json, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cera-circle-export-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onToast("Your data export JSON downloaded");
    }
  }

  async function handleLinkGoogleSignIn() {
    setLinkingGoogle(true);
    try {
      const res = await authClient.linkSocial({
        provider: "google",
        callbackURL: "/me?section=control&screen=privacy_security",
        errorCallbackURL: "/me?section=control&screen=privacy_security",
      });
      if (res?.error) {
        onToast(res.error.message || "Could not start Google linking");
        setLinkingGoogle(false);
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not link Google");
      setLinkingGoogle(false);
    }
  }

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  // Screen 22: Privacy & Security
  if (screen === "privacy_security") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Privacy & Security"
          subtitle="Control your visibility, data consents, active sessions, and 2FA."
          onBack={() => onNavigate("landing")}
        />

        {/* Profile Visibility */}
        <GlowCard glow className="p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold">Profile Visibility</p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                Who can discover your public profile on CERA Circle
              </p>
            </div>
            <select
              value={settings?.profileVisibility || "circle_members"}
              onChange={(e) =>
                patchSetting(
                  { profileVisibility: e.target.value },
                  "Profile visibility updated"
                )
              }
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--cera-orange-text)] outline-none"
            >
              <option value="public">Everyone</option>
              <option value="circle_members">Circle Members</option>
              <option value="connections">Connections Only</option>
              <option value="private">Private</option>
            </select>
          </div>
        </GlowCard>

        {/* Consents & Preferences */}
        <GlowCard className="p-4 space-y-3.5">
          <p className="text-xs font-bold">Consents & Preferences</p>
          {[
            {
              key: "consentPersonaliseCera",
              label: "Use my data to personalise CERA",
              val: settings?.consentPersonaliseCera ?? true,
            },
            {
              key: "consentProductUpdates",
              label: "Receive product & feature updates",
              val: settings?.consentProductUpdates ?? true,
            },
            {
              key: "consentAiAnalysis",
              label: "Allow AI to analyse my activity for recommendations",
              val: settings?.consentAiAnalysis ?? false,
            },
          ].map((c) => (
            <div
              key={c.key}
              className="flex items-center justify-between gap-3 pt-1 border-t border-[var(--cera-border)]/50 first:border-t-0 first:pt-0"
            >
              <span className="text-xs text-[var(--cera-text-muted)]">
                {c.label}
              </span>
              <ToggleSwitch
                checked={c.val}
                onChange={(next) =>
                  patchSetting({ [c.key]: next }, "Consent preference saved")
                }
              />
            </div>
          ))}
        </GlowCard>

        {/* Security & Sessions */}
        <GlowCard
          onClick={() => setSessionsModal(true)}
          className="p-4 flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-bold">Session Management</p>
            <p className="text-[11px] text-[var(--cera-text-muted)]">
              View and revoke active device sessions
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge label={`${sessions.length} Active`} tone="green" />
            <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)]" />
          </div>
        </GlowCard>

        <GlowCard
          glow
          onClick={() => {
            setTotpUri(null);
            setTwoFaPassword("");
            setTwoFaModal(true);
          }}
          className="p-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <KeyRound className="w-4 h-4 text-[var(--cera-orange-text)]" />
            <div>
              <p className="text-xs font-bold">Two-Factor Authentication (2FA)</p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                Add TOTP authenticator protection to your account
              </p>
            </div>
          </div>
          <StatusBadge
            label={data.user.twoFactorEnabled ? "Enabled" : "Off"}
            tone={data.user.twoFactorEnabled ? "green" : "neutral"}
          />
        </GlowCard>

        <GlowCard
          onClick={() => {
            setCurrPwd("");
            setNewPwd("");
            setPwdModal(true);
          }}
          className="p-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <Lock className="w-4 h-4 text-[var(--cera-orange-text)]" />
            <div>
              <p className="text-xs font-bold">Change Password</p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                Update your email & password login credentials
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)]" />
        </GlowCard>

        <GlowCard className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
              />
            </svg>
            <div>
              <p className="text-xs font-bold">Google Sign-In</p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                {data.user.googleAuthLinked
                  ? "Linked — you can use Continue with Google anytime"
                  : `Link your Google account (${data.user.email}) for 1-click sign-in`}
              </p>
            </div>
          </div>
          {data.user.googleAuthLinked ? (
            <StatusBadge label="Linked" tone="green" />
          ) : (
            <OutlineButton
              disabled={linkingGoogle}
              onClick={handleLinkGoogleSignIn}
              className="text-xs py-1.5 px-3 shrink-0"
            >
              {linkingGoogle ? "Linking..." : "Link Google"}
            </OutlineButton>
          )}
        </GlowCard>

        {/* Data Retention & Theme */}
        <GlowCard className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold">Data Access & Retention</p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                Control how long CERA retains optional context
              </p>
            </div>
            <select
              value={settings?.dataRetentionDays || 365}
              onChange={(e) =>
                patchSetting(
                  { dataRetentionDays: Number(e.target.value) },
                  "Retention updated"
                )
              }
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-1.5 text-xs text-[var(--cera-text)] outline-none"
            >
              <option value={90}>90 Days</option>
              <option value={180}>180 Days</option>
              <option value={365}>1 Year</option>
              <option value={1095}>3 Years</option>
            </select>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--cera-border)]/60">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[var(--cera-orange-text)]" />
              <div>
                <p className="text-xs font-bold">Visual Theme</p>
                <p className="text-[11px] text-[var(--cera-text-muted)]">
                  PDF Dark Obsidian (default) or V3.3 Light Mode
                </p>
              </div>
            </div>
            <select
              value={settings?.themeMode || "dark"}
              onChange={(e) =>
                patchSetting(
                  { themeMode: e.target.value },
                  "Theme appearance updated"
                )
              }
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-1.5 text-xs text-[var(--cera-text)] outline-none"
            >
              <option value="dark">Dark (PDF UI)</option>
              <option value="light">Light (V3.3)</option>
            </select>
          </div>
        </GlowCard>

        {/* Active Sessions Modal */}
        <ModalSheet
          open={sessionsModal}
          onClose={() => setSessionsModal(false)}
          title="Active Sessions"
          subtitle="Revoke access from unfamiliar browsers or devices."
        >
          <div className="space-y-2.5">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold truncate">
                      {s.userAgent ? s.userAgent.slice(0, 46) : "Web Browser"}
                    </p>
                    {s.isCurrent && <StatusBadge label="This Device" tone="green" />}
                  </div>
                  <p className="text-[10px] text-[var(--cera-text-muted)] mt-0.5">
                    IP: {s.ipAddress || "Local"} • Started{" "}
                    {formatShortDate(s.createdAt)}
                  </p>
                </div>
                {!s.isCurrent && (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/v1/me/control", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "revoke_session",
                          sessionId: s.id,
                        }),
                      });
                      await onRefresh();
                      onToast("Session revoked");
                    }}
                    className="text-xs font-semibold text-rose-400 hover:underline cursor-pointer shrink-0"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
            {sessions.length > 1 && (
              <OutlineButton
                onClick={async () => {
                  await fetch("/api/v1/me/control", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "revoke_other_sessions" }),
                  });
                  await onRefresh();
                  onToast("All other sessions signed out");
                }}
                className="w-full"
              >
                Revoke All Other Sessions
              </OutlineButton>
            )}
          </div>
        </ModalSheet>

        {/* 2FA Setup Modal */}
        <ModalSheet
          open={twoFaModal}
          onClose={() => setTwoFaModal(false)}
          title={
            data.user.twoFactorEnabled
              ? "Disable Two-Factor Auth"
              : "Enable Two-Factor Auth (TOTP)"
          }
          subtitle="Note: Available for accounts with an email password set."
        >
          {data.user.twoFactorEnabled ? (
            <form onSubmit={handleDisable2FA} className="space-y-3">
              <input
                type="password"
                required
                value={twoFaPassword}
                onChange={(e) => setTwoFaPassword(e.target.value)}
                placeholder="Confirm your current password"
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
              />
              <OrangeButton
                type="submit"
                loading={twoFaLoading}
                className="w-full"
              >
                Disable 2FA
              </OrangeButton>
            </form>
          ) : (
            <form onSubmit={handleEnable2FA} className="space-y-3">
              {!totpUri ? (
                <>
                  <input
                    type="password"
                    required
                    value={twoFaPassword}
                    onChange={(e) => setTwoFaPassword(e.target.value)}
                    placeholder="Enter your account password"
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
                  />
                  <OrangeButton
                    type="submit"
                    loading={twoFaLoading}
                    className="w-full"
                  >
                    Generate Authenticator Secret
                  </OrangeButton>
                </>
              ) : (
                <>
                  <div className="rounded-xl border border-[#FF6B00]/45 bg-[var(--cera-nested-bg)] p-3 space-y-1.5">
                    <p className="text-xs font-bold text-[var(--cera-orange-text)]">
                      Add to Google Authenticator / 1Password
                    </p>
                    <p className="text-[11px] break-all text-[var(--cera-text-muted)] font-mono">
                      {totpUri}
                    </p>
                  </div>
                  {backupCodes.length > 0 && (
                    <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-amber-300">
                          Save Your Recovery Backup Codes
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(backupCodes.join("\n"));
                            onToast("Backup codes copied!");
                          }}
                          className="text-[11px] font-semibold text-[var(--cera-orange-text)] hover:underline cursor-pointer"
                        >
                          Copy All
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-[11px] font-mono text-[var(--cera-text)]">
                        {backupCodes.map((code) => (
                          <span key={code} className="rounded bg-black/20 px-2 py-0.5">
                            {code}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={totpVerifyCode}
                    onChange={(e) => setTotpVerifyCode(e.target.value)}
                    placeholder="Enter 6-digit TOTP code"
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-center tracking-[0.3em] text-sm text-[var(--cera-text)] outline-none"
                  />
                  <OrangeButton
                    type="submit"
                    loading={twoFaLoading}
                    className="w-full"
                  >
                    Verify & Activate 2FA
                  </OrangeButton>
                </>
              )}
            </form>
          )}
        </ModalSheet>

        {/* Change Password Modal */}
        <ModalSheet
          open={pwdModal}
          onClose={() => setPwdModal(false)}
          title="Change Password"
          subtitle="Applies to email/password accounts (Google-only accounts can set a password in future)."
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setPwdLoading(true);
              try {
                const res = await authClient.changePassword({
                  currentPassword: currPwd,
                  newPassword: newPwd,
                  revokeOtherSessions: false,
                });
                if (res.error) {
                  onToast(res.error.message || "Could not update password");
                  return;
                }
                setPwdModal(false);
                onToast("Password updated cleanly");
              } finally {
                setPwdLoading(false);
              }
            }}
            className="space-y-3"
          >
            <input
              type="password"
              required
              value={currPwd}
              onChange={(e) => setCurrPwd(e.target.value)}
              placeholder="Current password"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              placeholder="New password (min 8 characters)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <OrangeButton
              type="submit"
              loading={pwdLoading}
              className="w-full"
            >
              Update Password
            </OrangeButton>
          </form>
        </ModalSheet>
      </div>
    );
  }

  // Screen 23: Connected Accounts, Tools & CERA Authority
  if (screen === "connected_authority") {
    const identityProviders = CONNECTED_ACCOUNTS_CATALOG.filter(
      (c) => c.category === "identity"
    );

    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Connected Accounts & Authority"
          subtitle="Link accounts, manage My Tools & Apps, and control what CERA can do on your behalf."
          onBack={() => onNavigate("landing")}
        />

        {/* 1. Identity & Contact Channels (collapsible + full-color Brand Icons + Supported Integrations row) */}
        <GlowCard className="p-4 space-y-2.5">
          <button
            type="button"
            onClick={() => setShowIdentityAccounts((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div>
              <p className="text-xs font-bold">
                1. Identity &amp; Contact Channels (
                {
                  identityProviders.filter((meta) => {
                    const rec = connections.find((c) => c.provider === meta.provider);
                    return rec?.status === "connected" || rec?.status === "verified";
                  }).length
                }
                /{identityProviders.length} linked)
              </p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                Manual contact handles (Email/Google OAuth auto-verified)
              </p>
            </div>
            <ChevronRight
              className={`w-4 h-4 text-[var(--cera-text-muted)] transition-transform ${
                showIdentityAccounts ? "rotate-90" : ""
              }`}
            />
          </button>

          {showIdentityAccounts && (
            <div className="space-y-2 pt-1">
              {identityProviders.map((meta) => {
                const rec = connections.find((c) => c.provider === meta.provider);
                const isConn =
                  rec?.status === "connected" || rec?.status === "verified";
                return (
                  <div
                    key={meta.provider}
                    onClick={() => {
                      setConnInput(rec?.accountLabel || "");
                      setConnModal({
                        provider: meta.provider,
                        name: meta.name,
                        placeholder: meta.placeholder,
                        currentLabel: rec?.accountLabel || "",
                        isConnected: isConn,
                      });
                    }}
                    className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 flex items-center justify-between gap-3 cursor-pointer hover:border-[#FF6B00]/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BrandProviderIcon provider={meta.provider} size={28} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold">{meta.name}</p>
                        <p className="text-[11px] text-[var(--cera-text-muted)] truncate">
                          {rec?.accountLabel || "Not linked"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <StatusBadge
                        label={
                          rec?.status === "verified"
                            ? "Verified"
                            : isConn
                            ? "Linked"
                            : "Add"
                        }
                        tone={isConn ? "green" : "neutral"}
                      />
                      <ChevronRight className="w-3.5 h-3.5 text-[var(--cera-text-muted)]" />
                    </div>
                  </div>
                );
              })}

              <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-7 h-7 rounded-lg border border-[var(--cera-border)] bg-[var(--cera-surface)] flex items-center justify-center text-[var(--cera-text)] shrink-0">
                    <span className="grid grid-cols-2 gap-0.5 w-3.5 h-3.5">
                      <span className="border border-current rounded-[2px]" />
                      <span className="border border-current rounded-[2px]" />
                      <span className="border border-current rounded-[2px]" />
                      <span className="border border-current rounded-[2px]" />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold">Supported Integrations</p>
                    <p className="text-[11px] text-[var(--cera-text-muted)] truncate">
                      Connect more tools (Gmail, Slack, YouTube, Tally, etc.)
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--cera-text-muted)] shrink-0" />
              </div>
            </div>
          )}
        </GlowCard>

        {/* External Connectors & Integrations (Gmail, Slack, YouTube, Tally, WhatsApp, Instagram, CRM) */}
        <IntegrationsManager
          data={data}
          onRefresh={onRefresh}
          onToast={onToast}
        />

        {/* CERA Authority */}
        <GlowCard glow className="p-4 space-y-3.5">
          <div className="flex items-center gap-2.5">
            <CeraSignatureEmblem size={28} glow />
            <div>
              <p className="text-sm font-bold">CERA Authority</p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                Define what CERA may propose or perform when authorised
              </p>
            </div>
          </div>

          {[
            {
              key: "ceraAuthorityTakeActions",
              label: "Take actions (e.g. create, update, schedule)",
              val: settings?.ceraAuthorityTakeActions ?? false,
            },
            {
              key: "ceraAuthorityCalendar",
              label: "Manage your calendar and meetings",
              val: settings?.ceraAuthorityCalendar ?? false,
            },
            {
              key: "ceraAuthorityMessages",
              label: "Read and draft messages (email / WhatsApp)",
              val: settings?.ceraAuthorityMessages ?? false,
            },
            {
              key: "ceraAuthorityFiles",
              label: "Access work files and documents",
              val: settings?.ceraAuthorityFiles ?? false,
            },
          ].map((authItem) => (
            <div
              key={authItem.key}
              className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--cera-border)]/50"
            >
              <span className="text-xs">{authItem.label}</span>
              <ToggleSwitch
                checked={authItem.val}
                onChange={(next) =>
                  patchSetting(
                    { [authItem.key]: next },
                    "CERA Authority updated"
                  )
                }
              />
            </div>
          ))}

          {/* Multi-Model AI Preference */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--cera-border)]/50">
            <div>
              <p className="text-xs font-bold">
                Preferred AI Engine ({data.aiProvider === "gemini" ? "Gemini Live" : "Standby"})
              </p>
              <p className="text-[10px] text-[var(--cera-text-muted)]">
                Google Gemini is live for CERA AI; OpenAI &amp; Claude unlock once keys are added.
              </p>
            </div>
            <select
              value={settings?.preferredAiModel || "gemini"}
              onChange={(e) =>
                patchSetting(
                  { preferredAiModel: e.target.value },
                  "AI model preference saved"
                )
              }
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-1.5 text-xs text-[var(--cera-orange-text)] font-semibold outline-none"
            >
              <option value="gemini">
                Google Gemini {data.aiProvider === "gemini" ? "(Live)" : "(Key Needed)"}
              </option>
              <option value="openai">OpenAI ChatGPT (Key Pending)</option>
              <option value="claude">Anthropic Claude (Key Pending)</option>
            </select>
          </div>
        </GlowCard>

        <ModalSheet
          open={Boolean(connModal)}
          onClose={() => setConnModal(null)}
          title={connModal ? `Configure ${connModal.name}` : "Connection"}
        >
          {connModal && (
            <div className="space-y-3">
              <input
                value={connInput}
                onChange={(e) => setConnInput(e.target.value)}
                placeholder={connModal.placeholder}
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
              />
              <div className="flex gap-2">
                {connModal.isConnected && (
                  <OutlineButton
                    onClick={async () => {
                      await fetch("/api/v1/me/control", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "update_connection",
                          provider: connModal.provider,
                          status: "disconnected",
                          accountLabel: "",
                        }),
                      });
                      setConnModal(null);
                      await onRefresh();
                      onToast(`${connModal.name} disconnected & revoked`);
                    }}
                    className="flex-1 text-rose-400 border-rose-500/40"
                  >
                    Revoke
                  </OutlineButton>
                )}
                <OrangeButton
                  onClick={async () => {
                    await fetch("/api/v1/me/control", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "update_connection",
                        provider: connModal.provider,
                        status: "connected",
                        accountLabel: connInput.trim() || connModal.name,
                      }),
                    });
                    setConnModal(null);
                    await onRefresh();
                    onToast(`${connModal.name} connected`);
                  }}
                  className="flex-1"
                >
                  Save Connection
                </OrangeButton>
              </div>
            </div>
          )}
        </ModalSheet>
      </div>
    );
  }

  // Screen 24: Membership, Credits & Support
  if (screen === "membership_support") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Membership, Credits & Support"
          subtitle="Manage your plan, CERA credits, data exports, and support tickets."
          onBack={() => onNavigate("landing")}
        />

        {/* Current Plan Card */}
        <GlowCard glow className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <CeraSignatureEmblem size={36} glow />
              <div>
                <p className="text-[11px] text-[var(--cera-text-muted)]">
                  Your Plan (Phase 1 Free Participation)
                </p>
                <p className="text-base font-bold uppercase text-[var(--cera-text)]">
                  {(credits?.planTier || "free").replace(/_/g, " ")}
                </p>
              </div>
            </div>
            <StatusBadge label="Active" tone="green" />
          </div>

          {data.control.demoCreditsEnabled ? (
            <div className="flex items-center gap-2 flex-wrap">
              {(
                ["free", "individual", "professional", "cera_pro", "business"] as const
              ).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={async () => {
                    const res = await fetch("/api/v1/me/control", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "switch_plan_preview",
                        planTier: tier,
                      }),
                    });
                    if (!res.ok) {
                      onToast("Plan preview switching is disabled.");
                      return;
                    }
                    await onRefresh();
                    onToast(`Previewing ${tier.replace(/_/g, " ")} tier`);
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize border cursor-pointer ${
                    credits?.planTier === tier
                      ? "bg-[#FF6B00] border-[#FF8C24] text-white"
                      : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-text-muted)]"
                  }`}
                >
                  {tier.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-[var(--cera-text-muted)]">
              Paid memberships &amp; billing upgrades activate in Phase 2.
            </p>
          )}
        </GlowCard>

        {/* Credits Balance */}
        <GlowCard className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Coins className="w-5 h-5 text-[var(--cera-orange-text)]" />
            <div>
              <p className="text-xs text-[var(--cera-text-muted)]">
                Credits Balance {data.control.demoCreditsEnabled ? "(Demo Allowance)" : ""}
              </p>
              <p className="text-xl font-extrabold tabular-nums">
                {(credits?.balance ?? 2450).toLocaleString()}
              </p>
            </div>
          </div>
          {data.control.demoCreditsEnabled && (
            <OrangeButton
              onClick={() => setTopUpOpen(true)}
              className="px-4 py-1.5 text-xs"
            >
              Top Up
            </OrangeButton>
          )}
        </GlowCard>

        {/* Usage History */}
        <GlowCard className="p-4 space-y-2.5">
          <p className="text-xs font-bold">Usage History</p>
          <div className="space-y-2">
            {data.control.creditTransactions.slice(0, 5).map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between text-xs border-b border-[var(--cera-border)]/50 pb-1.5 last:border-b-0"
              >
                <div>
                  <p className="font-medium">{tx.description}</p>
                  <p className="text-[10px] text-[var(--cera-text-muted)]">
                    {tx.feature} • {formatShortDate(tx.createdAt)}
                  </p>
                </div>
                <span
                  className={`font-bold tabular-nums ${
                    tx.delta >= 0 ? "text-emerald-400" : "text-amber-400"
                  }`}
                >
                  {tx.delta >= 0 ? `+${tx.delta}` : tx.delta}
                </span>
              </div>
            ))}
          </div>
        </GlowCard>

        {/* Data Management */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-[var(--cera-text-muted)] uppercase tracking-wider px-1">
            Data Management
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <GlowCard
              onClick={handleExportData}
              className="p-3.5 flex items-center gap-2.5 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[var(--cera-orange-text)]" />
              <div>
                <p className="text-xs font-bold">Export Data</p>
                <p className="text-[10px] text-[var(--cera-text-muted)]">
                  Download JSON copy
                </p>
              </div>
            </GlowCard>

            <GlowCard
              onClick={() => {
                setTicketSubject("Request Account / Data Deletion");
                setTicketDetails("");
                setDeleteConfirmText("");
                setTicketModal("data_delete");
              }}
              className="p-3.5 flex items-center gap-2.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-rose-400" />
              <div>
                <p className="text-xs font-bold">Manage / Delete</p>
                <p className="text-[10px] text-[var(--cera-text-muted)]">
                  Retention & deletion
                </p>
              </div>
            </GlowCard>
          </div>
        </div>

        {/* Support & Help */}
        <GlowCard className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold">Support & Disputes</p>
            <div className="flex gap-2">
              <OutlineButton
                onClick={() => {
                  setTicketSubject("");
                  setTicketDetails("");
                  setTicketModal("dispute");
                }}
                className="px-3 py-1 text-[11px]"
              >
                Raise Dispute
              </OutlineButton>
              <OrangeButton
                onClick={() => {
                  setTicketSubject("");
                  setTicketDetails("");
                  setTicketModal("help");
                }}
                className="px-3 py-1 text-[11px]"
              >
                Request Help
              </OrangeButton>
            </div>
          </div>

          {tickets.length === 0 ? (
            <p className="text-xs text-[var(--cera-text-muted)]">
              No active tickets. Tap Request Help or Raise Dispute anytime.
            </p>
          ) : (
            <div className="space-y-2">
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-bold">{t.subject}</p>
                    <p className="text-[10px] text-[var(--cera-text-muted)]">
                      {t.ticketType.replace(/_/g, " ")} •{" "}
                      {formatShortDate(t.createdAt)}
                    </p>
                  </div>
                  <StatusBadge label={t.status} tone="amber" />
                </div>
              ))}
            </div>
          )}
        </GlowCard>

        {/* Demo Top Up Modal */}
        <ModalSheet
          open={topUpOpen}
          onClose={() => setTopUpOpen(false)}
          title="Demo Credits Preview"
          subtitle="Phase 1 uses no live payment gateway. Simulate adding preview credits below."
        >
          <div className="grid grid-cols-3 gap-2">
            {[500, 1000, 2500].map((amt) => (
              <OutlineButton
                key={amt}
                onClick={async () => {
                  await fetch("/api/v1/me/control", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "demo_topup", amount: amt }),
                  });
                  setTopUpOpen(false);
                  await onRefresh();
                  onToast(`Added +${amt} demo preview credits`);
                }}
                className="py-3 font-bold"
              >
                +{amt}
              </OutlineButton>
            ))}
          </div>
        </ModalSheet>

        {/* Support Ticket Modal */}
        <ModalSheet
          open={Boolean(ticketModal)}
          onClose={() => {
            setDeleteConfirmText("");
            setTicketModal(null);
          }}
          title={
            ticketModal === "dispute"
              ? "Raise a Dispute"
              : ticketModal === "data_delete"
              ? "Delete Account & Data"
              : "Request Help & Support"
          }
        >
          <div className="space-y-4">
            {ticketModal === "data_delete" && (
              <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-rose-400">
                  Delete Personal Account Permanently
                </p>
                <p className="text-[11px] text-[var(--cera-text-muted)] leading-relaxed">
                  Deletes your Personal profile, CERA personal memories, personal
                  files, and active sessions, and revokes non-owner memberships
                  while keeping shared Business workspaces intact. Type{" "}
                  <span className="font-bold text-rose-400">DELETE</span> to
                  confirm.
                </p>
                <input
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder='Type "DELETE" to confirm'
                  className="w-full rounded-xl border border-rose-500/35 bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
                />
                <button
                  type="button"
                  disabled={
                    deleteConfirmText.trim() !== "DELETE" || deletingAccount
                  }
                  onClick={async () => {
                    setDeletingAccount(true);
                    try {
                      const res = await fetch("/api/v1/me/control", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "delete_my_account",
                          confirmText: "DELETE",
                        }),
                      });
                      const json = await res.json().catch(() => ({}));
                      if (!res.ok) {
                        onToast(json.error || "Could not delete personal account");
                        return;
                      }
                      await authClient.signOut().catch(() => {});
                      setTicketModal(null);
                      router.push("/login");
                      router.refresh();
                    } finally {
                      setDeletingAccount(false);
                    }
                  }}
                  className="w-full rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-40 cursor-pointer"
                >
                  {deletingAccount
                    ? "Deleting Personal Data..."
                    : "Delete Personal Account Permanently"}
                </button>
                <p className="text-[10px] text-center text-[var(--cera-text-muted)] pt-1">
                  — or log a retention / manual deletion ticket below —
                </p>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await fetch("/api/v1/me/control", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "create_ticket",
                    ticketType: ticketModal || "help",
                    subject: ticketSubject,
                    details: ticketDetails,
                  }),
                });
                setTicketModal(null);
                await onRefresh();
                onToast("Support request logged");
              }}
              className="space-y-3"
            >
              <input
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Subject"
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
              />
              <textarea
                required
                rows={3}
                value={ticketDetails}
                onChange={(e) => setTicketDetails(e.target.value)}
                placeholder="Describe your request or issue..."
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
              <OrangeButton type="submit" className="w-full">
                Submit Request
              </OrangeButton>
            </form>
          </div>
        </ModalSheet>
      </div>
    );
  }

  // Screen 21: Control Centre Landing
  return (
    <div className="space-y-4">
      <SubScreenHeader
        title="Control Centre"
        subtitle="Manage your account, privacy, business access, connected tools, and CERA experience in one place."
      />

      <div className="space-y-2.5">
        {[
          {
            title: "Account & Security",
            sub: `Sessions (${sessions.length}) • 2FA ${
              data.user.twoFactorEnabled ? "Enabled" : "Off"
            } • Password & Auth`,
            icon: ShieldCheck,
            glow: true,
            action: () => onNavigate("privacy_security"),
          },
          {
            title: "Privacy & Data",
            sub: `Visibility (${(
              settings?.profileVisibility || "circle_members"
            ).replace(/_/g, " ")}) • Consents & Theme`,
            icon: Lock,
            action: () => onNavigate("privacy_security"),
          },
          {
            title: "Business Access",
            sub: `${data.businesses.length} organisations • roles & scoped permissions`,
            icon: Building2,
            action: onGoToBusiness,
          },
          {
            title: "CERA Controls",
            sub: `Authority toggles • AI model (${
              settings?.preferredAiModel || "gemini"
            })`,
            icon: Sliders,
            action: () => onNavigate("connected_authority"),
          },
          {
            title: "Integrations & Connected Accounts",
            sub: `${
              data.integrations.connections.filter(
                (c) => c.status === "connected"
              ).length
            } active connectors (Gmail, Slack, YouTube, Tally) • ${
              connections.filter((c) => c.status !== "disconnected").length
            } identity links`,
            icon: Link2,
            action: () => onNavigate("connected_authority"),
          },
          {
            title: "Membership & Credits",
            sub: `${(credits?.planTier || "free").toUpperCase()} • ${
              credits?.balance ?? 2450
            } credits • Export Data`,
            icon: Crown,
            action: () => onNavigate("membership_support"),
          },
          {
            title: "Help & Support",
            sub: `${tickets.length} tickets • Disputes & guidance`,
            icon: HelpCircle,
            action: () => onNavigate("membership_support"),
          },
        ].map((row) => {
          const Icon = row.icon;
          return (
            <GlowCard
              key={row.title}
              glow={row.glow}
              onClick={row.action}
              className="p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/35 flex items-center justify-center text-[var(--cera-orange-text)]">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-bold">{row.title}</p>
                  <p className="text-xs text-[var(--cera-text-muted)]">
                    {row.sub}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)]" />
            </GlowCard>
          );
        })}

        {data.user.isAdmin && (
          <Link href="/admin" className="block">
            <GlowCard
              glow
              className="p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/45 flex items-center justify-center text-[var(--cera-orange-text)]">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold">
                      Admin Verification Console
                    </p>
                    <StatusBadge label="Admin" tone="orange" />
                  </div>
                  <p className="text-xs text-[var(--cera-text-muted)]">
                    Review credentials, business compliance & support tickets
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--cera-orange-text)]" />
            </GlowCard>
          </Link>
        )}
      </div>

      <GlowCard className="p-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-bold">{data.user.email}</p>
          <p className="text-[11px] text-[var(--cera-text-muted)]">
            Signed in session
          </p>
        </div>
        <OutlineButton
          onClick={handleSignOut}
          className="text-rose-400 border-rose-500/35 px-4 py-1.5"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </OutlineButton>
      </GlowCard>
    </div>
  );
}
