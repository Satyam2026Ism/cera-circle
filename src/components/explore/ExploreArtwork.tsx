"use client";

import React from "react";
import {
  BookOpen,
  Briefcase,
  Building2,
  Lightbulb,
  MapPin,
  Package,
  Play,
  Ticket,
  Users,
  Wrench,
} from "lucide-react";
import { BrandProviderIcon } from "@/components/brand/BrandVisuals";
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

export function ExploreHeroBanner({ onEnterDemo }: { onEnterDemo: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#FF6B00]/55 bg-[#0D1017] p-4 sm:p-5 shadow-[0_0_28px_rgba(255,107,0,0.22)]">
      <img
        src="/images/cera/hero-skyline.jpg"
        alt="Experience Explore cityscape"
        className="absolute inset-0 w-full h-full object-cover opacity-90"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/25" />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-10">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight drop-shadow">
            Experience Explore
          </h2>
          <p className="text-xs text-zinc-200 max-w-sm leading-relaxed drop-shadow">
            A connected ecosystem of people, services, spaces and opportunities.
          </p>
        </div>

        <button
          type="button"
          onClick={onEnterDemo}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#FF6B00] bg-black/75 backdrop-blur-sm hover:bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white shrink-0 cursor-pointer shadow-[0_0_18px_rgba(255,107,0,0.45)] transition-colors"
        >
          <Play className="w-3.5 h-3.5 fill-current text-[#FF8C24]" /> Enter Demo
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
    <div className="relative overflow-hidden rounded-2xl border border-[#FF6B00]/45 bg-[#0D1017] p-4 shadow-[0_0_24px_rgba(255,107,0,0.18)]">
      <img
        src="/images/cera/hero-skyline.jpg"
        alt="Capture future requirements skyline"
        className="absolute inset-0 w-full h-full object-cover opacity-85"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/35" />
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3">
        <div>
          <p className="text-sm font-bold text-white drop-shadow">
            Capture Your Future Requirements
          </p>
          <p className="text-[11px] text-zinc-200 mt-0.5 leading-relaxed max-w-md">
            Share your upcoming space, product or service needs and get relevant
            updates without live commitments.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#FF6B00] bg-black/75 hover:bg-[#FF6B00] px-3.5 py-2 text-xs font-bold text-white shrink-0 cursor-pointer shadow-[0_0_16px_rgba(255,107,0,0.4)] transition-colors"
        >
          <Play className="w-3 h-3 fill-current text-[#FF8C24]" /> Add Requirement
        </button>
      </div>
    </div>
  );
}

function CustomSceneSvg({
  variant,
  title,
}: {
  variant:
    | "billboard"
    | "tickets"
    | "lightbulb"
    | "stage"
    | "light_beam"
    | "led_wall"
    | "uhf_mic"
    | "truss"
    | "pitch_deck"
    | "playbook"
    | "sop"
    | "crane"
    | "code_screen"
    | "collab_board"
    | "green_tower"
    | "ai_chip"
    | "handshake"
    | "portrait";
  title: string;
}) {
  if (variant === "billboard") {
    return (
      <svg viewBox="0 0 160 120" className="w-full h-full">
        <defs>
          <linearGradient id="bb-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E1B4B" />
            <stop offset="100%" stopColor="#431407" />
          </linearGradient>
        </defs>
        <rect width="160" height="120" fill="url(#bb-sky)" />
        <rect x="74" y="68" width="12" height="52" fill="#1F2937" />
        <rect x="20" y="20" width="120" height="54" rx="6" fill="#0B0D13" stroke="#FF8C24" strokeWidth="2.5" />
        <rect x="24" y="24" width="112" height="46" rx="4" fill="#FF6B00" fillOpacity="0.22" />
        <text x="80" y="51" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800" fontFamily="sans-serif">
          cera.
        </text>
        <circle cx="101" cy="48" r="2.2" fill="#FF8C24" />
        <rect x="0" y="96" width="160" height="24" fill="#090B10" opacity="0.8" />
      </svg>
    );
  }

  if (variant === "tickets") {
    return (
      <svg viewBox="0 0 160 120" className="w-full h-full">
        <defs>
          <linearGradient id="tkt-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2B1022" />
            <stop offset="100%" stopColor="#090A0F" />
          </linearGradient>
          <linearGradient id="tkt-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        <rect width="160" height="120" fill="url(#tkt-bg)" />
        <circle cx="28" cy="24" r="2.5" fill="#FDE68A" opacity="0.7" />
        <circle cx="136" cy="30" r="3" fill="#FF8C24" opacity="0.8" />
        <circle cx="122" cy="96" r="2" fill="#FDE68A" opacity="0.6" />
        <g transform="rotate(-12 80 60)">
          <rect x="26" y="34" width="108" height="48" rx="7" fill="url(#tkt-gold)" stroke="#FEF3C7" strokeWidth="1.5" />
          <line x1="106" y1="36" x2="106" y2="80" stroke="#78350F" strokeDasharray="3 3" strokeWidth="1.5" />
          <text x="66" y="63" textAnchor="middle" fill="#451A03" fontSize="13" fontWeight="900" fontFamily="sans-serif">
            EVENT
          </text>
        </g>
      </svg>
    );
  }

  if (variant === "lightbulb") {
    return (
      <svg viewBox="0 0 160 120" className="w-full h-full">
        <defs>
          <radialGradient id="bulb-glow" cx="0.5" cy="0.45" r="0.5">
            <stop offset="0%" stopColor="#FFB020" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#FF6B00" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#090B10" stopOpacity="1" />
          </radialGradient>
        </defs>
        <rect width="160" height="120" fill="url(#bulb-glow)" />
        <path d="M80 22 C62 22 52 36 52 50 C52 62 61 69 66 78 L94 78 C99 69 108 62 108 50 C108 36 98 22 80 22 Z" fill="#FDE68A" fillOpacity="0.22" stroke="#FBBF24" strokeWidth="2.5" />
        <path d="M72 64 L76 46 L80 54 L84 46 L88 64" fill="none" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="68" y="80" width="24" height="7" rx="2" fill="#9CA3AF" />
        <rect x="70" y="89" width="20" height="7" rx="3" fill="#6B7280" />
      </svg>
    );
  }

  if (variant === "stage") {
    return (
      <svg viewBox="0 0 160 120" className="w-full h-full">
        <defs>
          <linearGradient id="stg-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2E1065" />
            <stop offset="100%" stopColor="#0B0D14" />
          </linearGradient>
        </defs>
        <rect width="160" height="120" fill="url(#stg-bg)" />
        <polygon points="36,0 74,90 12,90" fill="#FF6B00" opacity="0.25" />
        <polygon points="124,0 148,90 86,90" fill="#818CF8" opacity="0.28" />
        <rect x="26" y="42" width="108" height="44" rx="4" fill="#1E1B4B" stroke="#C084FC" strokeWidth="1.8" />
        <rect x="14" y="88" width="132" height="18" rx="3" fill="#FF6B00" fillOpacity="0.28" stroke="#FF8C24" strokeWidth="1.2" />
      </svg>
    );
  }

  if (variant === "light_beam" || variant === "truss") {
    return (
      <svg viewBox="0 0 160 120" className="w-full h-full">
        <rect width="160" height="120" fill="#0B0E16" />
        <polygon points="80,26 150,115 10,115" fill="#FF8C24" opacity="0.22" />
        <rect x="58" y="34" width="44" height="34" rx="6" fill="#1F2937" stroke="#9CA3AF" strokeWidth="2" />
        <circle cx="80" cy="51" r="10" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="2" />
        <rect x="64" y="72" width="32" height="14" rx="3" fill="#374151" />
      </svg>
    );
  }

  if (variant === "led_wall") {
    return (
      <svg viewBox="0 0 160 120" className="w-full h-full">
        <defs>
          <linearGradient id="led-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EC4899" />
            <stop offset="50%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
        </defs>
        <rect width="160" height="120" fill="#0A0C12" />
        <rect x="18" y="20" width="124" height="78" rx="4" fill="url(#led-g)" opacity="0.88" stroke="#CBD5E1" strokeWidth="2" />
        <path d="M40 70 Q80 30 120 70" stroke="#FFF" strokeOpacity="0.4" strokeWidth="3" fill="none" />
      </svg>
    );
  }

  if (variant === "uhf_mic") {
    return (
      <svg viewBox="0 0 160 120" className="w-full h-full">
        <rect width="160" height="120" fill="#0D1119" />
        <rect x="22" y="76" width="116" height="22" rx="4" fill="#1E293B" stroke="#64748B" strokeWidth="1.5" />
        <rect x="52" y="24" width="14" height="46" rx="7" fill="#475569" stroke="#E2E8F0" strokeWidth="1.5" />
        <rect x="94" y="24" width="14" height="46" rx="7" fill="#475569" stroke="#E2E8F0" strokeWidth="1.5" />
        <circle cx="42" cy="87" r="3" fill="#22C55E" />
        <circle cx="118" cy="87" r="3" fill="#38BDF8" />
      </svg>
    );
  }

  if (variant === "pitch_deck" || variant === "playbook" || variant === "sop") {
    const accent =
      variant === "pitch_deck"
        ? "#6366F1"
        : variant === "playbook"
        ? "#FF6B00"
        : "#10B981";
    const subLabel =
      variant === "pitch_deck"
        ? "Pitch Deck"
        : variant === "playbook"
        ? "Playbook"
        : "SOP Kit";
    return (
      <svg viewBox="0 0 160 120" className="w-full h-full">
        <rect width="160" height="120" fill="#0D1018" />
        <rect x="24" y="18" width="112" height="74" rx="8" fill="#161B26" stroke={accent} strokeWidth="2" />
        <rect x="34" y="28" width="54" height="8" rx="4" fill={accent} opacity="0.85" />
        <rect x="34" y="44" width="92" height="6" rx="3" fill="#475569" />
        <rect x="34" y="56" width="76" height="6" rx="3" fill="#334155" />
        <text x="34" y="80" fill="#F8FAFC" fontSize="11" fontWeight="700" fontFamily="sans-serif">
          {subLabel}
        </text>
      </svg>
    );
  }

  if (variant === "ai_chip") {
    return (
      <svg viewBox="0 0 160 120" className="w-full h-full">
        <rect width="160" height="120" fill="#070B14" />
        <rect x="46" y="26" width="68" height="68" rx="12" fill="#1E1B4B" stroke="#38BDF8" strokeWidth="2.5" />
        <text x="80" y="67" textAnchor="middle" fill="#FF8C24" fontSize="22" fontWeight="900" fontFamily="sans-serif">
          AI
        </text>
      </svg>
    );
  }

  if (variant === "green_tower" || variant === "crane" || variant === "code_screen" || variant === "collab_board" || variant === "handshake") {
    return (
      <svg viewBox="0 0 160 120" className="w-full h-full">
        <defs>
          <linearGradient id="opp-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={variant === "green_tower" ? "#064E3B" : variant === "code_screen" ? "#1E1B4B" : "#431407"} />
            <stop offset="100%" stopColor="#090B10" />
          </linearGradient>
        </defs>
        <rect width="160" height="120" fill="url(#opp-bg)" />
        <circle cx="80" cy="56" r="28" fill="#FFFFFF" fillOpacity="0.08" stroke="#FF8C24" strokeOpacity="0.55" strokeWidth="1.5" />
        <text x="80" y="62" textAnchor="middle" fill="#F8FAFC" fontSize="18" fontWeight="800" fontFamily="sans-serif">
          {title.slice(0, 2).toUpperCase()}
        </text>
      </svg>
    );
  }

  // Portrait avatar art for People & Talent
  const initials = title
    .replace(/^Dr\.\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
  return (
    <svg viewBox="0 0 120 120" className="w-full h-full">
      <defs>
        <linearGradient id="prt-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2A1A12" />
          <stop offset="100%" stopColor="#0F131D" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill="url(#prt-bg)" />
      <circle cx="60" cy="44" r="20" fill="#FDBA74" fillOpacity="0.22" stroke="#FF8C24" strokeWidth="2" />
      <path d="M24 106 C24 80 96 80 96 106" fill="#FF6B00" fillOpacity="0.2" stroke="#FF8C24" strokeWidth="2" />
      <text x="60" y="50" textAnchor="middle" fill="#FFF7ED" fontSize="16" fontWeight="800" fontFamily="sans-serif">
        {initials}
      </text>
    </svg>
  );
}

function resolveArtSource(ecosystemId: string, itemId?: string, title?: string): {
  imgSrc?: string;
  svgVariant?: React.ComponentProps<typeof CustomSceneSvg>["variant"];
} {
  const id = itemId || "";
  const t = (title || "").toLowerCase();

  // Exact PDF photo matches using generated local photography
  if (id === "ex03-1" || id === "ex03-4" || id === "ex02-3") {
    return { imgSrc: "/images/cera/hero-skyline.jpg" };
  }
  if (id === "ex03-2" || id === "ex03-3" || id === "ex02-1" || id === "ex02-2") {
    return { imgSrc: "/images/cera/portfolio-wave.jpg" };
  }
  if (id === "ex01-2" || id === "ex06-2") {
    return { imgSrc: "/images/explore/demo-anchor.jpg" };
  }
  if (id.startsWith("ex03-ms")) return { svgVariant: "billboard" };
  if (id === "ex04-1") return { svgVariant: "light_beam" };
  if (id === "ex04-2") return { svgVariant: "led_wall" };
  if (id === "ex04-3") return { svgVariant: "uhf_mic" };
  if (id === "ex04-4") return { svgVariant: "truss" };
  if (id === "ex06-1") return { svgVariant: "pitch_deck" };
  if (id === "ex06-3") return { svgVariant: "playbook" };
  if (id === "ex06-4") return { svgVariant: "sop" };
  if (id === "ex07-1" || id === "ex07-3") return { svgVariant: "stage" };
  if (id === "ex07-2" || id === "ex07-4") return { svgVariant: "tickets" };
  if (id === "ex08-1") return { svgVariant: "crane" };
  if (id === "ex08-2") return { svgVariant: "code_screen" };
  if (id === "ex08-3") return { svgVariant: "collab_board" };
  if (id === "ex09-1") return { svgVariant: "green_tower" };
  if (id === "ex09-2") return { svgVariant: "ai_chip" };
  if (id === "ex09-3") return { svgVariant: "handshake" };
  if (ecosystemId === "EX01") return { svgVariant: "portrait" };
  if (ecosystemId === "EX07") return { svgVariant: "tickets" };
  if (ecosystemId === "EX09") return { svgVariant: "lightbulb" };
  if (ecosystemId === "EX06") return { svgVariant: "playbook" };
  if (t.includes("studio") || t.includes("workshop")) {
    return { imgSrc: "/images/cera/portfolio-wave.jpg" };
  }
  return { imgSrc: "/images/cera/hero-skyline.jpg" };
}

export function ListingArtThumb({
  ecosystemId,
  itemId,
  title,
  showPreviewPill = false,
  onPreviewClick,
  size = "md",
}: {
  ecosystemId: string;
  itemId?: string;
  title: string;
  artTone?: string;
  showPreviewPill?: boolean;
  onPreviewClick?: () => void;
  size?: "sm" | "md";
}) {
  // Screen 08 EX05 tech items get crisp app logo tiles
  if (itemId && itemId.startsWith("ex05-")) {
    return (
      <div
        onClick={onPreviewClick}
        className={`shrink-0 flex items-center justify-center ${
          size === "sm" ? "w-14 h-14" : "w-16 h-16"
        } ${onPreviewClick ? "cursor-pointer" : ""}`}
      >
        <BrandProviderIcon provider={itemId} size={size === "sm" ? 48 : 56} />
      </div>
    );
  }

  const art = resolveArtSource(ecosystemId, itemId, title);

  return (
    <div
      onClick={onPreviewClick}
      className={`relative shrink-0 rounded-xl border border-[var(--cera-border)] bg-[#0E1118] overflow-hidden select-none ${
        size === "sm" ? "w-14 h-14" : "w-20 h-20 sm:w-22 sm:h-22"
      } ${onPreviewClick ? "cursor-pointer hover:border-[#FF6B00]" : ""}`}
    >
      {art.imgSrc ? (
        <img
          src={art.imgSrc}
          alt={title}
          className="w-full h-full object-cover"
        />
      ) : (
        <CustomSceneSvg variant={art.svgVariant || "stage"} title={title} />
      )}
      {showPreviewPill && (
        <span className="absolute bottom-1 inset-x-1 rounded-full bg-black/80 border border-white/20 py-0.5 text-[9px] font-semibold text-white flex items-center justify-center gap-0.5">
          <Play className="w-2.5 h-2.5 fill-current" /> Preview
        </span>
      )}
    </div>
  );
}

export function DemoExperienceTile({
  title,
  subtitle,
  kind,
  onClick,
}: {
  title: string;
  subtitle: string;
  tone?: "amber" | "indigo" | "rose" | "cyan";
  kind: "anchor" | "spaces" | "tickets" | "ideas";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative overflow-hidden rounded-2xl border border-[#FF6B00]/40 hover:border-[#FF6B00] bg-[#0B0D13] text-left transition-all cursor-pointer min-h-[146px] flex flex-col justify-end"
    >
      <div className="absolute inset-0">
        {kind === "anchor" ? (
          <img
            src="/images/explore/demo-anchor.jpg"
            alt="Book an Anchor"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : kind === "spaces" ? (
          <CustomSceneSvg variant="stage" title={title} />
        ) : kind === "tickets" ? (
          <CustomSceneSvg variant="tickets" title={title} />
        ) : (
          <CustomSceneSvg variant="lightbulb" title={title} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent" />
      </div>

      <div className="relative z-10 p-3.5 flex items-end justify-between gap-2 w-full">
        <div>
          <p className="text-xs sm:text-sm font-bold text-white leading-snug">
            {title}
          </p>
          <p className="text-[10px] text-zinc-300 mt-0.5 leading-snug">
            {subtitle}
          </p>
        </div>
        <span className="w-6 h-6 rounded-full border border-white/25 bg-black/55 flex items-center justify-center text-zinc-200 group-hover:border-[#FF6B00] group-hover:text-white text-xs shrink-0">
          ›
        </span>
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
