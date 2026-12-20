"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { CeraSignatureEmblem } from "@/components/brand/CeraIcons";
import { GlowCard, OrangeButton, StatusBadge } from "@/components/ui/Primitives";
import { MePayload } from "@/types/cera";
import { CIRCLE_FEED_ITEMS } from "@/lib/constants";

export function CircleTab({ data }: { data: MePayload }) {
  const [filter, setFilter] = useState<
    "All" | "Industry" | "Ideas" | "Opportunities"
  >("All");
  const [heroIdx, setHeroIdx] = useState(0);

  const firstName =
    (data.personal.profile?.fullName || data.user.name || "Friend").split(" ")[0];

  const heroes = [
    {
      title: "Event Experience Trends 2026",
      subtitle: "Key insights for experience-led growth across live & hybrid formats",
      tag: "Featured Insight",
    },
    {
      title: "Complete Your ME Ecosystem",
      subtitle: `Profile is ${data.personal.completeness}% complete — manage Personal, Business & CERA Identity`,
      tag: "ME Identity",
    },
    {
      title: "Explore 9 Business Ecosystems",
      subtitle: "Discover talent, agencies, venues, tools, templates, events & ideas",
      tag: "Explore Demo",
    },
  ];

  const activeHero = heroes[heroIdx];
  const visibleFeed =
    filter === "All"
      ? CIRCLE_FEED_ITEMS
      : CIRCLE_FEED_ITEMS.filter((f) => f.category === filter);

  return (
    <div className="space-y-4">
      {/* Screen 1 Greeting */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Good Morning, {firstName}
          </h1>
          <p className="text-xs text-[var(--cera-text-muted)]">
            Your network, insights, and next best actions
          </p>
        </div>
        <Link
          href="/me"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#FF6B00]/45 bg-[#FF6B00]/10 px-3 py-1.5 text-xs font-semibold text-[var(--cera-orange-text)]"
        >
          ME {data.personal.completeness}%
        </Link>
      </div>

      {/* Featured Banner Carousel matching PDF Screen 1 */}
      <GlowCard glow className="overflow-hidden relative">
        <div className="h-44 sm:h-52 bg-gradient-to-br from-[#1C120B] via-[#3A1E08] to-[#0E1118] p-5 flex flex-col justify-between relative">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,107,0,0.45),transparent_60%)]" />
          <div className="relative flex items-center justify-between">
            <StatusBadge label={activeHero.tag} tone="orange" />
            <div className="flex gap-1.5">
              {heroes.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setHeroIdx(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    heroIdx === idx ? "w-5 bg-[#FF6B00]" : "w-1.5 bg-white/30"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="relative flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white">
                {activeHero.title}
              </h2>
              <p className="text-xs text-white/75 mt-1 max-w-md">
                {activeHero.subtitle}
              </p>
            </div>
            <Link
              href={heroIdx === 1 ? "/me" : heroIdx === 2 ? "/explore" : "/cera"}
              className="w-9 h-9 rounded-full bg-white/15 border border-[var(--cera-border)] flex items-center justify-center text-white shrink-0 hover:bg-[#FF6B00] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </GlowCard>

      {/* Quick Action Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <Link href="/cera">
          <GlowCard className="p-3 flex items-center gap-2.5 hover:border-[#FF6B00]/50">
            <CeraSignatureEmblem size={26} glow />
            <div>
              <p className="text-xs font-bold">Start Anything</p>
              <p className="text-[10px] text-[var(--cera-text-muted)]">
                6 guided workflows
              </p>
            </div>
          </GlowCard>
        </Link>
        <Link href="/work">
          <GlowCard className="p-3 flex items-center gap-2.5 hover:border-[#FF6B00]/50">
            <CheckCircle2 className="w-5 h-5 text-[var(--cera-orange-text)]" />
            <div>
              <p className="text-xs font-bold">My Tasks</p>
              <p className="text-[10px] text-[var(--cera-text-muted)]">
                {data.workspace.tasks.length} active tasks
              </p>
            </div>
          </GlowCard>
        </Link>
        <Link href="/explore">
          <GlowCard className="p-3 flex items-center gap-2.5 hover:border-[#FF6B00]/50">
            <TrendingUp className="w-5 h-5 text-[var(--cera-orange-text)]" />
            <div>
              <p className="text-xs font-bold">Explore Demo</p>
              <p className="text-[10px] text-[var(--cera-text-muted)]">
                9 ecosystems
              </p>
            </div>
          </GlowCard>
        </Link>
        <Link href="/me">
          <GlowCard className="p-3 flex items-center gap-2.5 hover:border-[#FF6B00]/50">
            <Sparkles className="w-5 h-5 text-[var(--cera-orange-text)]" />
            <div>
              <p className="text-xs font-bold">My Identity</p>
              <p className="text-[10px] text-[var(--cera-text-muted)]">
                Profile & storage
              </p>
            </div>
          </GlowCard>
        </Link>
      </div>

      {/* Circle Feed Section (Matches Screen 1) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">Circle Feed</h3>
          <span className="text-[11px] text-[var(--cera-text-muted)]">
            {data.personal.profile?.industry || "All Industries"}
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {(["All", "Industry", "Ideas", "Opportunities"] as const).map((pill) => (
            <button
              key={pill}
              type="button"
              onClick={() => setFilter(pill)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold border cursor-pointer transition-all ${
                filter === pill
                  ? "bg-[#FF6B00] text-white border-[#FF8C24]"
                  : "bg-[var(--cera-surface)] text-[var(--cera-text-muted)] border-[var(--cera-border)]"
              }`}
            >
              {pill}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleFeed.map((item, index) => (
            <GlowCard
              key={item.id}
              glow={index === 0}
              className="p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CeraSignatureEmblem size={22} glow={index === 0} />
                  <div>
                    <p className="text-xs font-bold">{item.author}</p>
                    <p className="text-[10px] text-[var(--cera-text-muted)]">
                      {item.timeAgo}
                    </p>
                  </div>
                </div>
                <StatusBadge label={item.tag} tone="orange" />
              </div>

              <h4 className="text-sm font-bold">{item.title}</h4>
              <p className="text-xs text-[var(--cera-text-muted)] leading-relaxed">
                {item.summary}
              </p>

              <div className="pt-1 flex justify-end">
                <Link href={item.category === "Opportunities" ? "/explore" : "/cera"}>
                  <OrangeButton className="px-3.5 py-1.5 text-xs">
                    {item.cta} <ArrowRight className="w-3.5 h-3.5" />
                  </OrangeButton>
                </Link>
              </div>
            </GlowCard>
          ))}
        </div>
      </div>
    </div>
  );
}
