"use client";

import React from "react";
import {
  BookOpen,
  Briefcase,
  Building2,
  Compass,
  Lightbulb,
  MapPin,
  Mic,
  Package,
  Play,
  Sparkles,
  Ticket,
  Users,
  Wrench,
} from "lucide-react";
import type { ExploreDemoItem } from "@/lib/explore-catalog";

export const ECO_ICON_MAP: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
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

const TONE_GRADIENTS: Record<string, string> = {
  amber:
    "from-[#FF6B00]/35 via-[#FFB020]/15 to-[#0D1017] border-[#FF6B00]/35 text-[#FF9A4D]",
  indigo:
    "from-indigo-500/35 via-purple-500/15 to-[#0D1017] border-indigo-400/30 text-indigo-300",
  emerald:
    "from-emerald-500/30 via-teal-500/15 to-[#0D1017] border-emerald-400/30 text-emerald-300",
  rose: "from-rose-500/35 via-orange-500/15 to-[#0D1017] border-rose-400/30 text-rose-300",
  cyan: "from-cyan-500/30 via-sky-500/15 to-[#0D1017] border-cyan-400/30 text-cyan-300",
  slate:
    "from-zinc-500/30 via-slate-600/15 to-[#0D1017] border-zinc-400/30 text-zinc-200",
};

export function ExploreHeroBanner({ onEnterDemo }: { onEnterDemo: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#FF6B00]/40 bg-gradient-to-br from-[#2B1726] via-[#1B1222] to-[#0B0C11] p-4 sm:p-5 shadow-[0_0_28px_rgba(255,107,0,0.18)]">
      {/* Atmospheric skyline glow inspired by PDF Screen 01 */}
      <div className="pointer-events-none absolute -top-10 -right-8 h-40 w-40 rounded-full bg-[#FF6B00]/35 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-14 bg-gradient-to-t from-black/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-4 top-2 flex justify-between opacity-20 text-[#FF9A4D]">
        <Compass className="w-12 h-12" />
        <Sparkles className="w-10 h-10" />
      </div>

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FF6B00]/20 border border-[#FF6B00]/45 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FF9A4D]">
            9 Ecosystems • Interactive Preview
          </span>
          <h2 className="text-lg font-extrabold text-white tracking-tight">
            Experience Explore
          </h2>
          <p className="text-xs text-zinc-300 max-w-sm leading-relaxed">
            A connected ecosystem of people, services, spaces and opportunities.
          </p>
        </div>

        <button
          type="button"
          onClick={onEnterDemo}
          className="cera-btn-orange inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shrink-0 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" /> Enter Demo
        </button>
      </div>
    </div>
  );
}

export function RequirementsHeroBanner({
  onAddClick,
}: {
  onAddClick: () => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#FF6B00]/35 bg-gradient-to-r from-[#2D1A2B] via-[#1C1427] to-[#0E1118] p-4 shadow-[0_0_22px_rgba(255,107,0,0.14)]">
      <div className="pointer-events-none absolute -top-8 right-6 h-28 w-28 rounded-full bg-[#FF8C24]/30 blur-2xl" />
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-white">
            Capture Your Future Requirements
          </p>
          <p className="text-[11px] text-zinc-300 mt-0.5 leading-relaxed max-w-md">
            Share your upcoming space, product or service needs and get relevant
            launch updates without live commitments.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddClick}
          className="cera-btn-orange inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-white shrink-0 cursor-pointer"
        >
          <Play className="w-3 h-3 fill-current" /> Add Requirement
        </button>
      </div>
    </div>
  );
}

export function ListingArtThumb({
  ecosystemId,
  title,
  artTone = "amber",
  showPreviewPill = false,
  onPreviewClick,
  size = "md",
}: {
  ecosystemId: string;
  title: string;
  artTone?: string;
  showPreviewPill?: boolean;
  onPreviewClick?: () => void;
  size?: "sm" | "md";
}) {
  const Icon = ECO_ICON_MAP[ecosystemId] || Compass;
  const toneClass = TONE_GRADIENTS[artTone] || TONE_GRADIENTS.amber;
  const initials = title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");

  return (
    <div
      onClick={onPreviewClick}
      className={`relative shrink-0 rounded-xl border bg-gradient-to-br ${toneClass} flex flex-col items-center justify-center overflow-hidden select-none ${
        size === "sm" ? "w-14 h-14" : "w-20 h-20 sm:w-22 sm:h-22"
      } ${onPreviewClick ? "cursor-pointer hover:opacity-95" : ""}`}
    >
      <Icon className={size === "sm" ? "w-5 h-5 opacity-90" : "w-6 h-6 opacity-90"} />
      <span className="mt-1 text-[10px] font-extrabold tracking-wider text-white/90">
        {initials}
      </span>
      {showPreviewPill && (
        <span className="absolute bottom-1 inset-x-1 rounded-full bg-black/75 border border-white/15 py-0.5 text-[9px] font-semibold text-white flex items-center justify-center gap-0.5">
          <Play className="w-2.5 h-2.5 fill-current" /> Preview
        </span>
      )}
    </div>
  );
}

export function DemoExperienceTile({
  title,
  subtitle,
  tone,
  kind,
  onClick,
}: {
  title: string;
  subtitle: string;
  tone: "amber" | "indigo" | "rose" | "cyan";
  kind: "anchor" | "spaces" | "tickets" | "ideas";
  onClick: () => void;
}) {
  const bgMap = {
    amber: "from-[#351B0B] via-[#1B120C] to-[#0C0D12]",
    indigo: "from-[#221A40] via-[#161329] to-[#0C0D12]",
    rose: "from-[#3A1624] via-[#1D1119] to-[#0C0D12]",
    cyan: "from-[#122D38] via-[#101C24] to-[#0C0D12]",
  };
  const Icon =
    kind === "anchor"
      ? Mic
      : kind === "spaces"
      ? Building2
      : kind === "tickets"
      ? Ticket
      : Lightbulb;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative overflow-hidden rounded-2xl border border-[#FF6B00]/30 hover:border-[#FF6B00] bg-gradient-to-br ${bgMap[tone]} p-3.5 text-left transition-all cursor-pointer min-h-[126px] flex flex-col justify-between`}
    >
      <div className="flex items-center justify-between">
        <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/20 border border-[#FF6B00]/45 flex items-center justify-center text-[#FF9A4D]">
          <Icon className="w-4 h-4" />
        </div>
        <span className="w-6 h-6 rounded-full border border-white/15 bg-black/30 flex items-center justify-center text-zinc-300 group-hover:border-[#FF6B00] group-hover:text-white text-xs">
          ›
        </span>
      </div>
      <div className="mt-3">
        <p className="text-xs sm:text-sm font-bold text-white leading-snug">
          {title}
        </p>
        <p className="text-[11px] text-zinc-300 mt-1 leading-snug">{subtitle}</p>
      </div>
    </button>
  );
}

export function MarketingSpaceMap({
  spaces,
  selectedId,
  onSelect,
}: {
  spaces: ExploreDemoItem[];
  selectedId: string | null;
  onSelect: (item: ExploreDemoItem) => void;
}) {
  return (
    <div className="relative rounded-2xl border border-[var(--cera-border)] bg-gradient-to-br from-[#0F131C] via-[#121824] to-[#0A0C12] p-4 space-y-3 overflow-hidden">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-white">
            Marketing Spaces Hub Map (Sample Inventory)
          </p>
          <p className="text-[10px] text-zinc-400">
            Tap any corridor pin to inspect dimensions & slot availability
          </p>
        </div>
        <span className="rounded-full bg-[#FF6B00]/15 border border-[#FF6B00]/40 px-2.5 py-0.5 text-[10px] font-semibold text-[#FF9A4D]">
          {spaces.length} Sites
        </span>
      </div>

      {/* Stylized map grid matching Screen 06 Map toggle */}
      <div className="relative h-56 w-full rounded-xl border border-white/10 bg-[#080B12] overflow-hidden">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <svg
          className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
          viewBox="0 0 400 200"
        >
          <path
            d="M 20 150 Q 150 40 380 80"
            stroke="#FF6B00"
            strokeWidth="2"
            fill="none"
            strokeDasharray="5 5"
          />
          <path
            d="M 60 30 Q 210 130 340 165"
            stroke="#60A5FA"
            strokeWidth="1.5"
            fill="none"
          />
        </svg>

        {spaces.map((sp) => {
          const x = sp.mapCoords?.x ?? 50;
          const y = sp.mapCoords?.y ?? 50;
          const active = selectedId === sp.id;
          return (
            <button
              key={sp.id}
              type="button"
              onClick={() => onSelect(sp)}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={`-translate-x-1/2 -translate-y-1/2 absolute flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition-all cursor-pointer shadow-lg ${
                active
                  ? "bg-[#FF6B00] text-white border border-white scale-110 z-20"
                  : "bg-[#151A26] text-zinc-100 border border-[#FF6B00]/60 hover:border-[#FF6B00] z-10"
              }`}
            >
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate max-w-[110px]">
                {sp.mapCoords?.zone || sp.title}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
