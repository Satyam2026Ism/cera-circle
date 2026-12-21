"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bookmark,
  Briefcase,
  Calendar,
  Compass,
  LayoutGrid,
  List,
  MapPin,
  Megaphone,
  Monitor,
  ShoppingBag,
  Sparkles,
  Star,
  Train,
  UserCheck,
} from "lucide-react";
import { BrandProviderIcon } from "@/components/brand/BrandVisuals";
import { CeraSignatureEmblem } from "@/components/brand/CeraIcons";
import {
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
  SubScreenHeader,
} from "@/components/ui/Primitives";
import {
  DemoExperienceTile,
  ECO_ICON_MAP,
  ExploreHeroBanner,
  ListingArtThumb,
  MarketingSpaceMap,
} from "./ExploreArtwork";
import type { PreviewTarget } from "./ListingPreviewModal";
import {
  EXPLORE_ECOSYSTEMS,
  MARKETING_SPACE_CATEGORIES,
  type ExploreDemoItem,
} from "@/lib/explore-catalog";
import type { MePayload } from "@/types/cera";

const MARKETING_CAT_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  All: LayoutGrid,
  Hoardings: Megaphone,
  "Digital Billboards": Monitor,
  "Retail Media": ShoppingBag,
  "Transit Media": Train,
  "Event Media": Calendar,
};

export function ExploreDiscoverSection({
  data,
  search,
  selectedEcoId,
  demoHubOpen,
  marketingSpacesMode,
  savedItemRefs,
  onSelectEco,
  onSetDemoHubOpen,
  onSetMarketingSpacesMode,
  onGoToContribute,
  onGoToInterests,
  onToggleSaveDemo,
  onOpenPreview,
  onCreateWorkTaskFromDemo,
  onRegisterRequirementFromDemo,
  onToast,
}: {
  data: MePayload;
  search: string;
  selectedEcoId: string | null;
  demoHubOpen: boolean;
  marketingSpacesMode: boolean;
  savedItemRefs: Set<string>;
  onSelectEco: (ecoId: string | null) => void;
  onSetDemoHubOpen: (open: boolean) => void;
  onSetMarketingSpacesMode: (on: boolean) => void;
  onGoToContribute: (presetEcoId?: string) => void;
  onGoToInterests: (prefill?: {
    category: string;
    location: string;
    summary: string;
    ecosystemId: string;
  }) => void;
  onToggleSaveDemo: (item: ExploreDemoItem) => Promise<void>;
  onOpenPreview: (target: PreviewTarget) => void;
  onCreateWorkTaskFromDemo: (item: ExploreDemoItem) => Promise<void>;
  onRegisterRequirementFromDemo: (item: ExploreDemoItem) => void;
  onToast: (msg: string) => void;
}) {
  const [demoRole, setDemoRole] = useState<"buyer" | "contributor">("buyer");
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});
  const [marketingCat, setMarketingCat] = useState<string>("All");
  const [marketingView, setMarketingView] = useState<"list" | "map">("list");
  const [selectedMapSpace, setSelectedMapSpace] =
    useState<ExploreDemoItem | null>(null);
  const [simModal, setSimModal] = useState<{
    item: ExploreDemoItem;
    actionLabel: string;
  } | null>(null);
  const [selectedTicketTier, setSelectedTicketTier] = useState(0);
  const [simNote, setSimNote] = useState("");
  const [simDone, setSimDone] = useState(false);

  const selectedEco = EXPLORE_ECOSYSTEMS.find((e) => e.id === selectedEcoId);

  // Global cross-ecosystem search results when typing on Screen 01
  const crossEcoSearchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const matches: ExploreDemoItem[] = [];
    for (const eco of EXPLORE_ECOSYSTEMS) {
      for (const item of eco.items) {
        const hay = [
          item.title,
          item.subtitle,
          item.provider,
          item.location,
          item.subCategory,
          ...item.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (hay.includes(q)) {
          matches.push(item);
        }
      }
    }
    return matches.slice(0, 8);
  }, [search]);

  // Filtered items inside selected Ecosystem (Screens 03-12)
  const filteredEcoItems = useMemo(() => {
    if (!selectedEco) return [];
    let list = selectedEco.items;

    if (selectedEco.id === "EX03") {
      if (marketingSpacesMode) {
        list = list.filter((i) => i.isMarketingSpace);
        if (marketingCat !== "All") {
          list = list.filter((i) => i.subCategory === marketingCat);
        }
      } else {
        list = list.filter((i) => !i.isMarketingSpace);
      }
    }

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((item) =>
        [
          item.title,
          item.subtitle,
          item.provider,
          item.location,
          item.subCategory,
          ...item.tags,
        ]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }

    for (const [fKey, fVal] of Object.entries(activeFilters)) {
      if (!fVal) continue;
      list = list.filter((item) => {
        if (fKey === "subCategory") {
          return item.subCategory.toLowerCase().includes(fVal.toLowerCase());
        }
        if (fKey === "city") {
          return (
            item.city.toLowerCase().includes(fVal.toLowerCase()) ||
            item.location.toLowerCase().includes(fVal.toLowerCase())
          );
        }
        if (fKey === "experienceYears") {
          return item.experienceYears === fVal;
        }
        if (fKey === "language") {
          return item.languages?.includes(fVal) || item.tags.includes(fVal);
        }
        if (fKey === "verified") {
          return Boolean(item.verifiedSample);
        }
        if (fKey === "indoorOutdoor") {
          return item.indoorOutdoor === fVal;
        }
        if (fKey === "modeOption") {
          return item.modeOption === fVal;
        }
        if (fKey === "badge") {
          return item.badge === fVal;
        }
        return true;
      });
    }
    return list;
  }, [selectedEco, marketingSpacesMode, marketingCat, search, activeFilters]);

  function openDemoAction(item: ExploreDemoItem, actionLabel: string) {
    setSelectedTicketTier(0);
    setSimNote("");
    setSimDone(false);
    setSimModal({ item, actionLabel });
  }

  // SCREEN 02: Explore Demo Hub
  if (demoHubOpen && !selectedEco) {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Explore Demo"
          subtitle="Try the Explore marketplace with sample experiences."
          onBack={() => onSetDemoHubOpen(false)}
        />

        {/* Warning Notice Pill */}
        <div className="rounded-full border border-[#FF6B00]/50 bg-[#FF6B00]/12 px-4 py-2 flex items-center justify-center gap-2 text-xs font-semibold text-[var(--cera-orange-text)]">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          Demo Mode — Sample Data Only (no live payments, bookings, or enquiries)
        </div>

        {/* Buyer vs Contributor Mode Switcher */}
        <div className="grid grid-cols-2 rounded-full bg-[var(--cera-surface)] p-1 border border-[var(--cera-border)]">
          <button
            type="button"
            onClick={() => setDemoRole("buyer")}
            className={`rounded-full py-2 px-3 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              demoRole === "buyer"
                ? "bg-[var(--cera-surface-elevated)] text-[var(--cera-text)] border border-[#FF6B00]/60 shadow"
                : "text-[var(--cera-text-muted)]"
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
            Buyer (Discover & Engage)
          </button>
          <button
            type="button"
            onClick={() => setDemoRole("contributor")}
            className={`rounded-full py-2 px-3 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              demoRole === "contributor"
                ? "bg-[var(--cera-surface-elevated)] text-[var(--cera-text)] border border-[#FF6B00]/60 shadow"
                : "text-[var(--cera-text-muted)]"
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
            Contributor (List & Offer)
          </button>
        </div>

        {demoRole === "buyer" ? (
          <>
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-[var(--cera-text)]">
                Try These Experiences (Buyer Demo)
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <DemoExperienceTile
                  title="Book an Anchor"
                  subtitle="Find and book professional anchors for your events."
                  tone="amber"
                  kind="anchor"
                  onClick={() => {
                    setActiveFilters({});
                    onSetMarketingSpacesMode(false);
                    onSelectEco("EX01");
                  }}
                />
                <DemoExperienceTile
                  title="Explore Marketing Spaces"
                  subtitle="Discover curated spaces for brand, content and events."
                  tone="indigo"
                  kind="spaces"
                  onClick={() => {
                    setActiveFilters({});
                    onSetMarketingSpacesMode(true);
                    onSelectEco("EX03");
                  }}
                />
                <DemoExperienceTile
                  title="Discover Event Tickets"
                  subtitle="Browse and register for upcoming events and experiences."
                  tone="rose"
                  kind="tickets"
                  onClick={() => {
                    setActiveFilters({});
                    onSelectEco("EX07");
                  }}
                />
                <DemoExperienceTile
                  title="Browse Ideas & Innovation"
                  subtitle="Explore new ideas, solutions and collaboration opportunities."
                  tone="cyan"
                  kind="ideas"
                  onClick={() => {
                    setActiveFilters({});
                    onSelectEco("EX09");
                  }}
                />
              </div>
            </div>

            <GlowCard
              onClick={() => setDemoRole("contributor")}
              className="p-3.5 flex items-center justify-between gap-3 hover:border-[#FF6B00]/60"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/30 flex items-center justify-center text-[var(--cera-orange-text)]">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold">Try the Contributor Demo</p>
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    See how you can list, showcase and manage your offerings on Explore.
                  </p>
                </div>
              </div>
              <span className="text-sm text-[var(--cera-text-muted)]">›</span>
            </GlowCard>
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-bold text-[var(--cera-text)]">
              Try These Contributor Journeys (Sample Flows)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                {
                  ecoId: "EX01",
                  title: "List My Skills / Talent",
                  desc: "Reuse your Me identity, add skills & languages, preview privately.",
                },
                {
                  ecoId: "EX03",
                  title: "List Marketing Space",
                  desc: "Add dimensions, capacity, city & media photos for hoardings or venues.",
                },
                {
                  ecoId: "EX09",
                  title: "Submit Confidential Idea",
                  desc: "Pick Teaser Only or Confidential protection & desired deal model.",
                },
                {
                  ecoId: "EX02",
                  title: "Register Business Services",
                  desc: "Publish agency packages on behalf of an active Business Identity.",
                },
              ].map((c) => (
                <GlowCard
                  key={c.title}
                  onClick={() => onGoToContribute(c.ecoId)}
                  className="p-3.5 space-y-1 hover:border-[#FF6B00]/60"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold">{c.title}</p>
                    <StatusBadge label={c.ecoId} tone="orange" />
                  </div>
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    {c.desc}
                  </p>
                </GlowCard>
              ))}
            </div>
          </div>
        )}

        {/* Quick access to all 9 ecosystems from Demo */}
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cera-text-muted)]">
            Jump to Any Ecosystem Demo
          </p>
          <div className="flex flex-wrap gap-1.5">
            {EXPLORE_ECOSYSTEMS.map((eco) => (
              <button
                key={eco.id}
                type="button"
                onClick={() => {
                  setActiveFilters({});
                  onSetMarketingSpacesMode(false);
                  onSelectEco(eco.id);
                }}
                className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-surface)] hover:border-[#FF6B00]/60 px-3 py-1 text-[11px] font-medium cursor-pointer"
              >
                {eco.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <OrangeButton
            onClick={() => onGoToContribute()}
            className="w-full py-2.5 text-xs"
          >
            Register Your Offering →
          </OrangeButton>
          <OutlineButton
            glow
            onClick={() => onGoToInterests()}
            className="w-full py-2.5 text-xs"
          >
            Register Your Interest →
          </OutlineButton>
        </div>
      </div>
    );
  }

  // SCREENS 03–12: Specific Ecosystem View (+ Screen 06 Marketing Spaces)
  if (selectedEco) {
    const isMarketingView = selectedEco.id === "EX03" && marketingSpacesMode;
    const screenTitle = isMarketingView ? "Marketing Spaces" : selectedEco.name;
    const screenSubtitle = isMarketingView
      ? "Discover high-impact marketing spaces across outdoor, digital, retail, transit and event formats."
      : selectedEco.scope;

    return (
      <div className="space-y-3.5">
        <SubScreenHeader
          title={screenTitle}
          subtitle={screenSubtitle}
          onBack={() => {
            setActiveFilters({});
            if (isMarketingView) {
              onSetMarketingSpacesMode(false);
            } else {
              onSelectEco(null);
            }
          }}
          rightSlot={
            <StatusBadge
              label={isMarketingView ? "EX03 • Media" : selectedEco.id}
              tone="orange"
            />
          }
        />

        {/* EX03 Toggle between Spaces & Experiences (05) vs Marketing Spaces (06) */}
        {selectedEco.id === "EX03" && (
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex rounded-full bg-[var(--cera-surface)] p-1 border border-[var(--cera-border)]">
              <button
                type="button"
                onClick={() => {
                  onSetMarketingSpacesMode(false);
                  setActiveFilters({});
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                  !marketingSpacesMode
                    ? "bg-[#FF6B00] text-white"
                    : "text-[var(--cera-text-muted)]"
                }`}
              >
                Venues & Studios
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetMarketingSpacesMode(true);
                  setActiveFilters({});
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                  marketingSpacesMode
                    ? "bg-[#FF6B00] text-white"
                    : "text-[var(--cera-text-muted)]"
                }`}
              >
                Marketing Spaces
              </button>
            </div>

            {marketingSpacesMode && (
              <div className="inline-flex rounded-full bg-[var(--cera-surface)] p-1 border border-[var(--cera-border)]">
                <button
                  type="button"
                  onClick={() => setMarketingView("map")}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    marketingView === "map"
                      ? "bg-[#FF6B00] text-white"
                      : "text-[var(--cera-text-muted)]"
                  }`}
                >
                  <MapPin className="w-3 h-3" /> Map
                </button>
                <button
                  type="button"
                  onClick={() => setMarketingView("list")}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    marketingView === "list"
                      ? "bg-[#FF6B00] text-white"
                      : "text-[var(--cera-text-muted)]"
                  }`}
                >
                  <List className="w-3 h-3" /> List
                </button>
              </div>
            )}
          </div>
        )}

        {/* Screen 06: Marketing Spaces 5 Category Icon Tiles */}
        {isMarketingView ? (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {MARKETING_SPACE_CATEGORIES.map((cat) => {
              const CatIcon = MARKETING_CAT_ICONS[cat.id] || LayoutGrid;
              const active = marketingCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setMarketingCat(cat.id)}
                  className={`rounded-xl border px-3 py-2 text-[11px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                    active
                      ? "border-[#FF6B00] bg-[#FF6B00]/16 text-[var(--cera-orange-text)] shadow-[0_0_12px_rgba(255,107,0,0.22)]"
                      : "border-[var(--cera-border)] bg-[var(--cera-surface)] text-[var(--cera-text-muted)] hover:border-[#FF6B00]/45"
                  }`}
                >
                  <CatIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          /* Filter Pills matching Screens 03–12 */
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedEco.filterGroups.map((fg) => (
              <select
                key={fg.key}
                value={activeFilters[fg.key] || ""}
                onChange={(e) =>
                  setActiveFilters((prev) => ({
                    ...prev,
                    [fg.key]: e.target.value,
                  }))
                }
                aria-label={fg.label}
                className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-surface)] px-3 py-1 text-[11px] font-medium text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
              >
                <option value="">{fg.label}: All</option>
                {fg.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ))}
            {Object.values(activeFilters).some(Boolean) && (
              <button
                type="button"
                onClick={() => setActiveFilters({})}
                className="text-[11px] font-semibold text-[var(--cera-orange-text)] hover:underline px-2 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        )}

        {/* Screen 08 (EX05): Connected & Executable Workspace Tools Bridge */}
        {selectedEco.id === "EX05" && (
          <GlowCard glow className="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <p className="text-xs font-bold">
                  Connected & Executable Workspace Tools
                </p>
                <p className="text-[11px] text-[var(--cera-text-muted)]">
                  Live workspace integrations from Me are strictly separated from external SaaS listings below.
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
                      <div className="flex items-center gap-2">
                        <BrandProviderIcon provider={cat.providerKey} size={22} />
                        <p className="text-xs font-bold truncate">{cat.name}</p>
                      </div>
                      <p className="text-[10px] text-[var(--cera-text-muted)] truncate">
                        {conn?.status === "connected" && conn.accountLabel
                          ? conn.accountLabel
                          : cat.categoryLabel}
                      </p>
                    </div>
                    <Link
                      href={executable ? "/work" : "/me?section=integrations"}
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

        {/* Map View for Marketing Spaces */}
        {isMarketingView && marketingView === "map" && (
          <MarketingSpaceMap
            spaces={filteredEcoItems}
            selectedId={selectedMapSpace?.id || null}
            onSelect={(sp) => setSelectedMapSpace(sp)}
          />
        )}

        {/* Ecosystem Item Cards */}
        <div className="space-y-2.5">
          {filteredEcoItems.length === 0 ? (
            <GlowCard className="p-6 text-center space-y-2">
              <p className="text-xs font-bold">
                No matching items for your current filters
              </p>
              <OutlineButton
                onClick={() => {
                  setActiveFilters({});
                  setMarketingCat("All");
                }}
                className="text-xs"
              >
                Clear Filters
              </OutlineButton>
            </GlowCard>
          ) : (
            filteredEcoItems.map((item) => {
              const saved = savedItemRefs.has(item.id);
              const showPlayOverlay =
                item.ecosystemId === "EX06" || item.ecosystemId === "EX07";
              const highlightedOnMap =
                isMarketingView && selectedMapSpace?.id === item.id;
              return (
                <GlowCard
                  key={item.id}
                  glow={highlightedOnMap}
                  className="p-3.5 sm:p-4 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <ListingArtThumb
                      ecosystemId={item.ecosystemId}
                      itemId={item.id}
                      title={item.title}
                      artTone={item.artTone}
                      showPreviewPill={showPlayOverlay}
                      onPreviewClick={() =>
                        onOpenPreview({ kind: "demo", demoItem: item })
                      }
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-sm font-bold truncate">
                              {item.title}
                            </p>
                            {item.verifiedSample && (
                              <StatusBadge
                                label="Demo Verified"
                                tone="amber"
                              />
                            )}
                            {item.badge && !item.verifiedSample && (
                              <StatusBadge
                                label={item.badge}
                                tone={
                                  item.availabilityLabel === "Limited Slots"
                                    ? "amber"
                                    : "orange"
                                }
                              />
                            )}
                          </div>
                          <p className="text-xs text-[var(--cera-text-muted)] mt-0.5">
                            {item.subtitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleSaveDemo(item)}
                          aria-label={saved ? "Remove from saved" : "Save item"}
                          className="p-1.5 rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] hover:border-[#FF6B00]/60 cursor-pointer shrink-0"
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${
                              saved
                                ? "fill-[#FF6B00] text-[#FF6B00]"
                                : "text-[var(--cera-text-muted)]"
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex items-center gap-3 mt-1.5 text-[11px] text-[var(--cera-text-subtle)] flex-wrap">
                        {item.rating && (
                          <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                            <Star className="w-3 h-3 fill-current" />{" "}
                            {item.rating}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {item.location}
                        </span>
                        {item.dimensions && <span>{item.dimensions}</span>}
                        <span className="font-semibold text-[var(--cera-orange-text)]">
                          {item.priceLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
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

                    <div className="flex items-center gap-2 ml-auto">
                      {item.secondaryCta && (
                        <OutlineButton
                          glow
                          onClick={() =>
                            onOpenPreview({ kind: "demo", demoItem: item })
                          }
                          className="px-3 py-1.5 text-[11px]"
                        >
                          {item.secondaryCta}
                        </OutlineButton>
                      )}
                      <OrangeButton
                        onClick={() => openDemoAction(item, item.ctaLabel)}
                        className="px-3.5 py-1.5 text-[11px] shrink-0"
                      >
                        {item.ctaLabel} →
                      </OrangeButton>
                    </div>
                  </div>
                </GlowCard>
              );
            })
          )}
        </div>

        {/* Bottom Contextual CTA to Contribute */}
        <GlowCard className="p-3.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold">
              Have an offering for {screenTitle}?
            </p>
            <p className="text-[11px] text-[var(--cera-text-muted)]">
              Prepare your listing privately in Phase 1.
            </p>
          </div>
          <OutlineButton
            glow
            onClick={() => onGoToContribute(selectedEco.id)}
            className="text-xs px-3 py-1.5 shrink-0"
          >
            + Contribute
          </OutlineButton>
        </GlowCard>

        {/* Demo Action Simulator Modal */}
        <ModalSheet
          open={Boolean(simModal)}
          onClose={() => setSimModal(null)}
          title={simModal?.item.title || "Demo Simulation"}
          subtitle="Demo Mode — Sample Data Only (no live messages, bookings or payments)"
        >
          {simModal && (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-[#FF6B00]/35 bg-[#FF6B00]/10 p-3 space-y-1">
                <p className="font-bold text-[var(--cera-text)]">
                  Simulated Action:{" "}
                  <span className="text-[var(--cera-orange-text)]">
                    {simModal.actionLabel}
                  </span>
                </p>
                <p className="text-[var(--cera-text-muted)]">
                  Provider: {simModal.item.provider} • {simModal.item.priceLabel}
                </p>
              </div>

              {/* Ticket category selector when EX07 Bookings & Tickets */}
              {simModal.item.ticketTiers &&
                simModal.item.ticketTiers.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="font-semibold text-[var(--cera-text)]">
                      Select Demo Ticket Tier:
                    </p>
                    {simModal.item.ticketTiers.map((tier, idx) => (
                      <button
                        key={tier.name}
                        type="button"
                        onClick={() => setSelectedTicketTier(idx)}
                        className={`w-full rounded-xl border p-2.5 text-left flex items-center justify-between gap-2 cursor-pointer ${
                          selectedTicketTier === idx
                            ? "border-[#FF6B00] bg-[#FF6B00]/15"
                            : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)]"
                        }`}
                      >
                        <div>
                          <p className="font-bold">{tier.name}</p>
                          <p className="text-[11px] text-[var(--cera-text-muted)]">
                            {tier.perks}
                          </p>
                        </div>
                        <span className="font-bold text-[var(--cera-orange-text)]">
                          {tier.price}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

              {!simDone ? (
                <>
                  <textarea
                    rows={2}
                    value={simNote}
                    onChange={(e) => setSimNote(e.target.value)}
                    placeholder="Optional brief, date, or quantity note for this simulation..."
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                  />
                  <OrangeButton
                    onClick={() => {
                      setSimDone(true);
                      onToast(
                        `Simulated "${simModal.actionLabel}" completed (Demo Mode)`
                      );
                    }}
                    className="w-full text-xs"
                  >
                    Simulate {simModal.actionLabel}
                  </OrangeButton>
                </>
              ) : (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 space-y-2">
                  <p className="font-bold text-emerald-400">
                    Demo Simulation Completed
                  </p>
                  <p className="text-[var(--cera-text-muted)]">
                    No real payment, booking, or external notification was sent.
                    Want to save this need for real or track it as a task?
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <OutlineButton
                      onClick={async () => {
                        await onCreateWorkTaskFromDemo(simModal.item);
                        setSimModal(null);
                      }}
                      className="text-[11px] py-1.5"
                    >
                      Save Sourcing Task in Work
                    </OutlineButton>
                    <OrangeButton
                      onClick={() => {
                        const target = simModal.item;
                        setSimModal(null);
                        onRegisterRequirementFromDemo(target);
                      }}
                      className="text-[11px] py-1.5"
                    >
                      Register Real Requirement →
                    </OrangeButton>
                  </div>
                </div>
              )}
            </div>
          )}
        </ModalSheet>
      </div>
    );
  }

  // SCREEN 01: Explore Landing
  return (
    <div className="space-y-4">
      {search.trim() && crossEcoSearchResults.length > 0 && (
        <GlowCard glow className="p-3.5 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cera-orange-text)]">
            Quick Search Matches ({crossEcoSearchResults.length})
          </p>
          <div className="space-y-1.5">
            {crossEcoSearchResults.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenPreview({ kind: "demo", demoItem: item })}
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] hover:border-[#FF6B00]/60 px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{item.title}</p>
                  <p className="text-[10px] text-[var(--cera-text-muted)] truncate">
                    {item.ecosystemId} • {item.subtitle} • {item.location}
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[var(--cera-orange-text)] shrink-0">
                  Preview ›
                </span>
              </button>
            ))}
          </div>
        </GlowCard>
      )}

      <ExploreHeroBanner
        onEnterDemo={() => {
          onSelectEco(null);
          onSetDemoHubOpen(true);
        }}
      />

      {/* 9 Ecosystem Tiles (3x3 Grid matching Screen 01) */}
      <div className="grid grid-cols-3 gap-2.5">
        {EXPLORE_ECOSYSTEMS.filter((eco) =>
          search.trim()
            ? eco.name.toLowerCase().includes(search.toLowerCase()) ||
              eco.scope.toLowerCase().includes(search.toLowerCase())
            : true
        ).map((eco) => {
          const Icon = ECO_ICON_MAP[eco.id] || Compass;
          return (
            <GlowCard
              key={eco.id}
              onClick={() => {
                setActiveFilters({});
                onSetMarketingSpacesMode(false);
                onSelectEco(eco.id);
              }}
              className="p-3 sm:p-3.5 text-center flex flex-col items-center justify-center gap-2 hover:border-[#FF6B00]/60 min-h-[104px]"
            >
              <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/30 flex items-center justify-center text-[var(--cera-orange-text)]">
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-bold leading-tight">{eco.name}</p>
            </GlowCard>
          );
        })}
      </div>

      {/* Contribute + Register Your Interest Banner matching Screen 01 */}
      <GlowCard className="p-4 space-y-3">
        <button
          type="button"
          onClick={() => onGoToContribute()}
          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer group"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FF6B00]/12 border border-[#FF6B00]/45 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(255,107,0,0.22)]">
              <CeraSignatureEmblem size={30} glow />
            </div>
            <div>
              <p className="text-sm font-bold group-hover:text-[var(--cera-orange-text)] transition-colors">
                Contribute to Explore
              </p>
              <p className="text-xs text-[var(--cera-text-muted)]">
                Showcase what you offer to the CERA community.
              </p>
            </div>
          </div>
          <span className="text-base text-[var(--cera-text-muted)]">›</span>
        </button>

        <OutlineButton
          glow
          onClick={() => onGoToInterests()}
          className="w-full py-2 text-xs"
        >
          Register Your Interest →
        </OutlineButton>
      </GlowCard>
    </div>
  );
}
