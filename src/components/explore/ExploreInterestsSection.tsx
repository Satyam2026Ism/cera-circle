"use client";

import React, { useRef, useState } from "react";
import {
  Bell,
  Bookmark,
  CalendarClock,
  Check,
  Target,
  Trash2,
} from "lucide-react";
import {
  GlowCard,
  OrangeButton,
  OutlineButton,
  StatusBadge,
} from "@/components/ui/Primitives";
import { RequirementsHeroBanner } from "./ExploreArtwork";
import { EXPLORE_ECOSYSTEMS } from "@/lib/explore-catalog";
import { LAUNCH_INDUSTRIES } from "@/lib/constants";
import type { ExploreInterestRecord, MePayload } from "@/types/cera";
import { formatShortDate } from "@/lib/utils";

const PHASE2_LAUNCH_TRACKS = [
  {
    key: "marketing_spaces_live",
    title: "Marketing Spaces Live Booking",
    desc: "Direct hoarding, digital billboard & mall kiosk availability holds.",
    eco: "EX03",
  },
  {
    key: "bookings_ticketing_live",
    title: "Bookings & Ticketing Checkout",
    desc: "Public event ticketing, organizer payouts & verified attendee passes.",
    eco: "EX07",
  },
  {
    key: "verified_providers_directory",
    title: "Verified Talent & Agencies Directory",
    desc: "Public search & live quotation requests across verified partners.",
    eco: "EX01",
  },
  {
    key: "ideas_licensing_exchange",
    title: "Ideas & Innovation NDA Exchange",
    desc: "Controlled access workflows, licensing deals & co-creation briefs.",
    eco: "EX09",
  },
];

export function ExploreInterestsSection({
  data,
  prefill,
  onClearPrefill,
  onRefresh,
  onToast,
}: {
  data: MePayload;
  prefill?: {
    category: string;
    location: string;
    summary: string;
    ecosystemId: string;
  } | null;
  onClearPrefill: () => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [subView, setSubView] = useState<
    "saved" | "my_interests" | "requirements" | "launch_updates"
  >("requirements");
  const formRef = useRef<HTMLFormElement>(null);

  // Add a Future Requirement form state (Screen 19)
  const [reqEco, setReqEco] = useState(prefill?.ecosystemId || "EX03");
  const [reqCat, setReqCat] = useState(
    prefill?.category || "Spaces & Experiences"
  );
  const [reqLoc, setReqLoc] = useState(prefill?.location || "");
  const [reqBudget, setReqBudget] = useState("");
  const [reqTimeline, setReqTimeline] = useState("");
  const [reqSummary, setReqSummary] = useState(prefill?.summary || "");
  const [busy, setBusy] = useState(false);

  const interests = data.workspace.interests;
  const savedItems = interests.filter((i) => i.itemType === "saved");
  const requirementItems = interests.filter(
    (i) => i.itemType === "requirement"
  );
  const prefItems = interests.filter((i) => i.itemType === "interest_pref");
  const launchOptIns = interests.filter(
    (i) => i.itemType === "launch_update"
  );

  async function submitRequirement(status: "draft" | "submitted") {
    if (reqSummary.trim().length < 2) {
      onToast("Please describe your requirement (at least 2 characters)");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/v1/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_interest",
          itemType: "requirement",
          ecosystemId: reqEco,
          category: reqCat,
          location: reqLoc.trim(),
          budgetRange: reqBudget.trim(),
          timeline: reqTimeline.trim(),
          summary: reqSummary.trim(),
          status,
        }),
      });
      if (res.ok) {
        setReqSummary("");
        setReqLoc("");
        setReqBudget("");
        setReqTimeline("");
        onClearPrefill();
        await onRefresh();
        onToast(
          status === "draft"
            ? "Requirement saved as draft"
            : "Future requirement registered (no live commitment in Phase 1)"
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function togglePrefOrLaunch(params: {
    itemType: "interest_pref" | "launch_update";
    itemRefId: string;
    ecosystemId: string;
    category: string;
    summary: string;
  }) {
    const existing = interests.find(
      (i) => i.itemType === params.itemType && i.itemRefId === params.itemRefId
    );
    setBusy(true);
    try {
      const res = await fetch("/api/v1/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          existing
            ? { action: "delete_interest", id: existing.id }
            : {
                action: "create_interest",
                itemType: params.itemType,
                itemRefId: params.itemRefId,
                ecosystemId: params.ecosystemId,
                category: params.category,
                summary: params.summary,
                status: "saved",
              }
        ),
      });
      if (res.ok) {
        await onRefresh();
        onToast(
          existing
            ? `Removed "${params.category}"`
            : `Saved "${params.category}"`
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function deleteInterest(id: string) {
    const res = await fetch("/api/v1/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_interest", id }),
    });
    if (res.ok) {
      await onRefresh();
      onToast("Item removed");
    }
  }

  async function promoteRequirementDraft(item: ExploreInterestRecord) {
    const res = await fetch("/api/v1/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_interest_status",
        id: item.id,
        status: "submitted",
      }),
    });
    if (res.ok) {
      await onRefresh();
      onToast("Draft requirement submitted");
    }
  }

  const TOP_CARDS = [
    {
      id: "saved" as const,
      label: "Saved Items",
      count: savedItems.length,
      Icon: Bookmark,
    },
    {
      id: "my_interests" as const,
      label: "My Interests",
      count: prefItems.length,
      Icon: Target,
    },
    {
      id: "requirements" as const,
      label: "Future Requirements",
      count: requirementItems.length,
      Icon: CalendarClock,
    },
    {
      id: "launch_updates" as const,
      label: "Launch Updates",
      count: launchOptIns.length,
      Icon: Bell,
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold">Interests</h2>
        <p className="text-xs text-[var(--cera-text-muted)]">
          Tell us what you&apos;re looking for today or in the future.
          We&apos;ll help you discover the right opportunities.
        </p>
      </div>

      {/* 4 Screen-19 Feature Pills */}
      <div className="grid grid-cols-4 gap-2">
        {TOP_CARDS.map((card) => {
          const Icon = card.Icon;
          const active = subView === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setSubView(card.id)}
              className={`rounded-2xl border px-1.5 py-2.5 flex flex-col items-center justify-center text-center gap-1 cursor-pointer transition-all min-w-0 ${
                active
                  ? "border-[#FF6B00] bg-[#FF6B00]/16 text-[var(--cera-text)] shadow-[0_0_16px_rgba(255,107,0,0.2)]"
                  : "border-[var(--cera-border)] bg-[var(--cera-surface)] text-[var(--cera-text-muted)]"
              }`}
            >
              <Icon className="w-4 h-4 text-[var(--cera-orange-text)]" />
              <span className="text-[10px] font-bold leading-tight">
                {card.label}
              </span>
              {card.count > 0 && (
                <span className="text-[9px] font-semibold text-[var(--cera-orange-text)]">
                  ({card.count})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {subView === "requirements" && (
        <div className="space-y-4">
          <RequirementsHeroBanner
            onAddClick={() =>
              formRef.current?.scrollIntoView({ behavior: "smooth" })
            }
          />

          <form
            ref={formRef}
            onSubmit={(e) => {
              e.preventDefault();
              submitRequirement("submitted");
            }}
            className="space-y-3"
          >
            <GlowCard glow className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold">Add a Future Requirement</p>
                <StatusBadge label="Consent-based • Phase 1" tone="neutral" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                    Category *
                  </label>
                  <select
                    value={reqCat}
                    onChange={(e) => {
                      const val = e.target.value;
                      setReqCat(val);
                      const eco = EXPLORE_ECOSYSTEMS.find(
                        (x) => x.name === val
                      );
                      if (eco) setReqEco(eco.id);
                    }}
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                  >
                    {EXPLORE_ECOSYSTEMS.map((eco) => (
                      <option key={eco.id} value={eco.name}>
                        {eco.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                    Location *
                  </label>
                  <input
                    value={reqLoc}
                    onChange={(e) => setReqLoc(e.target.value)}
                    placeholder="e.g. Bengaluru, Mumbai, Pan India"
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                    Budget
                  </label>
                  <input
                    value={reqBudget}
                    onChange={(e) => setReqBudget(e.target.value)}
                    placeholder="e.g. ₹2L – ₹5L"
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                    Timeline
                  </label>
                  <input
                    value={reqTimeline}
                    onChange={(e) => setReqTimeline(e.target.value)}
                    placeholder="e.g. Q1 2027 / March"
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                    Requirement Summary *
                  </label>
                  <span className="text-[10px] text-[var(--cera-text-muted)] tabular-nums">
                    {reqSummary.length} / 500
                  </span>
                </div>
                <textarea
                  required
                  maxLength={500}
                  rows={3}
                  value={reqSummary}
                  onChange={(e) => setReqSummary(e.target.value)}
                  placeholder="Describe your requirement (e.g., space, product, service, specifications, area, etc.)"
                  className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <OutlineButton
                  glow
                  disabled={busy}
                  onClick={() => submitRequirement("draft")}
                  className="text-xs py-2.5"
                >
                  Save as Draft
                </OutlineButton>
                <OrangeButton
                  type="submit"
                  loading={busy}
                  className="text-xs py-2.5"
                >
                  Submit Requirement →
                </OrangeButton>
              </div>
            </GlowCard>
          </form>

          {requirementItems.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold">
                Your Registered Requirements ({requirementItems.length})
              </p>
              {requirementItems.map((item) => (
                <GlowCard key={item.id} className="p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-bold">{item.category}</p>
                      <StatusBadge
                        label={item.status}
                        tone={item.status === "draft" ? "neutral" : "green"}
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {item.status === "draft" && (
                        <button
                          type="button"
                          onClick={() => promoteRequirementDraft(item)}
                          className="text-[11px] font-bold text-[var(--cera-orange-text)] hover:underline cursor-pointer"
                        >
                          Submit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteInterest(item.id)}
                        className="text-rose-400 p-1 cursor-pointer"
                        aria-label="Delete requirement"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--cera-text-muted)]">
                    {item.summary}
                  </p>
                  <p className="text-[10px] text-[var(--cera-text-subtle)]">
                    {[
                      item.location,
                      item.budgetRange,
                      item.timeline,
                      formatShortDate(item.createdAt),
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                </GlowCard>
              ))}
            </div>
          )}
        </div>
      )}

      {subView === "saved" && (
        <div className="space-y-2.5">
          {savedItems.length === 0 ? (
            <GlowCard className="p-6 text-center space-y-2">
              <p className="text-sm font-bold">No saved Explore items yet</p>
              <p className="text-xs text-[var(--cera-text-muted)]">
                Tap the bookmark icon on any card in Discover or Marketing
                Spaces to save it to this workspace.
              </p>
            </GlowCard>
          ) : (
            savedItems.map((s) => (
              <GlowCard
                key={s.id}
                className="p-3.5 flex items-start justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-xs font-bold">{s.summary}</p>
                    <StatusBadge label={s.ecosystemId} tone="orange" />
                  </div>
                  <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                    {s.category}
                    {s.location ? ` • ${s.location}` : ""}
                    {s.metadataJson?.priceLabel
                      ? ` • ${String(s.metadataJson.priceLabel)}`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteInterest(s.id)}
                  className="text-rose-400 p-1.5 cursor-pointer"
                  aria-label="Remove saved item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </GlowCard>
            ))
          )}
        </div>
      )}

      {subView === "my_interests" && (
        <div className="space-y-3">
          <GlowCard glow className="p-4 space-y-3">
            <div>
              <p className="text-sm font-bold">Discovery Preferences</p>
              <p className="text-xs text-[var(--cera-text-muted)]">
                Select ecosystems & industries to prioritize in Explore
                recommendations for this workspace.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {EXPLORE_ECOSYSTEMS.map((eco) => {
                const refId = `pref_${eco.id}`;
                const selected = prefItems.some((p) => p.itemRefId === refId);
                return (
                  <button
                    key={eco.id}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      togglePrefOrLaunch({
                        itemType: "interest_pref",
                        itemRefId: refId,
                        ecosystemId: eco.id,
                        category: eco.name,
                        summary: `Ecosystem interest: ${eco.name}`,
                      })
                    }
                    className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      selected
                        ? "bg-[#FF6B00] border-[#FF8C24] text-white"
                        : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-text)]"
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                    {eco.name}
                  </button>
                );
              })}
            </div>
          </GlowCard>

          <GlowCard className="p-4 space-y-2.5">
            <p className="text-xs font-bold">Launch Industry Filters</p>
            <div className="flex flex-wrap gap-1.5">
              {LAUNCH_INDUSTRIES.map((ind) => {
                const refId = `ind_${ind.id}`;
                const selected = prefItems.some((p) => p.itemRefId === refId);
                return (
                  <button
                    key={ind.id}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      togglePrefOrLaunch({
                        itemType: "interest_pref",
                        itemRefId: refId,
                        ecosystemId: "EX02",
                        category: ind.label,
                        summary: `Industry preference: ${ind.label}`,
                      })
                    }
                    className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      selected
                        ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                        : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-text)]"
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                    {ind.label}
                  </button>
                );
              })}
            </div>
          </GlowCard>
        </div>
      )}

      {subView === "launch_updates" && (
        <div className="space-y-2.5">
          {PHASE2_LAUNCH_TRACKS.map((trk) => {
            const opted = launchOptIns.some((o) => o.itemRefId === trk.key);
            return (
              <GlowCard
                key={trk.key}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold">{trk.title}</p>
                    <StatusBadge label={trk.eco} tone="orange" />
                  </div>
                  <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                    {trk.desc}
                  </p>
                </div>
                <OutlineButton
                  disabled={busy}
                  onClick={() =>
                    togglePrefOrLaunch({
                      itemType: "launch_update",
                      itemRefId: trk.key,
                      ecosystemId: trk.eco,
                      category: trk.title,
                      summary: trk.desc,
                    })
                  }
                  className={`text-xs px-3 py-1.5 shrink-0 ${
                    opted ? "border-emerald-500/60 text-emerald-400" : ""
                  }`}
                >
                  {opted ? "Subscribed ✓" : "Notify Me"}
                </OutlineButton>
              </GlowCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
