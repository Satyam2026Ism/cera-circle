"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  ListPlus,
  Mic,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react";
import { CeraSignatureEmblem } from "@/components/brand/CeraIcons";
import { VoiceRecorderWidget } from "@/components/cera/VoiceRecorderWidget";
import {
  CeraAiGeneratedBadge,
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
  ToastBanner,
} from "@/components/ui/Primitives";
import { MePayload } from "@/types/cera";
import { CERA_STARTER_GOALS } from "@/lib/constants";
import { formatShortDate } from "@/lib/utils";

interface AskResultState {
  interactionId: string;
  answer: string;
  engineNote: string;
  creditsUsed: number;
  remainingCredits: number;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
  suggestedDraft?: {
    goalType: string;
    title: string;
    projectName: string;
    fields: Array<{ label: string; value: string }>;
  } | null;
  suggestedTasks: Array<{
    title: string;
    expectedResult: string;
    projectName: string;
    deadline: string;
    executionMethod:
      | "do_myself"
      | "assign_team"
      | "use_tool"
      | "ask_cera"
      | "source_externally";
  }>;
}

export function CeraTab({
  data,
  onRefresh,
}: {
  data: MePayload;
  onRefresh: () => Promise<void>;
}) {
  const [selectedGoal, setSelectedGoal] = useState<
    (typeof CERA_STARTER_GOALS)[number] | null
  >(null);
  const [title, setTitle] = useState("");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [aiDraftHint, setAiDraftHint] = useState("");
  const [autoFilling, setAutoFilling] = useState(false);
  const [aiFilledDraft, setAiFilledDraft] = useState(false);

  const [askPrompt, setAskPrompt] = useState("");
  const [askLoading, setAskLoading] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [askResult, setAskResult] = useState<AskResultState | null>(null);
  const [creatingBatch, setCreatingBatch] = useState(false);
  const [savingAiDraft, setSavingAiDraft] = useState(false);
  const [saving, setSaving] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  async function handleSaveDraft(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGoal) return;
    setSaving(true);
    try {
      const res = await fetch("/api/v1/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_cera_draft",
          goalType: selectedGoal.id,
          title: title.trim() || `${selectedGoal.title} Draft`,
          payload: fieldValues,
        }),
      });
      if (res.ok) {
        setSelectedGoal(null);
        setTitle("");
        setFieldValues({});
        setAiDraftHint("");
        await onRefresh();
        setToast("Guided draft saved to your active workspace");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAiDraftFill() {
    if (!selectedGoal) return;
    setAutoFilling(true);
    try {
      const res = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "draft_fill",
          goalId: selectedGoal.id,
          hint: aiDraftHint.trim() || title.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.result) {
        setToast(json.error || "Could not auto-fill draft");
        return;
      }
      setTitle(json.result.title || title);
      setFieldValues(json.result.fieldValues || {});
      setAiFilledDraft(true);
      await onRefresh();
      setToast(
        `AI filled draft (-${json.creditsUsed ?? 8} credits • ${
          json.result.usage?.totalTokens ?? 0
        } tokens)`
      );
    } finally {
      setAutoFilling(false);
    }
  }

  async function handleAskAnything(e: React.FormEvent) {
    e.preventDefault();
    if (!askPrompt.trim() || askLoading) return;
    setAskLoading(true);
    setAskError(null);
    try {
      const res = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ask_cera",
          prompt: askPrompt.trim(),
          previousInteractionId: askResult?.interactionId || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.result) {
        setAskError(json.error || "CERA AI could not respond right now.");
        return;
      }
      setAskResult({
        interactionId: json.result.interactionId,
        answer: json.result.answer,
        engineNote: json.engineNote || "Powered by Google Gemini",
        creditsUsed: json.creditsUsed ?? 5,
        remainingCredits: json.remainingCredits ?? 0,
        usage: json.result.usage || {
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
        },
        suggestedDraft: json.result.suggestedDraft || null,
        suggestedTasks: json.result.suggestedTasks || [],
      });
      setAskPrompt("");
      await onRefresh();
    } finally {
      setAskLoading(false);
    }
  }

  async function handleSaveSuggestedDraft() {
    if (!askResult?.suggestedDraft) return;
    setSavingAiDraft(true);
    try {
      const payloadMap: Record<string, string> = {};
      for (const f of askResult.suggestedDraft.fields || []) {
        payloadMap[f.label] = f.value;
      }
      const res = await fetch("/api/v1/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_cera_draft",
          goalType: askResult.suggestedDraft.goalType,
          title: askResult.suggestedDraft.title,
          payload: payloadMap,
        }),
      });
      if (res.ok) {
        await onRefresh();
        setToast("AI draft saved cleanly to your active workspace");
      }
    } finally {
      setSavingAiDraft(false);
    }
  }

  async function handleAddSuggestedTasks() {
    if (!askResult?.suggestedTasks?.length) return;
    setCreatingBatch(true);
    try {
      const res = await fetch("/api/v1/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_tasks_batch",
          tasks: askResult.suggestedTasks,
        }),
      });
      if (res.ok) {
        await onRefresh();
        setToast(
          `Added ${askResult.suggestedTasks.length} accountable task(s) to Work`
        );
      }
    } finally {
      setCreatingBatch(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* CERA Signature Header */}
      <GlowCard glow className="p-5 text-center space-y-2 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,107,0,0.22),transparent_65%)]" />
        <div className="relative flex flex-col items-center gap-2">
          <CeraSignatureEmblem size={58} glow />
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <StatusBadge
              label={
                data.aiProvider === "gemini"
                  ? "Gemini AI Live"
                  : "Gemini Key Missing"
              }
              tone={data.aiProvider === "gemini" ? "green" : "amber"}
            />
            <StatusBadge
              label={`${data.control.credits?.balance ?? 2450} Credits`}
              tone="orange"
            />
          </div>
          <h1 className="text-xl font-extrabold">What do you want to achieve?</h1>
          <p className="text-xs text-[var(--cera-text-muted)] max-w-md">
            Ask CERA directly (context-isolated to{" "}
            <strong>
              {data.activeContext.type === "business" ? "Business" : "Personal"}
            </strong>
            ), or launch one of the 6 guided starter workflows below.
          </p>
        </div>
      </GlowCard>

      {/* Ask CERA Touchpoint Bar + Voice Input Toggle (Talk to CERA) */}
      <form onSubmit={handleAskAnything} className="flex gap-2">
        <button
          type="button"
          onClick={() => setVoiceOpen((v) => !v)}
          title="Talk to CERA (Voice)"
          className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
            voiceOpen
              ? "bg-[#FF6B00] border-[#FF8C24] text-white"
              : "border-[var(--cera-border)] bg-[var(--cera-surface)] text-[var(--cera-orange-text)] hover:border-[#FF6B00]/60"
          }`}
        >
          <Mic className="w-4 h-4" />
        </button>
        <input
          value={askPrompt}
          onChange={(e) => setAskPrompt(e.target.value)}
          placeholder={
            askResult
              ? "Ask a follow-up (e.g. shorten timeline or adjust tasks)..."
              : "Ask or speak to CERA anything (5 credits)..."
          }
          className="flex-1 rounded-full border border-[var(--cera-border)] bg-[var(--cera-surface)] px-4 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
        />
        <OrangeButton
          type="submit"
          loading={askLoading}
          className="px-4 py-2.5 text-xs shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" /> Ask CERA
        </OrangeButton>
      </form>

      {voiceOpen && (
        <VoiceRecorderWidget
          title="Talk to CERA"
          subtitle="Speak naturally in English, Hindi, or Hinglish — CERA populates your prompt."
          onTranscriptChange={(txt) => setAskPrompt(txt)}
          onFinished={() => setVoiceOpen(false)}
        />
      )}

      {askError && (
        <GlowCard className="p-3.5 text-xs text-rose-400 border-rose-500/45">
          {askError}
        </GlowCard>
      )}

      {askResult && (
        <GlowCard glow className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <CeraAiGeneratedBadge label="Generated by CERA AI" />
              <StatusBadge label={askResult.engineNote} tone="green" />
              <span className="text-[10px] text-[var(--cera-text-muted)]">
                {askResult.usage.totalTokens} tokens • -{askResult.creditsUsed} credits
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAskResult(null)}
              className="text-[11px] font-semibold text-[var(--cera-text-muted)] hover:text-[var(--cera-text)] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> New Chat
            </button>
          </div>

          <p className="text-xs leading-relaxed text-[var(--cera-text)] whitespace-pre-line">
            {askResult.answer}
          </p>

          {askResult.suggestedDraft && (
            <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <p className="text-xs font-bold">
                    Suggested Draft: {askResult.suggestedDraft.title}
                  </p>
                  <p className="text-[10px] text-[var(--cera-text-muted)]">
                    {askResult.suggestedDraft.goalType.replace(/_/g, " ")} •{" "}
                    {askResult.suggestedDraft.projectName}
                  </p>
                </div>
                <OutlineButton
                  disabled={savingAiDraft}
                  onClick={handleSaveSuggestedDraft}
                  className="text-xs px-3 py-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  {savingAiDraft ? "Saving..." : "Save Draft"}
                </OutlineButton>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                {askResult.suggestedDraft.fields.slice(0, 4).map((f) => (
                  <div key={f.label} className="truncate">
                    <span className="text-[var(--cera-text-muted)]">
                      {f.label}:
                    </span>{" "}
                    <span>{f.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {askResult.suggestedTasks.length > 0 && (
            <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-xs font-bold">
                  Suggested Accountable Tasks ({askResult.suggestedTasks.length})
                </p>
                <div className="flex items-center gap-2">
                  <OrangeButton
                    loading={creatingBatch}
                    onClick={handleAddSuggestedTasks}
                    className="text-xs px-3 py-1.5"
                  >
                    <ListPlus className="w-3.5 h-3.5" /> Add to Work
                  </OrangeButton>
                  <Link
                    href="/work"
                    className="text-[11px] font-semibold text-[var(--cera-orange-text)] hover:underline"
                  >
                    Open Work →
                  </Link>
                </div>
              </div>
              <div className="space-y-1.5">
                {askResult.suggestedTasks.map((t, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 text-[11px] border-t border-[var(--cera-border)]/40 pt-1.5 first:border-t-0 first:pt-0"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{t.title}</p>
                      <p className="text-[10px] text-[var(--cera-text-muted)] truncate">
                        {t.projectName} • Done: {t.expectedResult}
                      </p>
                    </div>
                    <StatusBadge
                      label={t.executionMethod.replace(/_/g, " ")}
                      tone="orange"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </GlowCard>
      )}

      {/* 6 Guided Starter Goal Cards (CC-14 §06) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {CERA_STARTER_GOALS.map((goal) => (
          <GlowCard
            key={goal.id}
            onClick={() => {
              setSelectedGoal(goal);
              setTitle("");
              setFieldValues({});
              setAiDraftHint("");
              setAiFilledDraft(false);
            }}
            className="p-4 flex items-center justify-between gap-3 hover:border-[#FF6B00]/60"
          >
            <div>
              <p className="text-sm font-bold">{goal.title}</p>
              <p className="text-xs text-[var(--cera-text-muted)] mt-0.5">
                {goal.subtitle}
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-[var(--cera-orange-text)] shrink-0" />
          </GlowCard>
        ))}
      </div>

      {/* Continue Drafts */}
      <GlowCard className="p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold">
            Continue Saved Drafts ({data.workspace.drafts.length})
          </p>
          <StatusBadge label="Strict Context Isolated" tone="neutral" />
        </div>
        {data.workspace.drafts.length === 0 ? (
          <p className="text-xs text-[var(--cera-text-muted)]">
            No saved drafts yet. Tap any goal card above to create a structured
            brief, proposal outline, or checklist.
          </p>
        ) : (
          <div className="space-y-2">
            {data.workspace.drafts.map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-[var(--cera-orange-text)]" />
                  <div>
                    <p className="text-xs font-bold">{d.title}</p>
                    <p className="text-[10px] text-[var(--cera-text-muted)]">
                      {d.goalType.replace(/_/g, " ")} •{" "}
                      {formatShortDate(d.updatedAt)}
                    </p>
                  </div>
                </div>
                <StatusBadge label={d.status} tone="green" />
              </div>
            ))}
          </div>
        )}
      </GlowCard>

      <ModalSheet
        open={Boolean(selectedGoal)}
        onClose={() => setSelectedGoal(null)}
        title={selectedGoal?.title || "Guided Workflow"}
        subtitle="Fill manually or use Gemini AI Auto-Fill (8 credits) — you review before saving."
      >
        {selectedGoal && (
          <form onSubmit={handleSaveDraft} className="space-y-3">
            {/* Optional Gemini AI Draft Fill Bar */}
            <div className="rounded-xl border border-[#FF6B00]/45 bg-[var(--cera-nested-bg)] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-[11px] font-bold flex items-center gap-1.5 text-[var(--cera-orange-text)]">
                  <Wand2 className="w-3.5 h-3.5" /> Optional: AI Auto-Fill Draft (Gemini)
                </p>
                {aiFilledDraft && <CeraAiGeneratedBadge label="Filled by CERA AI • Editable" />}
              </div>
              <div className="flex gap-2">
                <input
                  value={aiDraftHint}
                  onChange={(e) => setAiDraftHint(e.target.value)}
                  placeholder="Topic/hint (e.g. Mumbai tech summit for 300 guests)"
                  className="flex-1 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-1.5 text-xs text-[var(--cera-text)] outline-none"
                />
                <OutlineButton
                  disabled={autoFilling}
                  onClick={handleAiDraftFill}
                  className="px-3 py-1.5 text-xs shrink-0"
                >
                  {autoFilling ? "Filling..." : "Auto-Fill"}
                </OutlineButton>
              </div>
            </div>

            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Title for this ${selectedGoal.title}`}
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            {selectedGoal.fields.map((f) => (
              <label key={f} className="block space-y-1">
                <span className="text-[11px] font-medium text-[var(--cera-text-muted)]">
                  {f}
                </span>
                <input
                  value={fieldValues[f] || ""}
                  onChange={(e) =>
                    setFieldValues((prev) => ({ ...prev, [f]: e.target.value }))
                  }
                  placeholder={`Enter ${f.toLowerCase()}...`}
                  className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                />
              </label>
            ))}
            <div className="flex gap-2 pt-1">
              <OutlineButton
                onClick={() => setSelectedGoal(null)}
                className="flex-1"
              >
                Cancel
              </OutlineButton>
              <OrangeButton type="submit" loading={saving} className="flex-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Save Draft
              </OrangeButton>
            </div>
          </form>
        )}
      </ModalSheet>

      <ToastBanner message={toast} onClear={() => setToast(null)} />
    </div>
  );
}
