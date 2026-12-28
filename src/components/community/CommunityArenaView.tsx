"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Lock,
  Plus,
  Scale,
  Shield,
  Trophy,
  Users,
} from "lucide-react";
import {
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
} from "@/components/ui/Primitives";
import type { ArenaChallengeRecord, CommunityHubPayload } from "@/types/cera";

export function CommunityArenaView({
  hub,
  onSubmitEntry,
  onScoreEntry,
  onSelectQuote,
  onCreateChallenge,
  createChallengeOpen,
  setCreateChallengeOpen,
}: {
  hub: CommunityHubPayload;
  onSubmitEntry: (payload: {
    challengeId: string;
    title: string;
    summary: string;
    portfolioUrl: string;
  }) => Promise<void>;
  onScoreEntry: (payload: {
    entryId: string;
    score: number;
    status?: "shortlisted" | "winner" | "eligible";
  }) => Promise<void>;
  onSelectQuote: (quotationId: string, rfqId: string) => Promise<void>;
  onCreateChallenge: (payload: {
    type: "challenge" | "gig";
    title: string;
    subtitle: string;
    prizeLabel: string;
    deadlineLabel: string;
    city: string;
    industry: string;
    deliverablesJson: string[];
    ipTerms: string;
  }) => Promise<void>;
  createChallengeOpen: boolean;
  setCreateChallengeOpen: (open: boolean) => void;
}) {
  const [subTab, setSubTab] = useState<"discover" | "my_entries" | "hosting">("discover");
  const [briefChallenge, setBriefChallenge] = useState<ArenaChallengeRecord | null>(null);
  const [entryModalChallenge, setEntryModalChallenge] = useState<ArenaChallengeRecord | null>(null);
  const [prodBidsChallenge, setProdBidsChallenge] = useState<ArenaChallengeRecord | null>(null);

  // Entry submission state
  const [entryTitle, setEntryTitle] = useState("");
  const [entrySummary, setEntrySummary] = useState("");
  const [entryPortfolio, setEntryPortfolio] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Create challenge state
  const [cType, setCType] = useState<"challenge" | "gig">("challenge");
  const [cTitle, setCTitle] = useState("");
  const [cSubtitle, setCSubtitle] = useState("");
  const [cPrize, setCPrize] = useState("₹25,000 prize");
  const [cDeadline, setCDeadline] = useState("Closes 28 Jan");
  const [cBusy, setCBusy] = useState(false);

  const primaryChallenge = hub.arenaChallenges[0] || null;
  const allEntries = hub.arenaChallenges.flatMap((c) =>
    c.entries.map((e) => ({ ...e, challenge: c }))
  );

  async function handleEntrySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!entryModalChallenge || !entryTitle.trim()) return;
    setSubmitting(true);
    try {
      await onSubmitEntry({
        challengeId: entryModalChallenge.id,
        title: entryTitle.trim(),
        summary: entrySummary.trim(),
        portfolioUrl: entryPortfolio.trim(),
      });
      setEntryTitle("");
      setEntrySummary("");
      setEntryPortfolio("");
      setEntryModalChallenge(null);
      setSubTab("my_entries");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateChallenge(e: React.FormEvent) {
    e.preventDefault();
    if (!cTitle.trim()) return;
    setCBusy(true);
    try {
      await onCreateChallenge({
        type: cType,
        title: cTitle.trim(),
        subtitle: cSubtitle.trim(),
        prizeLabel: cPrize.trim(),
        deadlineLabel: cDeadline.trim(),
        city: hub.preferences.city || "Indore",
        industry: "Events & Experiences",
        deliverablesJson: ["2 renders and a concept PDF", "Feasibility notes"],
        ipTerms: "Rights retained by creator, separate production agreement",
      });
      setCTitle("");
      setCSubtitle("");
      setCreateChallengeOpen(false);
    } finally {
      setCBusy(false);
    }
  }

  // PRODUCTION BIDS VIEW (Screen 16)
  if (prodBidsChallenge) {
    const winner = prodBidsChallenge.entries.find((e) => e.status === "winner") || prodBidsChallenge.entries[0];
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setProdBidsChallenge(null)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B3B3C3] hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Arena Hosting
        </button>

        <GlowCard glow className="overflow-hidden">
          <div className="relative h-44 w-full">
            <img
              src={prodBidsChallenge.coverUrl}
              alt={prodBidsChallenge.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D14] via-black/40 to-transparent" />
            <div className="absolute top-3 left-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-black/70 border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-[#D8D8E4]">
                <Lock className="w-3 h-3 text-[var(--cera-orange-text)]" /> Private
              </span>
            </div>
            <div className="absolute bottom-3 left-5 right-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cera-orange-text)]">
                Production Bids • Fabrication Only
              </p>
              <h2 className="text-xl font-bold text-white">{winner?.title || prodBidsChallenge.title}</h2>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {winner && (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                <img
                  src={winner.authorAvatarUrl || "/images/seed/avatar-aditi-sen.jpg"}
                  alt={winner.authorName}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <p className="text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approved design
                  </p>
                  <p className="text-sm font-bold text-white">{winner.authorName}</p>
                </div>
              </div>
            )}

            <p className="text-xs font-bold uppercase tracking-wider text-[#9A9AB0]">
              {prodBidsChallenge.linkedQuotes.length} shortlisted proposals
            </p>

            <div className="space-y-2.5">
              {prodBidsChallenge.linkedQuotes.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() =>
                    prodBidsChallenge.linkedRfqId && onSelectQuote(q.id, prodBidsChallenge.linkedRfqId)
                  }
                  className={`w-full rounded-2xl border p-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all cursor-pointer ${
                    q.isSelected
                      ? "border-[var(--cera-orange)] bg-[#FF6A00]/12"
                      : "border-white/10 bg-[#12121A] hover:border-white/25"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-white">{q.vendorName}</p>
                      {q.isSelected && <StatusBadge tone="green" label="Selected" />}
                    </div>
                    <p className="text-xs text-[#B3B3C3] mt-0.5">{q.scopeCoverage}</p>
                    <p className="text-[11px] text-[#9A9AB0] mt-0.5">{q.commercialTerms}</p>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <p className="text-base font-bold text-white">{q.totalQuoteLabel}</p>
                    <p className="text-xs text-[#9A9AB0]">{q.deliveryTimeline}</p>
                  </div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <a
                href="/docs/seed/doc-vendor-brief.xlsx"
                download
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:border-[var(--cera-orange)] transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" /> View BOQs (XLSX)
              </a>
              <Link
                href="/work?view=projects"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--cera-orange)] px-4 py-2.5 text-xs font-semibold text-white hover:brightness-110 transition-all"
              >
                Open Awarded Project in Work <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </GlowCard>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(
            [
              { id: "discover", label: "Discover" },
              { id: "my_entries", label: "My entries" },
              { id: "hosting", label: "Hosting" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                subTab === t.id
                  ? "bg-[var(--cera-orange)] text-white"
                  : "bg-[#12121A] text-[#B3B3C3] hover:text-white border border-white/10"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <OutlineButton className="px-3.5 py-1.5 text-xs" onClick={() => setCreateChallengeOpen(true)}>
          <Plus className="w-3.5 h-3.5" /> Post Challenge / Gig
        </OutlineButton>
      </div>

      {/* DISCOVER (Screen 12 + Cross-Ecosystem Work/Explore bridge 22-23) */}
      {subTab === "discover" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hub.arenaChallenges.map((c) => (
              <GlowCard key={c.id} className="overflow-hidden flex flex-col">
                <div className="relative h-44 w-full">
                  <img src={c.coverUrl} alt={c.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D14] via-black/35 to-transparent" />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <StatusBadge tone="orange" label={c.badgeLabel} />
                    {c.status === "awarded" && <StatusBadge tone="green" label="Awarded" />}
                  </div>
                  <div className="absolute bottom-3 left-4 right-4">
                    <h3 className="text-lg font-bold text-white">{c.title}</h3>
                    <p className="text-xs text-[#D8D8E4]">
                      {c.orgName} • {c.prizeLabel} • {c.deadlineLabel}
                    </p>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <p className="text-xs text-[#B3B3C3]">{c.subtitle}</p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#9A9AB0] inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {c.totalEntriesCount} entries
                    </span>
                    <div className="flex gap-2">
                      <OutlineButton className="px-3 py-1.5 text-xs" onClick={() => setBriefChallenge(c)}>
                        View brief
                      </OutlineButton>
                      <OrangeButton
                        className="px-3.5 py-1.5 text-xs"
                        onClick={() => setEntryModalChallenge(c)}
                      >
                        Start entry
                      </OrangeButton>
                    </div>
                  </div>
                </div>
              </GlowCard>
            ))}
          </div>

          {/* Screen 22: Work — From Arena Handoff Card */}
          {primaryChallenge?.linkedProject && (
            <GlowCard glow className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cera-orange-text)]">
                    Work workspace • From Arena
                  </p>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    {primaryChallenge.linkedProject.name}
                  </h3>
                  <p className="text-xs text-[#B3B3C3]">
                    Award approved • {primaryChallenge.linkedProject.awardedVendor || "Dots Production"} •{" "}
                    {primaryChallenge.linkedProject.progressPercent}% complete
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/explore"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white hover:border-[var(--cera-orange)] transition-colors"
                  >
                    Find partners in Explore
                  </Link>
                  <Link
                    href="/work?view=projects"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cera-orange)] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all"
                  >
                    View task in Work <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                {primaryChallenge.linkedProject.milestones.slice(0, 3).map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl border border-white/10 bg-[#12121A] p-3 flex items-center justify-between gap-2"
                  >
                    <span className="text-xs text-white truncate">{m.label}</span>
                    <StatusBadge
                      tone={
                        m.status === "Approved"
                          ? "green"
                          : m.status === "In progress"
                          ? "orange"
                          : "neutral"
                      }
                     label={m.status} />
                  </div>
                ))}
              </div>
            </GlowCard>
          )}
        </div>
      )}

      {/* MY ENTRIES TRACKER (Screen 14) */}
      {subTab === "my_entries" && (
        <div className="space-y-3">
          {allEntries.map((e) => (
            <GlowCard key={e.id} className="p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={e.mediaUrl || e.challenge.coverUrl}
                    alt={e.title}
                    className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-white">{e.title}</h3>
                      <StatusBadge tone={e.status === "winner" ? "green" : e.status === "shortlisted" ? "orange" : "neutral"} label={e.status === "winner" ? "Winner" : e.status} />
                    </div>
                    <p className="text-xs text-[#B3B3C3]">
                      {e.authorName} • {e.challenge.title}
                    </p>
                    {e.score !== null && (
                      <p className="text-xs font-bold text-[var(--cera-orange-text)] mt-0.5">
                        Jury score: {e.score}/100
                      </p>
                    )}
                  </div>
                </div>
                <OutlineButton
                  className="px-3.5 py-2 text-xs self-start sm:self-center"
                  onClick={() => setBriefChallenge(e.challenge)}
                >
                  View brief
                </OutlineButton>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {e.timelineJson.map((step) => (
                  <div
                    key={step.label}
                    className={`rounded-xl border p-2.5 text-xs ${
                      step.done
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                        : "border-white/10 bg-[#12121A] text-[#9A9AB0]"
                    }`}
                  >
                    <p className="font-semibold flex items-center gap-1">
                      <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${step.done ? "text-emerald-400" : "text-white/20"}`} />
                      <span className="truncate">{step.label}</span>
                    </p>
                    <p className="text-[10px] opacity-80 mt-0.5">{step.date}</p>
                  </div>
                ))}
              </div>
            </GlowCard>
          ))}
        </div>
      )}

      {/* HOSTING — JURY EVALUATION & PRODUCTION BIDS (Screen 15) */}
      {subTab === "hosting" && primaryChallenge && (
        <div className="space-y-4">
          <GlowCard glow className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cera-orange-text)]">
                  Arena Hosting • Jury Evaluation
                </p>
                <h3 className="text-lg font-bold text-white mt-0.5">{primaryChallenge.title}</h3>
                <p className="text-xs text-[#9A9AB0]">
                  {primaryChallenge.totalEntriesCount} entries • {primaryChallenge.entries.length} shortlisted
                </p>
              </div>
              {primaryChallenge.linkedQuotes.length > 0 && (
                <OrangeButton className="px-4 py-2 text-xs" onClick={() => setProdBidsChallenge(primaryChallenge)}>
                  <Scale className="w-3.5 h-3.5" /> Production Bids ({primaryChallenge.linkedQuotes.length})
                </OrangeButton>
              )}
            </div>

            <div className="space-y-2.5">
              {primaryChallenge.entries.map((e) => (
                <div
                  key={e.id}
                  className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    e.status === "winner"
                      ? "border-[var(--cera-orange)] bg-[#FF6A00]/10"
                      : "border-white/10 bg-[#12121A]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={e.mediaUrl || primaryChallenge.coverUrl}
                      alt={e.title}
                      className="w-16 h-12 rounded-xl object-cover shrink-0 border border-white/10"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-white">{e.title}</p>
                        {e.status === "winner" && (
                          <StatusBadge tone="orange" label="Selected" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#9A9AB0] truncate">
                        {e.authorName} • {e.juryNote || e.summary}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-lg font-bold text-white tabular-nums">
                      {e.score ?? "--"}
                      <span className="text-xs text-[#9A9AB0] font-normal">/100</span>
                    </span>
                    {e.status !== "winner" && (
                      <OutlineButton
                        className="px-3 py-1.5 text-xs"
                        onClick={() =>
                          onScoreEntry({
                            entryId: e.id,
                            score: e.score ?? 85,
                            status: "winner",
                          })
                        }
                      >
                        <Award className="w-3.5 h-3.5" /> Select
                      </OutlineButton>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#9A9AB0] inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              Production bids require separate approval — creator IP remains protected.
            </p>
          </GlowCard>
        </div>
      )}

      {/* CHALLENGE BRIEF MODAL (Screen 13) */}
      <ModalSheet
        open={Boolean(briefChallenge)}
        onClose={() => setBriefChallenge(null)}
        title={briefChallenge?.badgeLabel || "Challenge Brief"}
      >
        {briefChallenge && (
          <div className="space-y-4">
            <img
              src={briefChallenge.coverUrl}
              alt={briefChallenge.title}
              className="w-full h-44 rounded-2xl object-cover border border-white/10"
            />
            <div>
              <h3 className="text-lg font-bold text-white">{briefChallenge.title}</h3>
              <p className="text-xs text-[#B3B3C3] mt-1">
                {briefChallenge.orgName} • {briefChallenge.prizeLabel} • {briefChallenge.deadlineLabel}
              </p>
            </div>
            <div className="space-y-2 text-xs">
              <div className="rounded-xl border border-white/10 bg-[#12121A] p-3">
                <p className="font-bold text-white flex items-center gap-1.5">
                  <ClipboardCheck className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" /> Deliverables
                </p>
                <ul className="list-disc list-inside text-[#C7C7D6] mt-1 space-y-0.5">
                  {briefChallenge.deliverablesJson.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-white/10 bg-[#12121A] p-3">
                  <p className="text-[#9A9AB0]">Eligibility</p>
                  <p className="font-semibold text-white mt-0.5">{briefChallenge.eligibility}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#12121A] p-3">
                  <p className="text-[#9A9AB0]">Evaluation</p>
                  <p className="font-semibold text-white mt-0.5">{briefChallenge.evaluationMode}</p>
                </div>
              </div>
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-emerald-200">
                <p className="font-bold flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" /> IP Terms
                </p>
                <p className="mt-0.5">{briefChallenge.ipTerms}</p>
              </div>
            </div>
            <OrangeButton
              className="w-full justify-center py-2.5"
              onClick={() => {
                const c = briefChallenge;
                setBriefChallenge(null);
                setEntryModalChallenge(c);
              }}
            >
              Start entry
            </OrangeButton>
          </div>
        )}
      </ModalSheet>

      {/* SUBMIT ENTRY MODAL */}
      <ModalSheet
        open={Boolean(entryModalChallenge)}
        onClose={() => setEntryModalChallenge(null)}
        title={`Submit Entry • ${entryModalChallenge?.title || ""}`}
      >
        <form onSubmit={handleEntrySubmit} className="space-y-3.5">
          <div>
            <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Concept / Entry Title</label>
            <input
              required
              value={entryTitle}
              onChange={(e) => setEntryTitle(e.target.value)}
              placeholder="e.g. Prism Arch Concept"
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2.5 text-sm text-white outline-none focus:border-[var(--cera-orange)]"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Concept Summary</label>
            <textarea
              rows={3}
              value={entrySummary}
              onChange={(e) => setEntrySummary(e.target.value)}
              placeholder="Materials, lighting approach, fabrication footprint..."
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Attach Portfolio Link</label>
            <input
              value={entryPortfolio}
              onChange={(e) => setEntryPortfolio(e.target.value)}
              placeholder="https://behance.net/yourprofile"
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <OutlineButton type="button" onClick={() => setEntryModalChallenge(null)}>
              Cancel
            </OutlineButton>
            <OrangeButton type="submit" disabled={submitting || !entryTitle.trim()}>
              {submitting ? "Submitting..." : "Submit Entry"}
            </OrangeButton>
          </div>
        </form>
      </ModalSheet>

      {/* CREATE CHALLENGE MODAL */}
      <ModalSheet open={createChallengeOpen} onClose={() => setCreateChallengeOpen(false)} title="Post Challenge or Paid Gig">
        <form onSubmit={handleCreateChallenge} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {(["challenge", "gig"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setCType(t)}
                className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                  cType === t
                    ? "border-[var(--cera-orange)] bg-[#FF6A00]/15 text-white"
                    : "border-white/10 bg-[#12121A] text-[#9A9AB0]"
                }`}
              >
                {t === "challenge" ? "Design Challenge" : "Paid Gig"}
              </button>
            ))}
          </div>
          <input
            required
            value={cTitle}
            onChange={(e) => setCTitle(e.target.value)}
            placeholder="Title (e.g. Design a corporate expo booth)"
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2.5 text-sm text-white outline-none focus:border-[var(--cera-orange)]"
          />
          <textarea
            rows={2}
            value={cSubtitle}
            onChange={(e) => setCSubtitle(e.target.value)}
            placeholder="Brief description & deliverables..."
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={cPrize}
              onChange={(e) => setCPrize(e.target.value)}
              placeholder="Prize / Fee"
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
            <input
              value={cDeadline}
              onChange={(e) => setCDeadline(e.target.value)}
              placeholder="Deadline"
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <OutlineButton type="button" onClick={() => setCreateChallengeOpen(false)}>Cancel</OutlineButton>
            <OrangeButton type="submit" disabled={cBusy || !cTitle.trim()}>
              {cBusy ? "Publishing..." : "Publish"}
            </OrangeButton>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
