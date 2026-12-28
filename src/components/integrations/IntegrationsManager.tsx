"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Hash,
  Plug,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unplug,
  User,
} from "lucide-react";
import {
  CeraAiGeneratedBadge,
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
} from "@/components/ui/Primitives";
import {
  buildFindYoursBundle,
  generateWebhookVerifyToken,
} from "@/lib/integrations/find-yours";
import type { IntegrationSetupGuideResult } from "@/lib/ai/gemini";
import { BrandProviderIcon } from "@/components/brand/BrandVisuals";
import type {
  IntegrationConnectionRecord,
  IntegrationConnectorCatalogItem,
  MePayload,
} from "@/types/cera";
import { formatShortDate } from "@/lib/utils";

export function IntegrationsManager({
  data,
  onRefresh,
  onToast,
}: {
  data: MePayload;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const { catalog, connections, executionLogs } = data.integrations;
  const activeBiz = data.businesses.find(
    (b) => b.id === data.activeContext.businessId
  );
  const scopeLabel =
    data.activeContext.type === "business" && activeBiz
      ? `${activeBiz.name} (Business)`
      : "Personal Workspace";

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<"all" | "ready" | "social" | "ops">("all");
  const [expandedSetup, setExpandedSetup] = useState<Record<string, boolean>>({});
  const [tallyModal, setTallyModal] = useState(false);
  const [tallyCompany, setTallyCompany] = useState(
    activeBiz?.name || data.personal.profile?.fullName || "CERA Circle Company"
  );
  const [slackProjectName, setSlackProjectName] = useState("Client Launch");
  const [slackChannelId, setSlackChannelId] = useState("");
  const [finderItem, setFinderItem] = useState<IntegrationConnectorCatalogItem | null>(null);
  const [finderVerifyToken, setFinderVerifyToken] = useState("");
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [aiGuideLoading, setAiGuideLoading] = useState(false);
  const [aiGuideResult, setAiGuideResult] = useState<IntegrationSetupGuideResult | null>(null);
  const [aiGuideError, setAiGuideError] = useState<string | null>(null);

  function openFindYours(item: IntegrationConnectorCatalogItem) {
    setFinderItem(item);
    setFinderVerifyToken(generateWebhookVerifyToken());
    setCopiedField(null);
    setAiGuideResult(null);
    setAiGuideError(null);
  }

  async function copyFinderValue(label: string, val: string) {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(label);
      window.setTimeout(() => setCopiedField((cur) => (cur === label ? null : cur)), 1800);
    } catch {
      onToast("Could not copy automatically — please select and copy the text.");
    }
  }

  async function handleAskCeraGuide() {
    if (!finderItem) return;
    setAiGuideLoading(true);
    setAiGuideError(null);
    try {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "https://cera-circle.vercel.app";
      const res = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "integration_setup_guide",
          providerKey: finderItem.providerKey,
          providerName: finderItem.name,
          origin,
          setupSteps: finderItem.setupSteps,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.result) {
        setAiGuideError(json.error || "Could not fetch CERA AI guide right now.");
        return;
      }
      setAiGuideResult(json.result as IntegrationSetupGuideResult);
      await onRefresh();
    } finally {
      setAiGuideLoading(false);
    }
  }

  function getConn(providerKey: string): IntegrationConnectionRecord | undefined {
    return connections.find((c) => c.providerKey === providerKey);
  }

  async function handleConnectOAuth(item: IntegrationConnectorCatalogItem) {
    setBusyKey(item.providerKey);
    try {
      const res = await fetch("/api/v1/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start_oauth",
          providerKey: item.providerKey,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.authUrl) {
        onToast(json.error || `Could not start ${item.name} OAuth`);
        setExpandedSetup((prev) => ({ ...prev, [item.providerKey]: true }));
        return;
      }
      window.location.href = json.authUrl;
    } finally {
      setBusyKey(null);
    }
  }

  async function handleConnectTally(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey("tally");
    try {
      const res = await fetch("/api/v1/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "connect_tally",
          companyName: tallyCompany,
        }),
      });
      if (res.ok) {
        setTallyModal(false);
        await onRefresh();
        onToast("Account Tally (Layer 1 XML/CSV) enabled for this workspace");
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function handleTest(providerKey: string) {
    setBusyKey(`test:${providerKey}`);
    try {
      const res = await fetch("/api/v1/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_connection", providerKey }),
      });
      const json = await res.json().catch(() => ({}));
      await onRefresh();
      onToast(json.message || (json.ok ? "Connection verified" : "Test failed"));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDisconnect(providerKey: string, name: string) {
    setBusyKey(`disc:${providerKey}`);
    try {
      const res = await fetch("/api/v1/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disconnect", providerKey }),
      });
      if (res.ok) {
        await onRefresh();
        onToast(`${name} disconnected from ${scopeLabel}`);
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSaveSlackMapping(e: React.FormEvent) {
    e.preventDefault();
    if (!slackProjectName.trim() || !slackChannelId.trim()) return;
    setBusyKey("slack_map");
    try {
      const res = await fetch("/api/v1/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_slack_mapping",
          projectName: slackProjectName.trim(),
          channelId: slackChannelId.trim(),
        }),
      });
      if (res.ok) {
        await onRefresh();
        onToast(`Mapped "${slackProjectName.trim()}" to Slack channel`);
      }
    } finally {
      setBusyKey(null);
    }
  }

  const slackConn = getConn("slack");
  const slackChannels = Array.isArray(
    (slackConn?.metadata as { channels?: unknown[] } | undefined)?.channels
  )
    ? ((slackConn?.metadata as {
        channels: Array<{ id: string; name: string; isPrivate?: boolean }>;
      }).channels)
    : [];
  const slackProjectMap =
    ((slackConn?.metadata as { projectChannels?: Record<string, string> } | undefined)
      ?.projectChannels) || {};

  const existingProjects = Array.from(
    new Set([
      "Client Launch",
      ...data.workspace.tasks.map((t) => t.projectName).filter(Boolean),
    ])
  );

  return (
    <div className="space-y-4">
      {/* Scope Isolation Banner */}
      <GlowCard glow className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/45 flex items-center justify-center text-[var(--cera-orange-text)] shrink-0">
              {data.activeContext.type === "business" ? (
                <Building2 className="w-4 h-4" />
              ) : (
                <User className="w-4 h-4" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold">
                External Connectors • {scopeLabel}
              </p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                OAuth tokens are encrypted with AES-256-GCM and strictly isolated between Personal and Business organisations.
              </p>
            </div>
          </div>
          <StatusBadge
            label={`${
              connections.filter((c) => c.status === "connected").length
            } Active`}
            tone="orange"
          />
        </div>
        <div className="flex items-center gap-2 text-[11px] text-emerald-400 pt-1">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>
            CERA remains the single source of truth — actions inside Work always require confirmation and allow manual fallback.
          </span>
        </div>
      </GlowCard>

      {/* Connector Filter Bar + External Connectors */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: "all" as const, label: `All (${catalog.length})` },
          { id: "ready" as const, label: "Live / Layer 1" },
          { id: "social" as const, label: "Social & Media" },
          { id: "ops" as const, label: "Messaging & CRM" },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setCategoryFilter(f.id)}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold border cursor-pointer transition-colors ${
              categoryFilter === f.id
                ? "bg-[#FF6B00] border-[#FF8C24] text-white"
                : "border-[var(--cera-border)] bg-[var(--cera-surface)] text-[var(--cera-text-muted)] hover:border-[#FF6B00]/55"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {catalog
          .filter((item) => {
            if (categoryFilter === "all") return true;
            if (categoryFilter === "ready") return item.isReadyNow;
            if (categoryFilter === "social") {
              return ["youtube", "instagram", "linkedin", "x", "facebook"].includes(
                item.providerKey
              );
            }
            return ["gmail", "slack", "tally", "whatsapp", "crm"].includes(item.providerKey);
          })
          .map((item) => {
          const conn = getConn(item.providerKey);
          const isConnected = conn?.status === "connected";
          const isError =
            conn?.status === "error" ||
            conn?.status === "expired" ||
            conn?.status === "revoked";
          const setupOpen = Boolean(expandedSetup[item.providerKey]);

          return (
            <GlowCard key={item.providerKey} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <BrandProviderIcon provider={item.providerKey} size={32} />
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold">{item.name}</p>
                    <StatusBadge
                      label={
                        isConnected
                          ? `Connected${conn?.accountLabel ? ` · ${conn.accountLabel}` : ""}`
                          : isError
                          ? `${conn?.status.toUpperCase()}`
                          : item.isReadyNow
                          ? item.envConfigured
                            ? "Ready to Connect"
                            : "Needs App Keys"
                          : "Phase 2"
                      }
                      tone={
                        isConnected
                          ? "green"
                          : isError
                          ? "red"
                          : item.isReadyNow && item.envConfigured
                          ? "orange"
                          : item.isReadyNow
                          ? "amber"
                          : "neutral"
                      }
                    />
                  </div>
                    <p className="text-xs font-medium text-[var(--cera-text)]">
                      {item.tagline}
                    </p>
                    <p className="text-[11px] text-[var(--cera-text-muted)]">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {item.authMode === "oauth" && item.isReadyNow && (
                    <OrangeButton
                      loading={busyKey === item.providerKey}
                      onClick={() => handleConnectOAuth(item)}
                      className="px-3.5 py-1.5 text-xs"
                    >
                      <Plug className="w-3.5 h-3.5" />
                      {isConnected ? "Reconnect" : "Connect"}
                    </OrangeButton>
                  )}

                  {item.authMode === "local_export" && (
                    <OrangeButton
                      loading={busyKey === "tally"}
                      onClick={() => setTallyModal(true)}
                      className="px-3.5 py-1.5 text-xs"
                    >
                      <Plug className="w-3.5 h-3.5" />
                      {isConnected ? "Configure" : "Enable Layer 1"}
                    </OrangeButton>
                  )}

                  {item.authMode === "phase2_stub" && (
                    <OutlineButton
                      onClick={() =>
                        setExpandedSetup((prev) => ({
                          ...prev,
                          [item.providerKey]: !prev[item.providerKey],
                        }))
                      }
                      className="px-3 py-1.5 text-xs"
                    >
                      Manual Fallback Active
                    </OutlineButton>
                  )}

                  {isConnected && (
                    <>
                      <OutlineButton
                        disabled={busyKey === `test:${item.providerKey}`}
                        onClick={() => handleTest(item.providerKey)}
                        className="px-3 py-1.5 text-xs"
                      >
                        <RefreshCw className="w-3 h-3" /> Test
                      </OutlineButton>
                      <OutlineButton
                        disabled={busyKey === `disc:${item.providerKey}`}
                        onClick={() =>
                          handleDisconnect(item.providerKey, item.name)
                        }
                        className="px-3 py-1.5 text-xs text-rose-400 border-rose-500/35"
                      >
                        <Unplug className="w-3 h-3" /> Disconnect
                      </OutlineButton>
                    </>
                  )}
                </div>
              </div>

              {/* Setup guide toggle */}
              <div className="pt-1 border-t border-[var(--cera-border)]/50 flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--cera-text-muted)]">
                  {item.setupHint}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedSetup((prev) => ({
                      ...prev,
                      [item.providerKey]: !prev[item.providerKey],
                    }))
                  }
                  className="text-[11px] font-semibold text-[var(--cera-orange-text)] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  Setup guide
                  {setupOpen ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
              </div>

              {setupOpen && (
                <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-2.5">
                  <ol className="space-y-1.5 text-[11px] text-[var(--cera-text-muted)] list-decimal list-inside">
                    {item.setupSteps.map((step, i) => (
                      <li key={i} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                  <div className="pt-2 border-t border-[var(--cera-border)]/50 flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] text-[var(--cera-text-muted)]">
                      Want account details, direct links, or a CERA walkthrough?
                    </span>
                    <button
                      type="button"
                      onClick={() => openFindYours(item)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#FF6B00]/55 bg-[#FF6B00]/14 px-3 py-1 text-[11px] font-bold text-[var(--cera-orange-text)] hover:bg-[#FF6B00]/22 transition-colors cursor-pointer"
                    >
                      <Compass className="w-3.5 h-3.5" /> Find Yours
                    </button>
                  </div>
                </div>
              )}

              {/* Slack Project-to-Channel Mapper when Slack connected */}
              {item.providerKey === "slack" && isConnected && (
                <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                      Project-to-Slack Channel Mapping
                    </p>
                    <span className="text-[10px] text-[var(--cera-text-muted)]">
                      {slackChannels.length} channels loaded
                    </span>
                  </div>

                  <form
                    onSubmit={handleSaveSlackMapping}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                  >
                    <select
                      value={slackProjectName}
                      onChange={(e) => setSlackProjectName(e.target.value)}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                    >
                      {existingProjects.map((proj) => (
                        <option key={proj} value={proj}>
                          {proj}
                        </option>
                      ))}
                    </select>

                    {slackChannels.length > 0 ? (
                      <select
                        value={slackChannelId}
                        onChange={(e) => setSlackChannelId(e.target.value)}
                        className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                      >
                        <option value="">Select Slack channel...</option>
                        {slackChannels.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.isPrivate ? "🔒 " : "#"}
                            {ch.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        value={slackChannelId}
                        onChange={(e) => setSlackChannelId(e.target.value)}
                        placeholder="Channel ID (e.g. C012345)"
                        className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                      />
                    )}

                    <OrangeButton
                      type="submit"
                      loading={busyKey === "slack_map"}
                      className="py-2 text-xs"
                    >
                      Map Project
                    </OrangeButton>
                  </form>

                  {Object.keys(slackProjectMap).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {Object.entries(slackProjectMap).map(([proj, chId]) => {
                        const chName =
                          slackChannels.find((c) => c.id === chId)?.name || chId;
                        return (
                          <StatusBadge
                            key={proj}
                            label={`${proj} -> #${chName}`}
                            tone="green"
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </GlowCard>
          );
        })}
      </div>

      {/* Recent Execution Audit Receipts */}
      <GlowCard className="p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold">Recent Execution Receipts (Scoped)</p>
          <StatusBadge
            label={`${executionLogs.length} Logs`}
            tone="neutral"
          />
        </div>
        {executionLogs.length === 0 ? (
          <p className="text-[11px] text-[var(--cera-text-muted)]">
            No connector executions logged in {scopeLabel} yet. Set any Work task to &quot;Use a Tool&quot; or &quot;Source Externally&quot; to run actions with explicit confirmation.
          </p>
        ) : (
          <div className="space-y-2">
            {executionLogs.slice(0, 8).map((log) => {
              const receipt = log.receipt as {
                threadId?: string;
                url?: string;
                channelName?: string;
                voucherRef?: string;
                downloadPath?: string;
                proofUrl?: string;
                note?: string;
              };
              return (
                <div
                  key={log.id}
                  className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 flex items-center justify-between gap-2 flex-wrap"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold uppercase">
                        {log.providerKey}
                      </span>
                      <StatusBadge
                        label={log.status}
                        tone={
                          log.status === "success"
                            ? "green"
                            : log.status === "failed"
                            ? "red"
                            : "amber"
                        }
                      />
                      <span className="text-[10px] text-[var(--cera-text-subtle)]">
                        {formatShortDate(log.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--cera-text-muted)] truncate">
                      {log.errorMessage
                        ? log.errorMessage
                        : receipt.threadId
                        ? `Thread #${receipt.threadId}`
                        : receipt.channelName
                        ? `#${receipt.channelName}`
                        : receipt.voucherRef
                        ? `Voucher ${receipt.voucherRef}`
                        : receipt.url
                        ? receipt.url
                        : receipt.note || log.actionId}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {receipt.url && (
                      <a
                        href={receipt.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-semibold text-[var(--cera-orange-text)] inline-flex items-center gap-1"
                      >
                        Open <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {receipt.downloadPath && (
                      <a
                        href={receipt.downloadPath}
                        className="text-[11px] font-semibold text-emerald-400 inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> XML
                      </a>
                    )}
                    {log.status === "success" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GlowCard>

      {/* Find Yours Integration Finder Modal */}
      {(() => {
        const finderBundle = finderItem
          ? buildFindYoursBundle({
              providerKey: finderItem.providerKey,
              providerName: finderItem.name,
              origin:
                typeof window !== "undefined"
                  ? window.location.origin
                  : "https://cera-circle.vercel.app",
              userEmail: data.user.email,
              userName: data.user.name,
              businessName: activeBiz?.name || "",
              envConfigured: finderItem.envConfigured,
              verifyToken: finderVerifyToken,
            })
          : null;

        return (
          <ModalSheet
            open={Boolean(finderItem && finderBundle)}
            onClose={() => setFinderItem(null)}
            title={finderItem ? `Find Yours • ${finderItem.name}` : "Find Yours"}
            subtitle="Auto-detected account details, direct links, and a tailored CERA AI setup guide."
          >
            {finderBundle && (
              <div className="space-y-4 text-xs">
                <div
                  className={`rounded-xl border p-3 text-[11px] ${
                    finderBundle.envConfigured
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border-amber-500/40 bg-amber-500/10 text-amber-200"
                  }`}
                >
                  {finderBundle.envStatusText}
                </div>

                {/* 1. Auto-detected / suggested user details */}
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cera-orange-text)]">
                    1. Your Account &amp; Workspace Details
                  </p>
                  {finderBundle.autoFields.map((field) => (
                    <div
                      key={field.label}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold">{field.label}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {finderBundle.providerKey === "tally" &&
                            field.label.includes("Company Name") && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTallyCompany(field.value);
                                  setFinderItem(null);
                                  setTallyModal(true);
                                }}
                                className="rounded-lg border border-[#FF6B00]/50 bg-[#FF6B00]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--cera-orange-text)] cursor-pointer"
                              >
                                Use in Tally →
                              </button>
                            )}
                          {field.copyable && (
                            <button
                              type="button"
                              onClick={() => copyFinderValue(field.label, field.value)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--cera-border)] bg-[var(--cera-surface)] px-2 py-0.5 text-[10px] font-semibold hover:border-[#FF6B00]/60 cursor-pointer"
                            >
                              {copiedField === field.label ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" /> Copy
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="font-mono text-[11px] text-[var(--cera-text)] break-all bg-[var(--cera-surface)] rounded-lg px-2 py-1 border border-[var(--cera-border)]/60">
                        {field.value}
                      </p>
                      <p className="text-[10px] text-[var(--cera-text-muted)]">
                        Where it goes: {field.whereToFind}
                      </p>
                    </div>
                  ))}
                </div>

                {/* 2. Direct account/portal links */}
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cera-orange-text)]">
                    2. Quick Links to Your Account Settings
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {finderBundle.portalLinks.map((lnk) => (
                      <a
                        key={lnk.url}
                        href={lnk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#FF6B00]/45 bg-[#FF6B00]/12 px-3 py-1.5 text-[11px] font-semibold text-[var(--cera-orange-text)] hover:bg-[#FF6B00]/20"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {lnk.label}
                      </a>
                    ))}
                  </div>
                  <p className="text-[10px] text-[var(--cera-text-muted)] leading-relaxed">
                    {finderBundle.securityNote}
                  </p>
                </div>

                {/* 3. Optional CERA AI tailored walkthrough */}
                <div className="space-y-2 pt-2 border-t border-[var(--cera-border)]">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cera-orange-text)]">
                      3. Tailored CERA AI Walkthrough
                    </p>
                    <OrangeButton
                      loading={aiGuideLoading}
                      onClick={handleAskCeraGuide}
                      className="px-3.5 py-1.5 text-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Ask CERA Guide (3 credits)
                    </OrangeButton>
                  </div>

                  {aiGuideError && (
                    <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-[11px] text-rose-300">
                      {aiGuideError}
                    </p>
                  )}

                  {aiGuideResult && (
                    <div className="rounded-xl border border-[#FF6B00]/40 bg-[var(--cera-nested-bg)] p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-bold text-[var(--cera-text)]">
                          Recommended Path: {aiGuideResult.recommendedPath}
                        </span>
                        <CeraAiGeneratedBadge label="Generated by CERA AI" />
                      </div>
                      <p className="text-[11px] text-[var(--cera-text-muted)]">
                        {aiGuideResult.summary}
                      </p>
                      <div className="space-y-1.5">
                        {aiGuideResult.steps.map((s, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg border border-[var(--cera-border)] bg-[var(--cera-surface)] p-2 space-y-0.5"
                          >
                            <p className="text-[11px] font-bold">
                              {idx + 1}. {s.field}
                            </p>
                            <p className="text-[10px] text-[var(--cera-orange-text)]">
                              Where to click: {s.whereToClick}
                            </p>
                            <p className="text-[10px] text-[var(--cera-text-muted)]">{s.tip}</p>
                          </div>
                        ))}
                      </div>
                      {aiGuideResult.quickTip && (
                        <p className="text-[10px] text-emerald-300">
                          Tip: {aiGuideResult.quickTip}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </ModalSheet>
        );
      })()}

      {/* Tally Layer 1 Modal */}
      <ModalSheet
        open={tallyModal}
        onClose={() => setTallyModal(false)}
        title="Enable Account Tally (Layer 1)"
        subtitle="Generates valid TallyPrime XML & CSV vouchers for 1-click import."
      >
        <form onSubmit={handleConnectTally} className="space-y-3">
          <input
            required
            value={tallyCompany}
            onChange={(e) => setTallyCompany(e.target.value)}
            placeholder="Exact Company Name in TallyPrime"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
          />
          <p className="text-[11px] text-[var(--cera-text-muted)]">
            No Tally server or OAuth needed for Layer 1. All vouchers are saved as downloadable XML/CSV files in your private R2 vault.
          </p>
          <OrangeButton
            type="submit"
            loading={busyKey === "tally"}
            className="w-full"
          >
            Save & Enable Tally Export
          </OrangeButton>
        </form>
      </ModalSheet>
    </div>
  );
}
