"use client";

import React, { useState } from "react";
import {
  Activity,
  Brain,
  Check,
  ChevronRight,
  Database,
  Edit3,
  Layers,
  PauseCircle,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  GlowCard,
  ModalSheet,
  OrangeButton,
  ProgressBar,
  StatusBadge,
  SubScreenHeader,
  ToggleSwitch,
} from "@/components/ui/Primitives";
import { CeraSignatureEmblem } from "@/components/brand/CeraIcons";
import { MePayload } from "@/types/cera";
import {
  CERA_INDEX_DIMENSIONS,
  CERA_INTELLIGENCE_DIMENSIONS,
} from "@/lib/constants";
import { formatShortDate } from "@/lib/utils";

export type CeraIdentityScreen =
  | "landing"
  | "knows_me"
  | "index"
  | "dimensions"
  | "growth_memory";

export function MeCeraIdentitySection({
  data,
  screen,
  onNavigate,
  onRefresh,
  onToast,
}: {
  data: MePayload;
  screen: CeraIdentityScreen;
  onNavigate: (s: CeraIdentityScreen) => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const { knowsMe, dimensions, growthGoals, memoryItems } = data.ceraIdentity;
  const learningPaused = Boolean(data.control.settings?.ceraLearningPaused);

  // Edit / Add Knows Me modal
  const [kmModal, setKmModal] = useState(false);
  const [kmId, setKmId] = useState<string | undefined>(undefined);
  const [kmCat, setKmCat] = useState<
    "capability" | "working_style" | "preferences" | "collaboration" | "goals" | "context"
  >("capability");
  const [kmTitle, setKmTitle] = useState("");
  const [kmDesc, setKmDesc] = useState("");
  const [kmTags, setKmTags] = useState("");

  // Dispute modal for CERA Index
  const [disputeDim, setDisputeDim] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState("");

  // Selected Dimension drawer
  const [selectedDimCode, setSelectedDimCode] = useState<string | null>(null);

  // Growth Goal modal & Memory modal
  const [goalModal, setGoalModal] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalAction, setGoalAction] = useState("");
  const [goalStrength, setGoalStrength] = useState("");

  const [memModal, setMemModal] = useState(false);
  const [memTitle, setMemTitle] = useState("");
  const [memContent, setMemContent] = useState("");
  const [memCategory, setMemCategory] = useState("Working Context");

  async function saveKnowsMe(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/v1/me/cera-identity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "upsert_knows_me",
        id: kmId,
        category: kmCat,
        title: kmTitle,
        description: kmDesc,
        tags: kmTags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        status: "confirmed",
      }),
    });
    setKmModal(false);
    setKmId(undefined);
    await onRefresh();
    onToast("CERA profile updated — your correction takes priority");
  }

  async function setKnowsMeStatus(
    id: string,
    status: "confirmed" | "inferred" | "rejected"
  ) {
    await fetch("/api/v1/me/cera-identity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_knows_me_status", id, status }),
    });
    await onRefresh();
    onToast(status === "confirmed" ? "Confirmed" : "Marked rejected");
  }

  async function toggleLearningPaused(next: boolean) {
    await fetch("/api/v1/me/control", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ceraLearningPaused: next }),
    });
    await onRefresh();
    onToast(next ? "CERA learning paused" : "CERA learning resumed");
  }

  // Screen 17: CERA Knows Me
  if (screen === "knows_me") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="CERA Knows Me"
          subtitle="Private, editable understanding of how you work — never published publicly."
          onBack={() => onNavigate("landing")}
          rightSlot={
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={learningPaused}
                onClick={async () => {
                  const res = await fetch("/api/v1/me/cera-identity", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "analyze_and_suggest" }),
                  });
                  const body = await res.json().catch(() => ({}));
                  if (!res.ok) {
                    onToast(body.error || "Could not infer insights");
                    return;
                  }
                  await onRefresh();
                  onToast("CERA proposed new insights — confirm or reject below");
                }}
                className="rounded-full border border-[#FF6B00]/50 bg-[#FF6B00]/12 px-3 py-1.5 text-xs font-semibold text-[var(--cera-orange-text)] hover:bg-[#FF6B00]/20 disabled:opacity-40 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 inline mr-1" />
                Suggest Insights
              </button>
              <OrangeButton
                onClick={() => {
                  setKmId(undefined);
                  setKmCat("capability");
                  setKmTitle("");
                  setKmDesc("");
                  setKmTags("");
                  setKmModal(true);
                }}
                className="px-3.5 py-1.5 text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add Detail
              </OrangeButton>
            </div>
          }
        />

        <div className="space-y-3">
          {knowsMe.map((item) => (
            <GlowCard key={item.id} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold">{item.title}</p>
                    <StatusBadge
                      label={
                        item.status === "confirmed"
                          ? "Confirmed"
                          : item.status === "inferred"
                          ? "Inferred"
                          : "Rejected"
                      }
                      tone={
                        item.status === "confirmed"
                          ? "green"
                          : item.status === "inferred"
                          ? "amber"
                          : "red"
                      }
                    />
                  </div>
                  <p className="text-[11px] text-[var(--cera-text-subtle)] mt-0.5">
                    Source: {item.sourceModule} • Updated{" "}
                    {formatShortDate(item.updatedAt)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setKmId(item.id);
                    setKmCat(item.category);
                    setKmTitle(item.title);
                    setKmDesc(item.description);
                    setKmTags(item.tags.join(", "));
                    setKmModal(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--cera-border)] px-2.5 py-1 text-[11px] hover:border-[#FF6B00] cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" /> Edit
                </button>
              </div>

              <p className="text-xs text-[var(--cera-text-muted)] leading-relaxed">
                {item.description}
              </p>

              {item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {item.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-2.5 py-0.5 text-[11px]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1 border-t border-[var(--cera-border)]/60">
                {item.status !== "confirmed" && (
                  <button
                    type="button"
                    onClick={() => setKnowsMeStatus(item.id, "confirmed")}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:underline cursor-pointer"
                  >
                    <Check className="w-3 h-3" /> Confirm
                  </button>
                )}
                {item.status !== "rejected" && (
                  <button
                    type="button"
                    onClick={() => setKnowsMeStatus(item.id, "rejected")}
                    className="text-[11px] text-amber-400 hover:underline cursor-pointer"
                  >
                    Reject
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/v1/me/cera-identity", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "delete_knows_me",
                        id: item.id,
                      }),
                    });
                    await onRefresh();
                    onToast("Detail removed from CERA profile");
                  }}
                  className="text-[11px] text-rose-400 hover:underline ml-auto cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </GlowCard>
          ))}
        </div>

        <GlowCard className="p-3.5 flex items-center gap-2.5 text-xs text-[var(--cera-text-muted)]">
          <ShieldCheck className="w-4 h-4 text-[var(--cera-orange-text)] shrink-0" />
          <span>
            You can correct, add, or remove any detail. CERA never grants
            permissions or mixes personal and business context.
          </span>
        </GlowCard>

        <ModalSheet
          open={kmModal}
          onClose={() => setKmModal(false)}
          title={kmId ? "Edit Understanding" : "Add to CERA Knows Me"}
        >
          <form onSubmit={saveKnowsMe} className="space-y-3">
            <select
              value={kmCat}
              onChange={(e) => setKmCat(e.target.value as typeof kmCat)}
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            >
              <option value="capability">Capability</option>
              <option value="working_style">Working Style / How I Work</option>
              <option value="preferences">Preferences</option>
              <option value="collaboration">Collaboration Patterns</option>
              <option value="goals">Goals</option>
              <option value="context">My Context</option>
            </select>
            <input
              required
              value={kmTitle}
              onChange={(e) => setKmTitle(e.target.value)}
              placeholder="Title (e.g. Tone & Format Preference)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <textarea
              rows={3}
              value={kmDesc}
              onChange={(e) => setKmDesc(e.target.value)}
              placeholder="Describe how you prefer CERA to understand and assist you..."
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <input
              value={kmTags}
              onChange={(e) => setKmTags(e.target.value)}
              placeholder="Tags comma-separated (e.g. Strategic, Mumbai, Bullet-first)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <OrangeButton type="submit" className="w-full">
              Save & Confirm
            </OrangeButton>
          </form>
        </ModalSheet>
      </div>
    );
  }

  // Screen 18: My CERA Index (Early Demo — No fake universal score!)
  if (screen === "index") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="CERA Index™"
          subtitle="Multidimensional reputation architecture — evidence-based, explainable, and separate for personal & business contexts."
          onBack={() => onNavigate("landing")}
          rightSlot={<StatusBadge label="Early Demo" tone="amber" />}
        />

        <GlowCard glow className="p-3.5 text-xs text-[var(--cera-text-muted)] leading-relaxed">
          <strong className="text-[var(--cera-orange-text)]">Phase 1 Transparency Rule:</strong>{" "}
          No single numerical score or paid credibility boost. Insufficient
          evidence is honestly shown as <em>Not Yet Rated</em> or{" "}
          <em>Building Evidence</em>. Reputation never grants permissions.
        </GlowCard>

        <div className="space-y-3">
          {CERA_INDEX_DIMENSIONS.map((dim) => {
            const hasCreds = data.personal.credentials.length > 0;
            const hasTasks = data.workspace.tasks.length > 0;
            const statusLabel =
              dim.key === "trust" && hasCreds
                ? "Building Evidence"
                : dim.key === "execution" && hasTasks
                ? "Developing"
                : dim.defaultStatus;

            return (
              <GlowCard key={dim.key} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">{dim.label}</p>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      label={statusLabel}
                      tone={
                        statusLabel === "Not Yet Rated" ? "neutral" : "amber"
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setDisputeDim(dim.label)}
                      className="text-[11px] text-[var(--cera-text-muted)] hover:text-[var(--cera-orange-text)] cursor-pointer"
                    >
                      Dispute / Review
                    </button>
                  </div>
                </div>
                <p className="text-xs text-[var(--cera-text-muted)]">
                  {dim.description}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {dim.evidence.map((ev) => (
                    <span
                      key={ev}
                      className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-2.5 py-0.5 text-[10px] text-[var(--cera-text-muted)]"
                    >
                      Evidence: {ev}
                    </span>
                  ))}
                </div>
              </GlowCard>
            );
          })}
        </div>

        <ModalSheet
          open={Boolean(disputeDim)}
          onClose={() => setDisputeDim(null)}
          title={`Review / Dispute: ${disputeDim}`}
          subtitle="Request human review or correction of supporting evidence."
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/v1/me/cera-identity", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "submit_index_dispute",
                  dimension: disputeDim,
                  reason: disputeReason,
                }),
              });
              setDisputeDim(null);
              setDisputeReason("");
              await onRefresh();
              onToast("Dispute / correction request submitted for human review");
            }}
            className="space-y-3"
          >
            <textarea
              required
              rows={3}
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="Explain what evidence should be corrected or reviewed..."
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <OrangeButton type="submit" className="w-full">
              Submit Review Request
            </OrangeButton>
          </form>
        </ModalSheet>
      </div>
    );
  }

  // Screen 19: 10 Intelligence Dimensions (CI01–CI10)
  if (screen === "dimensions") {
    const activeDimMeta = CERA_INTELLIGENCE_DIMENSIONS.find(
      (d) => d.code === selectedDimCode
    );
    const activeDimRecord = dimensions.find(
      (d) => d.dimensionCode === selectedDimCode
    );

    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Intelligence Dimensions"
          subtitle="The 10 core dimensions (CI01–CI10) that power your private CERA Identity™."
          onBack={() => onNavigate("landing")}
        />

        <div className="space-y-2.5">
          {CERA_INTELLIGENCE_DIMENSIONS.map((dim) => {
            const record = dimensions.find((d) => d.dimensionCode === dim.code);
            const enabled = record ? record.isEnabled : true;
            return (
              <GlowCard
                key={dim.code}
                glow={dim.code === "CI01"}
                onClick={() => setSelectedDimCode(dim.code)}
                className="p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/35 flex items-center justify-center shrink-0 text-[11px] font-bold text-[var(--cera-orange-text)]">
                    {dim.code}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold">{dim.name}</p>
                      {!enabled && <StatusBadge label="Paused" tone="neutral" />}
                    </div>
                    <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                      {dim.subtitle}
                    </p>
                    <p className="text-[10px] text-[var(--cera-text-subtle)] mt-1">
                      Sources: {dim.sources.join(" • ")}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)] shrink-0" />
              </GlowCard>
            );
          })}
        </div>

        <ModalSheet
          open={Boolean(activeDimMeta)}
          onClose={() => setSelectedDimCode(null)}
          title={
            activeDimMeta
              ? `${activeDimMeta.code} • ${activeDimMeta.name}`
              : "Dimension"
          }
          subtitle={activeDimMeta?.subtitle}
        >
          {activeDimMeta && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3.5">
                <div>
                  <p className="text-xs font-bold">Enable Dimension Signal</p>
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    Sources: {activeDimMeta.sources.join(", ")}
                  </p>
                </div>
                <ToggleSwitch
                  checked={activeDimRecord ? activeDimRecord.isEnabled : true}
                  onChange={async (next) => {
                    await fetch("/api/v1/me/cera-identity", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "toggle_dimension",
                        dimensionCode: activeDimMeta.code,
                        isEnabled: next,
                      }),
                    });
                    await onRefresh();
                    onToast(
                      `${activeDimMeta.code} ${next ? "enabled" : "paused"}`
                    );
                  }}
                />
              </div>
            </div>
          )}
        </ModalSheet>
      </div>
    );
  }

  // Screen 20: My Growth & Memory
  if (screen === "growth_memory") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="My Growth & Memory"
          subtitle="Track professional growth targets and manage saved CERA memory."
          onBack={() => onNavigate("landing")}
        />

        {/* Learning Pause Banner */}
        <GlowCard className="p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <PauseCircle className="w-4 h-4 text-[var(--cera-orange-text)]" />
            <div>
              <p className="text-xs font-bold">Pause Background Learning</p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                Stop CERA from proposing new memory updates
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={learningPaused}
            onChange={toggleLearningPaused}
            label="Pause CERA learning"
          />
        </GlowCard>

        {/* My Growth */}
        <GlowCard glow className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[var(--cera-orange-text)]" />
              My Growth ({growthGoals.length})
            </p>
            <button
              type="button"
              onClick={() => setGoalModal(true)}
              className="text-xs font-semibold text-[var(--cera-orange-text)] cursor-pointer"
            >
              + Add Goal
            </button>
          </div>

          <div className="space-y-3">
            {growthGoals.map((g) => (
              <div
                key={g.id}
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold">{g.title}</p>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/v1/me/cera-identity", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "delete_growth_goal",
                          id: g.id,
                        }),
                      });
                      await onRefresh();
                    }}
                    className="text-[var(--cera-text-subtle)] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <ProgressBar value={g.progressPercent} label="Progress" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={g.progressPercent}
                  onChange={async (e) => {
                    await fetch("/api/v1/me/cera-identity", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "update_growth_goal",
                        id: g.id,
                        progressPercent: Number(e.target.value),
                      }),
                    });
                    await onRefresh();
                  }}
                  className="w-full accent-[#FF6B00] cursor-pointer"
                />
                {g.suggestedAction && (
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    Next step: {g.suggestedAction}
                  </p>
                )}
              </div>
            ))}
          </div>
        </GlowCard>

        {/* My Memory */}
        <GlowCard glow className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold flex items-center gap-2">
              <Database className="w-4 h-4 text-[var(--cera-orange-text)]" />
              My Memory ({memoryItems.length})
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/v1/me/cera-identity", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "reset_memory" }),
                  });
                  await onRefresh();
                  onToast("CERA memory cleared for active context");
                }}
                className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
              <button
                type="button"
                onClick={() => setMemModal(true)}
                className="text-xs font-semibold text-[var(--cera-orange-text)] cursor-pointer"
              >
                + Add Context
              </button>
            </div>
          </div>

          {memoryItems.length === 0 ? (
            <p className="text-xs text-[var(--cera-text-muted)] py-3 text-center">
              Memory is empty. Add context items CERA should remember in this
              workspace.
            </p>
          ) : (
            <div className="space-y-2">
              {memoryItems.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold">{m.title}</p>
                      <StatusBadge label={m.category} tone="neutral" />
                    </div>
                    <p className="text-xs text-[var(--cera-text-muted)] mt-1">
                      {m.content}
                    </p>
                    <p className="text-[10px] text-[var(--cera-text-subtle)] mt-1">
                      {m.sourceLabel} • {formatShortDate(m.updatedAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/v1/me/cera-identity", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "delete_memory",
                          id: m.id,
                        }),
                      });
                      await onRefresh();
                      onToast("Memory deleted");
                    }}
                    className="text-[var(--cera-text-subtle)] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </GlowCard>

        <ModalSheet
          open={goalModal}
          onClose={() => setGoalModal(false)}
          title="Add Growth Goal"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/v1/me/cera-identity", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "add_growth_goal",
                  title: goalTitle,
                  suggestedAction: goalAction,
                  strengthFocus: goalStrength,
                }),
              });
              setGoalModal(false);
              setGoalTitle("");
              setGoalAction("");
              await onRefresh();
              onToast("Growth goal added");
            }}
            className="space-y-3"
          >
            <input
              required
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="Goal (e.g. Build AI product leadership skills)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <input
              value={goalAction}
              onChange={(e) => setGoalAction(e.target.value)}
              placeholder="Suggested next step"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <input
              value={goalStrength}
              onChange={(e) => setGoalStrength(e.target.value)}
              placeholder="Strength focus area"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <OrangeButton type="submit" className="w-full">
              Save Goal
            </OrangeButton>
          </form>
        </ModalSheet>

        <ModalSheet
          open={memModal}
          onClose={() => setMemModal(false)}
          title="Save Context to CERA Memory"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/v1/me/cera-identity", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "add_memory",
                  title: memTitle,
                  content: memContent,
                  category: memCategory,
                }),
              });
              setMemModal(false);
              setMemTitle("");
              setMemContent("");
              await onRefresh();
              onToast("Saved to CERA Memory");
            }}
            className="space-y-3"
          >
            <input
              required
              value={memTitle}
              onChange={(e) => setMemTitle(e.target.value)}
              placeholder="Context Title (e.g. Vendor Proposal Format)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <input
              value={memCategory}
              onChange={(e) => setMemCategory(e.target.value)}
              placeholder="Category"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <textarea
              required
              rows={3}
              value={memContent}
              onChange={(e) => setMemContent(e.target.value)}
              placeholder="What should CERA remember when assisting you?"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <OrangeButton type="submit" className="w-full">
              Save Context
            </OrangeButton>
          </form>
        </ModalSheet>
      </div>
    );
  }

  // Screen 16: CERA Identity Landing
  return (
    <div className="space-y-4">
      <GlowCard className="p-5 text-center space-y-2.5 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,107,0,0.22),transparent_65%)]" />
        <div className="relative flex flex-col items-center gap-2">
          <CeraSignatureEmblem size={68} glow />
          <p className="text-xs font-extrabold tracking-[0.22em] text-[var(--cera-orange-text)] uppercase">
            CERA SIGNATURE
          </p>
          <p className="text-xs text-[var(--cera-text-muted)]">
            My Intelligence Identity
          </p>
        </div>
      </GlowCard>

      <GlowCard className="p-4 flex items-start gap-3">
        <Brain className="w-5 h-5 text-[var(--cera-orange-text)] shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold">Your CERA Identity</p>
          <p className="text-xs text-[var(--cera-text-muted)] mt-0.5 leading-relaxed">
            A unified, permission-governed understanding across your work,
            skills, preferences, and goals — completely private and editable.
          </p>
        </div>
      </GlowCard>

      <div className="space-y-2.5">
        {[
          {
            title: "CERA Knows Me",
            sub: `${knowsMe.length} editable insights — review, confirm or remove`,
            icon: Sparkles,
            screen: "knows_me" as CeraIdentityScreen,
            glow: true,
          },
          {
            title: "My CERA Index",
            sub: "Early Demo — multidimensional Trust, Capability & Execution",
            icon: Layers,
            screen: "index" as CeraIdentityScreen,
          },
          {
            title: "My Intelligence",
            sub: "10 Intelligence Dimensions (CI01–CI10) & contributing sources",
            icon: Activity,
            screen: "dimensions" as CeraIdentityScreen,
          },
          {
            title: "My Growth",
            sub: `${growthGoals.length} active growth goals & suggested next steps`,
            icon: TrendingUp,
            screen: "growth_memory" as CeraIdentityScreen,
          },
          {
            title: "My Memory",
            sub: `${memoryItems.length} retained context records • pause or reset anytime`,
            icon: Database,
            screen: "growth_memory" as CeraIdentityScreen,
          },
        ].map((row) => {
          const Icon = row.icon;
          return (
            <GlowCard
              key={row.title}
              glow={row.glow}
              onClick={() => onNavigate(row.screen)}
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
      </div>

      <GlowCard className="p-3.5 flex items-start gap-2.5 text-xs text-[var(--cera-text-muted)]">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <span>
          Your CERA Identity is built with your consent. You control what&apos;s
          included, used, and can update or delete it anytime.
        </span>
      </GlowCard>
    </div>
  );
}
