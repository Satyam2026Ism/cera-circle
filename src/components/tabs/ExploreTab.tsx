"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Building2,
  Compass,
  Lightbulb,
  MapPin,
  Package,
  Search,
  Sparkles,
  Ticket,
  Users,
  Wrench,
  BookOpen,
} from "lucide-react";
import {
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  ProgressBar,
  StatusBadge,
  ToastBanner,
} from "@/components/ui/Primitives";
import { MePayload } from "@/types/cera";
import { EXPLORE_ECOSYSTEMS } from "@/lib/constants";

const ECO_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  EX01: Users,
  EX02: Building2,
  EX03: MapPin,
  EX04: Package,
  EX05: Wrench,
  EX06: BookOpen,
  EX07: Ticket,
  EX08: Briefcase,
  EX09: Lightbulb,
};

export function ExploreTab({
  data,
  onRefresh,
}: {
  data: MePayload;
  onRefresh: () => Promise<void>;
}) {
  const [subTab, setSubTab] = useState<
    "discover" | "contribute" | "listings" | "interests"
  >("discover");
  const [selectedEcoId, setSelectedEcoId] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(true);
  const [search, setSearch] = useState("");
  const [demoActionItem, setDemoActionItem] = useState<{
    title: string;
    ctaLabel: string;
    provider: string;
  } | null>(null);

  // Contribute Form State
  const [contribEco, setContribEco] = useState("EX01");
  const [contribTitle, setContribTitle] = useState("");
  const [contribCategory, setContribCategory] = useState("Services");
  const [contribSummary, setContribSummary] = useState("");
  const [contribPrice, setContribPrice] = useState("On Request");
  const [contribArea, setContribArea] = useState("India");
  const [contribVis, setContribVis] = useState<
    "public" | "teaser" | "confidential" | "private"
  >("public");

  // Interests / Future Requirement Form
  const [intCat, setIntCat] = useState("Spaces & Experiences");
  const [intLoc, setIntLoc] = useState("");
  const [intBudget, setIntBudget] = useState("");
  const [intTimeline, setIntTimeline] = useState("");
  const [intSummary, setIntSummary] = useState("");

  const [toast, setToast] = useState<string | null>(null);

  const selectedEco = EXPLORE_ECOSYSTEMS.find((e) => e.id === selectedEcoId);

  async function submitListingDraft(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_listing_draft",
        ecosystemId: contribEco,
        title: contribTitle,
        category: contribCategory,
        summary: contribSummary,
        pricingLabel: contribPrice,
        serviceArea: contribArea,
        visibility: contribVis,
      }),
    });
    if (res.ok) {
      setContribTitle("");
      setContribSummary("");
      setSubTab("listings");
      await onRefresh();
      setToast("Listing submitted to My Listings (Phase 1 Under Review)");
    }
  }

  async function submitRequirement(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_interest",
        itemType: "requirement",
        ecosystemId: "EX08",
        category: intCat,
        location: intLoc,
        budgetRange: intBudget,
        timeline: intTimeline,
        summary: intSummary,
      }),
    });
    if (res.ok) {
      setIntSummary("");
      setIntLoc("");
      await onRefresh();
      setToast("Future requirement saved (no live commitment in Phase 1)");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">Explore</h1>
          <p className="text-xs text-[var(--cera-text-muted)]">
            Discover, connect and create value across 9 CERA ecosystems.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDemoMode(!demoMode)}
          className="cursor-pointer"
        >
          <StatusBadge
            label={demoMode ? "Demo Mode • Sample Data" : "Live Drafts"}
            tone={demoMode ? "amber" : "green"}
          />
        </button>
      </div>

      {/* Contextual Search */}
      <div className="flex items-center gap-2 rounded-full border border-[var(--cera-border)] bg-[var(--cera-surface)] px-4 py-2">
        <Search className="w-4 h-4 text-[var(--cera-text-muted)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search people, services, products, ideas and more..."
          className="w-full bg-transparent text-xs sm:text-sm text-[var(--cera-text)] outline-none"
        />
      </div>

      {/* 4 Internal Sections (CC-L03 §03): Discover | Contribute | My Listings | Interests */}
      <div className="grid grid-cols-4 rounded-full bg-[var(--cera-surface)] p-1 border border-[var(--cera-border)]">
        {(
          [
            { id: "discover", label: "Discover" },
            { id: "contribute", label: "Contribute" },
            { id: "listings", label: "My Listings" },
            { id: "interests", label: "Interests" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setSubTab(tab.id);
              setSelectedEcoId(null);
            }}
            className={`rounded-full py-1.5 text-[11px] font-semibold cursor-pointer transition-all ${
              subTab === tab.id
                ? "bg-[#FF6B00] text-white"
                : "text-[var(--cera-text-muted)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === "discover" && !selectedEco && (
        <>
          <GlowCard glow className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold">Experience Explore Demo</p>
              <p className="text-xs text-[var(--cera-text-muted)]">
                Sample interactive marketplace across all 9 ecosystems — no live
                transactions.
              </p>
            </div>
            <OrangeButton
              onClick={() => setSelectedEcoId("EX01")}
              className="px-3.5 py-1.5 text-xs shrink-0"
            >
              Enter Demo
            </OrangeButton>
          </GlowCard>

          {/* 9 Ecosystem Tiles (EX01–EX09) */}
          <div className="grid grid-cols-3 gap-2.5">
            {EXPLORE_ECOSYSTEMS.filter((eco) =>
              search.trim()
                ? eco.name.toLowerCase().includes(search.toLowerCase()) ||
                  eco.scope.toLowerCase().includes(search.toLowerCase())
                : true
            ).map((eco) => {
              const Icon = ECO_ICONS[eco.id] || Compass;
              return (
                <GlowCard
                  key={eco.id}
                  onClick={() => setSelectedEcoId(eco.id)}
                  className="p-3.5 text-center flex flex-col items-center justify-center gap-2 hover:border-[#FF6B00]/60 min-h-[104px]"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/30 flex items-center justify-center text-[var(--cera-orange-text)]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <p className="text-[11px] font-bold leading-tight">
                    {eco.name}
                  </p>
                </GlowCard>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <OrangeButton
              onClick={() => setSubTab("contribute")}
              className="w-full py-2.5 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5" /> Contribute to Explore
            </OrangeButton>
            <OutlineButton
              onClick={() => setSubTab("interests")}
              className="w-full py-2.5 text-xs"
            >
              Register Your Interest →
            </OutlineButton>
          </div>
        </>
      )}

      {subTab === "discover" && selectedEco && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold text-[var(--cera-orange-text)]">
                {selectedEco.id} • {selectedEco.demoScenario}
              </p>
              <h2 className="text-lg font-bold">{selectedEco.name}</h2>
            </div>
            <OutlineButton
              onClick={() => setSelectedEcoId(null)}
              className="text-xs px-3 py-1.5"
            >
              All 9 Ecosystems
            </OutlineButton>
          </div>

          {selectedEco.id === "EX05" && (
            <GlowCard glow className="p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <p className="text-xs font-bold">
                    Connected & Executable Workspace Tools
                  </p>
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    Distinguishes live connected CERA connectors from external SaaS listings.
                  </p>
                </div>
                <Link
                  href="/me?section=integrations"
                  className="text-xs font-bold text-[var(--cera-orange-text)] hover:underline"
                >
                  Manage in Me →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {data.integrations.catalog.map((cat) => {
                  const conn = data.integrations.connections.find(
                    (c) => c.providerKey === cat.providerKey
                  );
                  const executable =
                    conn?.status === "connected" ||
                    cat.authMode === "local_export";
                  return (
                    <div
                      key={cat.providerKey}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{cat.name}</p>
                        <p className="text-[10px] text-[var(--cera-text-muted)] truncate">
                          {conn?.status === "connected" && conn.accountLabel
                            ? conn.accountLabel
                            : cat.categoryLabel}
                        </p>
                      </div>
                      <Link
                        href={
                          executable
                            ? "/work"
                            : "/me?section=integrations"
                        }
                      >
                        <StatusBadge
                          label={
                            executable
                              ? "Connected & Executable"
                              : "View External"
                          }
                          tone={executable ? "green" : "neutral"}
                        />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </GlowCard>
          )}

          <div className="space-y-2.5">
            {selectedEco.items.map((item) => (
              <GlowCard key={item.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold">{item.title}</p>
                      {item.badge && (
                        <StatusBadge label={item.badge} tone="orange" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--cera-text-muted)] mt-0.5">
                      {item.subtitle}
                    </p>
                    <p className="text-[11px] text-[var(--cera-text-subtle)] mt-0.5">
                      {item.location} • {item.priceLabel}
                      {item.rating ? ` • ★ ${item.rating}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {item.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-2.5 py-0.5 text-[10px]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <OrangeButton
                    onClick={() =>
                      setDemoActionItem({
                        title: item.title,
                        ctaLabel: item.ctaLabel,
                        provider: item.provider,
                      })
                    }
                    className="px-3.5 py-1.5 text-xs shrink-0"
                  >
                    {item.ctaLabel} →
                  </OrangeButton>
                </div>
              </GlowCard>
            ))}
          </div>
        </div>
      )}

      {subTab === "contribute" && (
        <form onSubmit={submitListingDraft} className="space-y-3">
          <GlowCard glow className="p-4 space-y-3">
            <div>
              <p className="text-sm font-bold">Contribute to Explore</p>
              <p className="text-xs text-[var(--cera-text-muted)]">
                Reuses your active{" "}
                <strong className="text-[var(--cera-orange-text)]">
                  {data.activeContext.type === "business"
                    ? "Business Identity"
                    : "Personal Identity"}
                </strong>{" "}
                from Me. Phase 1 private registration & preview.
              </p>
            </div>

            <select
              value={contribEco}
              onChange={(e) => setContribEco(e.target.value)}
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-xs text-[var(--cera-text)] outline-none"
            >
              {EXPLORE_ECOSYSTEMS.map((eco) => (
                <option key={eco.id} value={eco.id}>
                  {eco.id} — {eco.name}
                </option>
              ))}
            </select>

            <input
              required
              value={contribTitle}
              onChange={(e) => setContribTitle(e.target.value)}
              placeholder="Offering / Idea Title"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                value={contribCategory}
                onChange={(e) => setContribCategory(e.target.value)}
                placeholder="Category"
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
              <input
                value={contribPrice}
                onChange={(e) => setContribPrice(e.target.value)}
                placeholder="Indicative Pricing"
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
            </div>

            <input
              value={contribArea}
              onChange={(e) => setContribArea(e.target.value)}
              placeholder="Service Area / Location"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            />

            <textarea
              rows={3}
              value={contribSummary}
              onChange={(e) => setContribSummary(e.target.value)}
              placeholder="Describe capabilities, specifications, or idea teaser..."
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />

            {contribEco === "EX09" && (
              <div className="space-y-1">
                <p className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                  Idea Disclosure Visibility
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {(["public", "teaser", "confidential", "private"] as const).map(
                    (v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setContribVis(v)}
                        className={`rounded-lg py-1.5 text-[11px] capitalize border cursor-pointer ${
                          contribVis === v
                            ? "bg-[#FF6B00] border-[#FF8C24] text-white"
                            : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-text-muted)]"
                        }`}
                      >
                        {v}
                      </button>
                    )
                  )}
                </div>
              </div>
            )}

            <OrangeButton type="submit" className="w-full">
              Submit Offering for Review
            </OrangeButton>
          </GlowCard>
        </form>
      )}

      {subTab === "listings" && (
        <div className="space-y-3">
          {data.workspace.listings.length === 0 ? (
            <GlowCard className="p-6 text-center space-y-2">
              <p className="text-sm font-semibold">No listings yet</p>
              <p className="text-xs text-[var(--cera-text-muted)]">
                Contribute an offering or idea to track review & activation
                progress.
              </p>
              <OrangeButton
                onClick={() => setSubTab("contribute")}
                className="text-xs"
              >
                + Add Listing
              </OrangeButton>
            </GlowCard>
          ) : (
            data.workspace.listings.map((l) => (
              <GlowCard key={l.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-bold">{l.title}</p>
                    <p className="text-xs text-[var(--cera-text-muted)]">
                      {l.ecosystemId} • {l.category} • {l.serviceArea}
                    </p>
                  </div>
                  <StatusBadge label={l.status.replace(/_/g, " ")} tone="amber" />
                </div>
                <ProgressBar value={l.completenessPercent} label="Completeness" />
              </GlowCard>
            ))
          )}
        </div>
      )}

      {subTab === "interests" && (
        <div className="space-y-4">
          <form onSubmit={submitRequirement} className="space-y-3">
            <GlowCard glow className="p-4 space-y-3">
              <p className="text-sm font-bold">Capture Future Requirements</p>
              <p className="text-xs text-[var(--cera-text-muted)]">
                Consent-based requirement capture (not a live enquiry or
                commercial commitment in Phase 1).
              </p>
              <select
                value={intCat}
                onChange={(e) => setIntCat(e.target.value)}
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
              >
                {EXPLORE_ECOSYSTEMS.map((eco) => (
                  <option key={eco.id} value={eco.name}>
                    {eco.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={intLoc}
                  onChange={(e) => setIntLoc(e.target.value)}
                  placeholder="City / Location"
                  className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                />
                <input
                  value={intBudget}
                  onChange={(e) => setIntBudget(e.target.value)}
                  placeholder="Budget range"
                  className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                />
                <input
                  value={intTimeline}
                  onChange={(e) => setIntTimeline(e.target.value)}
                  placeholder="Timeline"
                  className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                />
              </div>
              <textarea
                required
                rows={2}
                value={intSummary}
                onChange={(e) => setIntSummary(e.target.value)}
                placeholder="Describe upcoming space, service, or product requirement..."
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
              <OrangeButton type="submit" className="w-full">
                Submit Requirement
              </OrangeButton>
            </GlowCard>
          </form>

          {data.workspace.interests.length > 0 && (
            <div className="space-y-2">
              {data.workspace.interests.map((item) => (
                <GlowCard key={item.id} className="p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold">{item.category}</p>
                    <StatusBadge label={item.status} tone="green" />
                  </div>
                  <p className="text-xs text-[var(--cera-text-muted)] mt-1">
                    {item.summary}
                  </p>
                </GlowCard>
              ))}
            </div>
          )}
        </div>
      )}

      <ModalSheet
        open={Boolean(demoActionItem)}
        onClose={() => setDemoActionItem(null)}
        title={demoActionItem?.title || "Demo Simulation"}
        subtitle="Demo Mode — Sample Data Only (no live messages, bookings or payments)"
      >
        {demoActionItem && (
          <div className="space-y-3 text-xs text-[var(--cera-text-muted)]">
            <p>
              Simulated action: <strong className="text-[var(--cera-orange-text)]">{demoActionItem.ctaLabel}</strong> with{" "}
              <strong className="text-[var(--cera-text)]">{demoActionItem.provider}</strong>.
            </p>
            <p>
              In Phase 2, this creates a tracked enquiry linked directly to your
              Work task without exposing internal company budgets.
            </p>
            <OrangeButton
              onClick={() => {
                setDemoActionItem(null);
                setToast(`Simulated "${demoActionItem.ctaLabel}" completed`);
              }}
              className="w-full"
            >
              Simulate Step
            </OrangeButton>
          </div>
        )}
      </ModalSheet>

      <ToastBanner message={toast} onClear={() => setToast(null)} />
    </div>
  );
}
