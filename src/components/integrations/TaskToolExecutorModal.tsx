"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Link2,
  Play,
  RefreshCw,
  ShieldCheck,
  Upload,
} from "lucide-react";
import {
  FileUploadButton,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
} from "@/components/ui/Primitives";
import type {
  IntegrationExecutionLogRecord,
  MePayload,
  WorkTaskRecord,
} from "@/types/cera";
import { formatShortDate } from "@/lib/utils";

function makeIdempotencyKey(taskId: string, providerKey: string, actionId: string) {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `exec_${taskId}_${providerKey}_${actionId}_${Date.now()}_${rand}`;
}

export function TaskToolExecutorModal({
  open,
  task,
  data,
  onClose,
  onRefresh,
  onToast,
}: {
  open: boolean;
  task: WorkTaskRecord | null;
  data: MePayload;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const { catalog, connections, executionLogs } = data.integrations;

  const [selectedProvider, setSelectedProvider] = useState<string>("gmail");
  const [selectedActionId, setSelectedActionId] = useState<string>("");
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [step, setStep] = useState<"configure" | "confirm" | "result">("configure");
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [execError, setExecError] = useState<string | null>(null);
  const [latestLog, setLatestLog] = useState<IntegrationExecutionLogRecord | null>(null);
  const [receiptsExpanded, setReceiptsExpanded] = useState(false);

  // Manual Fallback State
  const [manualUrl, setManualUrl] = useState("");
  const [manualNote, setManualNote] = useState("");
  const [manualFile, setManualFile] = useState<{
    storageKey: string;
    fileName: string;
  } | null>(null);
  const [savingFallback, setSavingFallback] = useState(false);

  const selectedCatalog =
    catalog.find((c) => c.providerKey === selectedProvider) || catalog[0];

  const actions = selectedCatalog?.actions || [];
  const activeAction =
    actions.find((a) => a.actionId === selectedActionId) || actions[0];

  const activeConnection = connections.find(
    (c) => c.providerKey === selectedCatalog?.providerKey
  );
  const isConnected = activeConnection?.status === "connected";
  const canExecuteWithoutOAuth = selectedCatalog?.authMode === "local_export";

  const taskLogs = useMemo(
    () =>
      task ? executionLogs.filter((l) => l.taskId === task.id) : [],
    [executionLogs, task]
  );

  // Collect all Storage FileVersions for the file_version picker
  const allFileVersions = useMemo(() => {
    const out: Array<{
      versionId: string;
      fileName: string;
      mimeType: string;
      versionLabel: string;
      isApproved: boolean;
    }> = [];
    for (const f of data.storage) {
      for (const v of f.versions) {
        out.push({
          versionId: v.id,
          fileName: f.name,
          mimeType: f.mimeType,
          versionLabel: v.versionLabel,
          isApproved: v.isApproved,
        });
      }
    }
    return out;
  }, [data.storage]);

  // Slack channels & project auto-mapping if Slack is connected
  const slackConn = connections.find((c) => c.providerKey === "slack");
  const slackMeta = (slackConn?.metadata || {}) as {
    channels?: Array<{ id: string; name: string; isPrivate?: boolean }>;
    projectChannels?: Record<string, string>;
  };
  const mappedSlackChannel =
    task?.projectName && slackMeta.projectChannels?.[task.projectName]
      ? slackMeta.projectChannels[task.projectName]
      : "";

  if (!task) return null;

  function resetForProvider(nextProvider: string) {
    setSelectedProvider(nextProvider);
    const cat = catalog.find((c) => c.providerKey === nextProvider);
    const firstAct = cat?.actions[0];
    setSelectedActionId(firstAct?.actionId || "");
    const defaults: Record<string, string> = {};
    for (const field of firstAct?.fields || []) {
      if (field.defaultValue) defaults[field.name] = field.defaultValue;
    }
    if (nextProvider === "slack" && mappedSlackChannel) {
      defaults.channelId = mappedSlackChannel;
    }
    if (nextProvider === "gmail" && task) {
      defaults.subject = `${task.title} — ${task.projectName}`;
    }
    if (nextProvider === "youtube" && task) {
      defaults.title = task.title;
    }
    if (nextProvider === "tally" && task) {
      defaults.narration = `${task.title} — ${task.projectName}`;
    }
    setFormValues(defaults);
    setStep("configure");
    setExecError(null);
    setLatestLog(null);
  }

  function handleFieldChange(name: string, value: string) {
    setFormValues((prev) => ({ ...prev, [name]: value }));
  }

  function handleOpenConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!activeAction || !selectedCatalog || !task) return;
    const merged: Record<string, string> = { ...formValues };
    for (const field of activeAction.fields) {
      if (!merged[field.name] && field.defaultValue) {
        merged[field.name] = field.defaultValue;
      }
    }
    setFormValues(merged);
    setExecError(null);
    setIdempotencyKey(
      makeIdempotencyKey(task.id, selectedCatalog.providerKey, activeAction.actionId)
    );
    setStep("confirm");
  }

  async function handleConfirmedExecute() {
    if (!selectedCatalog || !activeAction || !task) return;
    setSubmitting(true);
    setExecError(null);
    try {
      const payloadToSend: Record<string, unknown> = { ...formValues };
      if (
        selectedCatalog.providerKey === "slack" &&
        !payloadToSend.channelId &&
        mappedSlackChannel
      ) {
        payloadToSend.channelId = mappedSlackChannel;
      }

      const res = await fetch("/api/v1/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "execute",
          providerKey: selectedCatalog.providerKey,
          actionId: activeAction.actionId,
          idempotencyKey,
          taskId: task.id,
          projectName: task.projectName,
          payload: payloadToSend,
        }),
      });
      const json = await res.json().catch(() => ({}));
      await onRefresh();

      if (json.log) {
        setLatestLog(json.log);
      }

      if (!res.ok || !json.ok) {
        setExecError(
          json.error ||
            "External execution failed — you can attach a manual file or link below without losing task progress."
        );
        setStep("result");
        return;
      }

      onToast(
        json.deduplicated
          ? "Action already executed cleanly (duplicate prevented)"
          : json.summary || "Action executed with receipt logged"
      );
      setStep("result");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveManualFallback(e: React.FormEvent) {
    e.preventDefault();
    if (!task) return;
    setSavingFallback(true);
    try {
      const res = await fetch("/api/v1/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "manual_fallback",
          providerKey: selectedCatalog?.providerKey || "gmail",
          taskId: task.id,
          projectName: task.projectName,
          proofUrl: manualUrl,
          proofStorageKey: manualFile?.storageKey,
          proofFileName: manualFile?.fileName,
          note: manualNote,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setManualUrl("");
        setManualNote("");
        setManualFile(null);
        if (json.log) setLatestLog(json.log);
        await onRefresh();
        onToast("Manual fallback proof attached to task");
        setStep("result");
        setExecError(null);
      } else {
        onToast(json.error || "Could not save manual proof");
      }
    } finally {
      setSavingFallback(false);
    }
  }

  async function handleRefreshYouTubeStats(logId: string) {
    const res = await fetch("/api/v1/integrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "refresh_youtube_stats", logId }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      await onRefresh();
      onToast(
        `Synced YouTube stats (${json.receipt?.viewCount ?? 0} views)`
      );
    } else {
      onToast(json.error || "Could not refresh stats");
    }
  }

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={`Execute Tool • ${task.title}`}
      subtitle={`Project: ${task.projectName} • Context: ${
        data.activeContext.type === "business" ? "Business" : "Personal"
      }`}
    >
      <div className="space-y-4">
        {/* Existing Task Receipts (Collapsible so form stays at top) */}
        {taskLogs.length > 0 && (
          <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-2 space-y-2">
            <button
              type="button"
              onClick={() => setReceiptsExpanded((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] font-bold text-[var(--cera-orange-text)] shrink-0">
                  Saved Task Receipts ({taskLogs.length})
                </span>
                {!receiptsExpanded && (
                  <span className="text-[10px] text-[var(--cera-text-muted)] truncate">
                    Latest: {taskLogs[0].providerKey.toUpperCase()} ·{" "}
                    {taskLogs[0].status}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-semibold text-[var(--cera-orange-text)] inline-flex items-center gap-0.5 shrink-0">
                {receiptsExpanded ? (
                  <>
                    Hide <ChevronUp className="w-3 h-3" />
                  </>
                ) : (
                  <>
                    View <ChevronDown className="w-3 h-3" />
                  </>
                )}
              </span>
            </button>

            {receiptsExpanded && (
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1 pt-1 border-t border-[var(--cera-border)]/40">
                {taskLogs.map((log) => {
                  const r = log.receipt as {
                    threadId?: string;
                    channelName?: string;
                    url?: string;
                    viewCount?: number;
                    voucherRef?: string;
                    downloadPath?: string;
                    proofUrl?: string;
                    proofFileName?: string;
                    note?: string;
                  };
                  return (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-2 text-[11px] border-t border-[var(--cera-border)]/40 pt-1.5 first:border-t-0 first:pt-0"
                    >
                      <div className="min-w-0">
                        <span className="font-bold uppercase mr-1.5">
                          {log.providerKey}
                        </span>
                        <StatusBadge
                          label={log.status}
                          tone={log.status === "success" ? "green" : "red"}
                        />
                        <p className="text-[10px] text-[var(--cera-text-muted)] truncate mt-0.5">
                          {log.errorMessage ||
                            (r.threadId && `Gmail Thread #${r.threadId}`) ||
                            (r.channelName && `Slack #${r.channelName}`) ||
                            (r.voucherRef && `Tally ${r.voucherRef}`) ||
                            (r.url && `${r.url} (${r.viewCount ?? 0} views)`) ||
                            r.proofFileName ||
                            r.proofUrl ||
                            r.note ||
                            formatShortDate(log.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {r.url && (
                          <>
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] font-semibold text-[var(--cera-orange-text)] inline-flex items-center gap-1"
                            >
                              Watch <ExternalLink className="w-3 h-3" />
                            </a>
                            {log.providerKey === "youtube" && (
                              <button
                                type="button"
                                onClick={() => handleRefreshYouTubeStats(log.id)}
                                className="text-[10px] font-semibold text-emerald-400 inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" /> Stats
                              </button>
                            )}
                          </>
                        )}
                        {r.downloadPath && (
                          <div className="flex items-center gap-1.5">
                            <a
                              href={r.downloadPath}
                              className="text-[10px] font-semibold text-emerald-400 inline-flex items-center gap-0.5"
                            >
                              <Download className="w-3 h-3" /> XML
                            </a>
                            <a
                              href={`${r.downloadPath}?format=csv`}
                              className="text-[10px] font-semibold text-[var(--cera-orange-text)]"
                            >
                              CSV
                            </a>
                          </div>
                        )}
                        {r.proofUrl && (
                          <a
                            href={r.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] font-semibold text-emerald-400 inline-flex items-center gap-0.5"
                          >
                            Proof <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Connector Picker */}
        <div className="space-y-1.5">
          <p className="text-xs font-bold">1. Choose External Tool</p>
          <div className="flex flex-wrap gap-1.5">
            {catalog.map((cat) => {
              const c = connections.find(
                (conn) => conn.providerKey === cat.providerKey
              );
              const active = selectedCatalog?.providerKey === cat.providerKey;
              const linked =
                c?.status === "connected" || cat.authMode === "local_export";
              return (
                <button
                  key={cat.providerKey}
                  type="button"
                  onClick={() => resetForProvider(cat.providerKey)}
                  className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? "cera-btn-orange border-[#FF8C24] text-white"
                      : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-text-muted)] hover:border-[#FF6B00]/50"
                  }`}
                >
                  <span>{cat.name.split(" (")[0]}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      c?.status === "connected"
                        ? "bg-emerald-400"
                        : linked
                        ? "bg-amber-400"
                        : "bg-zinc-500"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Status Warning if not connected */}
        {selectedCatalog && !isConnected && !canExecuteWithoutOAuth && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                {selectedCatalog.name} is not connected in this workspace
              </p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                {selectedCatalog.setupHint}
              </p>
            </div>
            {selectedCatalog.isReadyNow && (
              <Link
                href="/me?section=control&screen=connected_authority"
                className="text-[11px] font-bold text-[var(--cera-orange-text)] shrink-0 underline"
              >
                Connect →
              </Link>
            )}
          </div>
        )}

        {/* Configure Step */}
        {step === "configure" && activeAction && (isConnected || canExecuteWithoutOAuth) && (
          <form onSubmit={handleOpenConfirm} className="space-y-3">
            {actions.length > 1 && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                  Scoped Action
                </label>
                <select
                  value={activeAction.actionId}
                  onChange={(e) => setSelectedActionId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                >
                  {actions.map((a) => (
                    <option key={a.actionId} value={a.actionId}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeAction.fields.map((field) => {
              const val = formValues[field.name] ?? field.defaultValue ?? "";

              if (field.type === "file_version") {
                return (
                  <div key={field.name} className="space-y-1">
                    <label className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                      {field.label}
                    </label>
                    <select
                      required={field.required}
                      value={val}
                      onChange={(e) =>
                        handleFieldChange(field.name, e.target.value)
                      }
                      className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                    >
                      <option value="">
                        {allFileVersions.length === 0
                          ? "No files in My Storage yet"
                          : "Select FileVersion..."}
                      </option>
                      {allFileVersions.map((fv) => (
                        <option key={fv.versionId} value={fv.versionId}>
                          {fv.fileName} — {fv.versionLabel}{" "}
                          {fv.isApproved ? "(✓ Approved)" : "(Draft)"}
                        </option>
                      ))}
                    </select>
                    {field.hint && (
                      <p className="text-[10px] text-[var(--cera-text-subtle)]">
                        {field.hint}
                      </p>
                    )}
                  </div>
                );
              }

              if (
                selectedCatalog?.providerKey === "slack" &&
                field.name === "channelId" &&
                Array.isArray(slackMeta.channels) &&
                slackMeta.channels.length > 0
              ) {
                return (
                  <div key={field.name} className="space-y-1">
                    <label className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                      {field.label}
                    </label>
                    <select
                      required={field.required}
                      value={val || mappedSlackChannel}
                      onChange={(e) =>
                        handleFieldChange(field.name, e.target.value)
                      }
                      className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                    >
                      <option value="">Select Slack Channel...</option>
                      {slackMeta.channels.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          {ch.isPrivate ? "🔒 " : "#"}
                          {ch.name}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              if (field.type === "select" && field.options) {
                return (
                  <div key={field.name} className="space-y-1">
                    <label className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                      {field.label}
                    </label>
                    <select
                      required={field.required}
                      value={val}
                      onChange={(e) =>
                        handleFieldChange(field.name, e.target.value)
                      }
                      className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                    >
                      {field.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              if (field.type === "textarea") {
                return (
                  <div key={field.name} className="space-y-1">
                    <label className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                      {field.label}
                    </label>
                    <textarea
                      required={field.required}
                      rows={3}
                      value={val}
                      onChange={(e) =>
                        handleFieldChange(field.name, e.target.value)
                      }
                      placeholder={field.placeholder}
                      className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                    />
                  </div>
                );
              }

              return (
                <div key={field.name} className="space-y-1">
                  <label className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                    {field.label}
                  </label>
                  <input
                    type={
                      field.type === "email"
                        ? "email"
                        : field.type === "number"
                        ? "number"
                        : "text"
                    }
                    required={field.required}
                    value={val}
                    onChange={(e) =>
                      handleFieldChange(field.name, e.target.value)
                    }
                    placeholder={field.placeholder}
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                  />
                </div>
              );
            })}

            <OrangeButton type="submit" className="w-full">
              <Play className="w-3.5 h-3.5" /> Review & Confirm Action
            </OrangeButton>
          </form>
        )}

        {/* Confirmation Modal View (Never auto-executes silently) */}
        {step === "confirm" && activeAction && selectedCatalog && (
          <div className="rounded-2xl border border-[#FF6B00]/55 bg-[var(--cera-nested-bg)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[var(--cera-orange-text)]" />
              <p className="text-xs font-bold">Confirm Scoped External Execution</p>
            </div>
            <p className="text-[11px] text-[var(--cera-text-muted)]">
              CERA will run this single action on your behalf and attach the external receipt back to this Task.
            </p>
            <div className="space-y-1 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-surface)] p-3 text-[11px]">
              <p>
                <span className="text-[var(--cera-text-muted)]">Tool:</span>{" "}
                <strong>{selectedCatalog.name}</strong>{" "}
                {activeConnection?.accountLabel
                  ? `(${activeConnection.accountLabel})`
                  : ""}
              </p>
              <p>
                <span className="text-[var(--cera-text-muted)]">Action:</span>{" "}
                <strong>{activeAction.label}</strong>
              </p>
              {Object.entries(formValues).map(([k, v]) => {
                if (!v) return null;
                let displayVal = v;
                if (k.toLowerCase().includes("versionid")) {
                  const fv = allFileVersions.find((x) => x.versionId === v);
                  if (fv) {
                    displayVal = `${fv.fileName} (${fv.versionLabel} • ${
                      fv.isApproved ? "Approved" : "Draft"
                    })`;
                  }
                }
                return (
                  <p key={k} className="truncate">
                    <span className="text-[var(--cera-text-muted)] capitalize">
                      {k}:
                    </span>{" "}
                    <span>{displayVal}</span>
                  </p>
                );
              })}
            </div>
            <div className="flex gap-2">
              <OutlineButton
                disabled={submitting}
                onClick={() => setStep("configure")}
                className="flex-1"
              >
                Edit
              </OutlineButton>
              <OrangeButton
                loading={submitting}
                onClick={handleConfirmedExecute}
                className="flex-1"
              >
                Confirm & Run
              </OrangeButton>
            </div>
          </div>
        )}

        {/* Result Banner */}
        {step === "result" && (
          <div
            className={`rounded-2xl border p-4 space-y-2 ${
              execError
                ? "border-rose-500/45 bg-rose-500/10"
                : "border-emerald-500/45 bg-emerald-500/10"
            }`}
          >
            <div className="flex items-center gap-2">
              {execError ? (
                <AlertCircle className="w-4 h-4 text-rose-400" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              )}
              <p className="text-xs font-bold">
                {execError
                  ? "External Call Failed (Task Not Blocked)"
                  : "Execution Completed & Receipt Saved"}
              </p>
            </div>
            <p className="text-[11px] text-[var(--cera-text)]">
              {execError || "Audit receipt is attached to this Task."}
            </p>
            {latestLog && (latestLog.receipt as { url?: string }).url && (
              <div className="flex gap-2 pt-1 flex-wrap">
                <a
                  href={(latestLog.receipt as { url: string }).url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Watch on YouTube
                </a>
                {latestLog.providerKey === "youtube" && (
                  <OutlineButton
                    onClick={() => handleRefreshYouTubeStats(latestLog.id)}
                    className="text-xs px-3 py-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Sync Stats
                  </OutlineButton>
                )}
              </div>
            )}
            {latestLog && (latestLog.receipt as { downloadPath?: string }).downloadPath && (
              <div className="flex gap-2 pt-1">
                <a
                  href={(latestLog.receipt as { downloadPath: string }).downloadPath}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300"
                >
                  <Download className="w-3.5 h-3.5" /> Download Tally XML
                </a>
                <a
                  href={`${
                    (latestLog.receipt as { downloadPath: string }).downloadPath
                  }?format=csv`}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/40 px-3 py-1.5 text-xs font-bold text-[var(--cera-orange-text)]"
                >
                  Download CSV
                </a>
              </div>
            )}
            <OutlineButton
              onClick={() => setStep("configure")}
              className="text-xs px-3 py-1.5"
            >
              Run Another Action
            </OutlineButton>
          </div>
        )}

        {/* Manual Fallback Rule — Never Block the User */}
        <div className="rounded-2xl border border-dashed border-[var(--cera-border)] bg-[var(--cera-nested-bg)]/60 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
              Manual Fallback (Upload Proof or External Link)
            </p>
            <StatusBadge label="Never Blocked" tone="neutral" />
          </div>
          <p className="text-[11px] text-[var(--cera-text-muted)]">
            If a tool is disconnected or an external API fails, attach manual proof directly so this Task never stalls.
          </p>
          <form onSubmit={handleSaveManualFallback} className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <FileUploadButton
                label={
                  manualFile
                    ? `Uploaded: ${manualFile.fileName}`
                    : "Upload Proof to R2"
                }
                bucketType="private"
                category="manual-proof"
                contextType={data.activeContext.type}
                businessId={data.activeContext.businessId}
                onUploaded={(uploaded) =>
                  setManualFile({
                    storageKey: uploaded.storageKey,
                    fileName: uploaded.fileName,
                  })
                }
              />
              <div className="flex-1 min-w-[180px] flex items-center gap-1.5 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2">
                <Link2 className="w-3.5 h-3.5 text-[var(--cera-text-subtle)] shrink-0" />
                <input
                  value={manualUrl}
                  onChange={(e) => setManualUrl(e.target.value)}
                  placeholder="Or paste external link (https://...)"
                  className="w-full bg-transparent text-xs text-[var(--cera-text)] outline-none"
                />
              </div>
            </div>
            <input
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
              placeholder="Manual completion note (e.g. Sent via client WhatsApp manually)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <OutlineButton
              type="submit"
              disabled={savingFallback}
              className="w-full text-xs"
            >
              {savingFallback ? "Saving..." : "Attach Manual Fallback Receipt"}
            </OutlineButton>
          </form>
        </div>
      </div>
    </ModalSheet>
  );
}
