"use client";

import React, { useState } from "react";
import {
  CalendarPlus,
  CheckCircle2,
  MapPin,
  Plus,
  QrCode,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import {
  CeraAiGeneratedBadge,
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
} from "@/components/ui/Primitives";
import { downloadMeetupIcs, QrCodeSvg } from "./QrCodeSvg";
import type { CircleMeetupRecord, CommunityHubPayload } from "@/types/cera";

export function CommunityMeetupsView({
  hub,
  userName,
  onRsvp,
  onCheckIn,
  onUpdateRunOfShow,
  onCreateMeetup,
  onVotePoll,
  onOpenRecap,
  createMeetupOpen,
  setCreateMeetupOpen,
}: {
  hub: CommunityHubPayload;
  userName: string;
  onRsvp: (meetupId: string) => Promise<void>;
  onCheckIn: (payload: {
    meetupId: string;
    rsvpId?: string;
    passCode?: string;
    manualName?: string;
  }) => Promise<void>;
  onUpdateRunOfShow: (
    meetupId: string,
    itemId: string,
    status: "complete" | "live" | "upcoming"
  ) => Promise<void>;
  onCreateMeetup: (payload: {
    kind: "meetup" | "workshop";
    title: string;
    description: string;
    dateLabel: string;
    locationLabel: string;
    city: string;
    capacity: number;
    priceLabel: string;
    waitlistEnabled: boolean;
    coHostName: string;
  }) => Promise<void>;
  onVotePoll: (pollId: string, optionId: string) => Promise<void>;
  onOpenRecap: (meetup: CircleMeetupRecord) => void;
  createMeetupOpen: boolean;
  setCreateMeetupOpen: (open: boolean) => void;
}) {
  const [subTab, setSubTab] = useState<"discover" | "my_plans" | "hosting">("discover");
  const [passMeetup, setPassMeetup] = useState<CircleMeetupRecord | null>(null);
  const [manualName, setManualName] = useState("");
  const [scanCode, setScanCode] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create Workshop state (Screen 20)
  const [wTitle, setWTitle] = useState("Stage Lighting Lab");
  const [wDesc, setWDesc] = useState("Hands-on DMX console programming and wash balancing.");
  const [wDate, setWDate] = useState("Sat, 23 Jan • 10 am");
  const [wLoc, setWLoc] = useState("Indore • Studio 2");
  const [wCap, setWCap] = useState(30);
  const [wPrice, setWPrice] = useState("Free");
  const [wWaitlist, setWWaitlist] = useState(true);
  const [wCoHost, setWCoHost] = useState("Riya Mehta");
  const [creating, setCreating] = useState(false);

  const myPlans = hub.meetups.filter((m) => Boolean(m.myRsvp));
  const hostingMeetup = hub.meetups.find((m) => m.kind === "workshop") || hub.meetups[0] || null;

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!wTitle.trim()) return;
    setCreating(true);
    try {
      await onCreateMeetup({
        kind: "workshop",
        title: wTitle.trim(),
        description: wDesc.trim(),
        dateLabel: wDate.trim(),
        locationLabel: wLoc.trim(),
        city: hub.preferences.city || "Indore",
        capacity: Number(wCap) || 30,
        priceLabel: wPrice.trim() || "Free",
        waitlistEnabled: wWaitlist,
        coHostName: wCoHost.trim(),
      });
      setCreateMeetupOpen(false);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(
            [
              { id: "discover", label: "Discover" },
              { id: "my_plans", label: `My plans${myPlans.length ? ` (${myPlans.length})` : ""}` },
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
        <OrangeButton className="px-4 py-2 text-xs" onClick={() => setCreateMeetupOpen(true)}>
          <Plus className="w-3.5 h-3.5" /> Create workshop
        </OrangeButton>
      </div>

      {/* DISCOVER MEETUPS + CERA INSIGHTS POLL (Screens 17 & 19) */}
      {subTab === "discover" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hub.meetups.map((m) => {
              const seatsLeft = Math.max(0, m.capacity - m.registeredCount);
              return (
                <GlowCard key={m.id} className="overflow-hidden flex flex-col">
                  <div className="relative h-44 w-full">
                    <img src={m.coverUrl} alt={m.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D14] via-black/35 to-transparent" />
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <StatusBadge tone={m.status === "live" ? "orange" : "neutral"} label={m.status === "live" ? "Live" : m.kind === "workshop" ? "Workshop" : "Meetup"} />
                      <StatusBadge tone="green" label={m.priceLabel} />
                    </div>
                    <div className="absolute bottom-3 left-4 right-4">
                      <h3 className="text-lg font-bold text-white">{m.title}</h3>
                      <p className="text-xs text-[#D8D8E4]">
                        {m.dateLabel} • {m.locationLabel}
                      </p>
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <p className="text-xs text-[#B3B3C3]">{m.description}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#9A9AB0] inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {m.registeredCount} going •{" "}
                        {seatsLeft > 0 ? `${seatsLeft} seats left` : `${m.waitlistCount} waitlisted`}
                      </span>
                      {m.myRsvp ? (
                        <OutlineButton
                          className="px-3.5 py-1.5 text-xs border-emerald-500/40 text-emerald-300"
                          onClick={() => setPassMeetup(m)}
                        >
                          <QrCode className="w-3.5 h-3.5" /> View Pass
                        </OutlineButton>
                      ) : (
                        <OrangeButton
                          className="px-4 py-1.5 text-xs"
                          disabled={busyId === m.id}
                          onClick={async () => {
                            setBusyId(m.id);
                            await onRsvp(m.id);
                            setBusyId(null);
                            setSubTab("my_plans");
                          }}
                        >
                          {seatsLeft > 0 ? "RSVP" : "Join waitlist"}
                        </OrangeButton>
                      )}
                    </div>
                  </div>
                </GlowCard>
              );
            })}
          </div>

          {/* CERA Insights Poll (Screen 19) */}
          {hub.polls.map((poll) => (
            <GlowCard key={poll.id} glow className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cera-orange-text)] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> CERA insights • {poll.orgLabel}
                  </p>
                  <h3 className="text-base font-bold text-white mt-0.5">{poll.question}</h3>
                  <p className="text-[11px] text-[#9A9AB0]">Member poll • {poll.totalVotes} responses</p>
                </div>
                <CeraAiGeneratedBadge />
              </div>

              <div className="space-y-2.5">
                {poll.optionsJson.map((opt) => {
                  const pct = poll.totalVotes > 0 ? Math.round((opt.votes / poll.totalVotes) * 100) : 0;
                  const voted = poll.myVoteOptionId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onVotePoll(poll.id, opt.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        voted
                          ? "border-[var(--cera-orange)] bg-[#FF6A00]/12"
                          : "border-white/10 bg-[#12121A] hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-white">
                          {opt.label} {voted && "✓"}
                        </span>
                        <span className="text-[#B3B3C3] tabular-nums">{opt.votes} votes ({pct}%)</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--cera-orange)] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0D0D14] p-3.5">
                <div className="text-xs">
                  <p className="font-bold text-white">
                    Suggested pilot: {poll.suggestedSeats} seats • {poll.preferredTime}
                  </p>
                  <p className="text-[#9A9AB0]">{poll.optionsJson[0]?.votes || 0} members interested</p>
                </div>
                <OrangeButton
                  className="px-4 py-2 text-xs"
                  onClick={() => {
                    setWTitle(poll.suggestedTitle || "Stage Lighting Lab");
                    setWCap(poll.suggestedSeats || 30);
                    setCreateMeetupOpen(true);
                  }}
                >
                  Draft workshop
                </OrangeButton>
              </div>
            </GlowCard>
          ))}
        </div>
      )}

      {/* MY PLANS — QR DEMO PASS (Screen 18) */}
      {subTab === "my_plans" && (
        <div className="space-y-4">
          {myPlans.length === 0 ? (
            <GlowCard className="p-6 text-center">
              <p className="text-sm font-semibold text-white">No confirmed passes yet</p>
              <p className="text-xs text-[#9A9AB0] mt-1">RSVP to a meetup in Discover to get your QR entry pass.</p>
            </GlowCard>
          ) : (
            myPlans.map((m) => (
              <GlowCard key={m.id} glow className="overflow-hidden">
                <div className="grid grid-cols-1 md:grid-cols-12">
                  <div className="md:col-span-5 relative h-44 md:h-auto">
                    <img src={m.coverUrl} alt={m.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-4">
                      <StatusBadge tone="green" label="Confirmed" />
                      <h3 className="text-lg font-bold text-white mt-1">{m.title}</h3>
                      <p className="text-xs text-[#E4E4EE]">{m.dateLabel}</p>
                    </div>
                  </div>
                  <div className="md:col-span-7 p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-white/10 bg-white text-[#0B0B0F] p-4">
                      <QrCodeSvg value={m.myRsvp?.passCode || m.id} size={116} />
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-black tracking-wide">DEMO PASS</p>
                        <p className="text-xs font-semibold text-neutral-700">
                          {m.myRsvp?.attendeeName || userName}
                        </p>
                        <p className="text-xs font-mono bg-neutral-100 rounded-md px-2 py-0.5 inline-block text-neutral-900">
                          {m.myRsvp?.passCode}
                        </p>
                        <p className="text-[11px] text-neutral-500">Show at entry • {m.locationLabel}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <OrangeButton
                        className="justify-center py-2.5 text-xs"
                        onClick={() =>
                          downloadMeetupIcs({
                            title: m.title,
                            description: m.description,
                            locationLabel: m.locationLabel,
                            startIso: m.startIso,
                            endIso: m.endIso,
                            passCode: m.myRsvp?.passCode,
                          })
                        }
                      >
                        <CalendarPlus className="w-4 h-4" /> Add to calendar
                      </OrangeButton>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          m.locationLabel
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:border-[var(--cera-orange)] transition-colors"
                      >
                        <MapPin className="w-4 h-4 text-[var(--cera-orange-text)]" /> Directions
                      </a>
                    </div>
                  </div>
                </div>
              </GlowCard>
            ))
          )}
        </div>
      )}

      {/* LIVE HOST DASHBOARD (Screen 21) */}
      {subTab === "hosting" && hostingMeetup && (() => {
        const pct =
          hostingMeetup.capacity > 0
            ? Math.min(100, Math.round((hostingMeetup.checkedInCount / hostingMeetup.capacity) * 100))
            : 0;
        return (
          <GlowCard glow className="p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={hostingMeetup.coverUrl}
                  alt={hostingMeetup.title}
                  className="w-16 h-16 rounded-2xl object-cover border border-white/10"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone="orange" label="Live Host Dashboard" />
                  </div>
                  <h3 className="text-lg font-bold text-white mt-0.5">{hostingMeetup.title}</h3>
                  <p className="text-xs text-[#9A9AB0]">
                    {hostingMeetup.dateLabel} • {hostingMeetup.locationLabel}
                  </p>
                </div>
              </div>
              <OutlineButton className="px-3.5 py-2 text-xs" onClick={() => onOpenRecap(hostingMeetup)}>
                Publish Recap Post
              </OutlineButton>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-white/10 bg-[#12121A] p-3">
                <p className="text-xl font-bold text-white">{hostingMeetup.registeredCount}</p>
                <p className="text-[11px] text-[#9A9AB0]">Registered</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#12121A] p-3">
                <p className="text-xl font-bold text-emerald-400">{hostingMeetup.checkedInCount}</p>
                <p className="text-[11px] text-[#9A9AB0]">Checked in</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#12121A] p-3">
                <p className="text-xl font-bold text-amber-300">{hostingMeetup.waitlistCount}</p>
                <p className="text-[11px] text-[#9A9AB0]">Waitlisted</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#B3B3C3]">Check-in progress</span>
                <span className="font-bold text-white tabular-nums">{pct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div className="h-full rounded-full bg-[var(--cera-orange)] transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>

            {/* Scan Pass & Manual Check-in */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!scanCode.trim()) return;
                  await onCheckIn({ meetupId: hostingMeetup.id, passCode: scanCode.trim() });
                  setScanCode("");
                }}
                className="flex gap-2"
              >
                <input
                  value={scanCode}
                  onChange={(e) => setScanCode(e.target.value)}
                  placeholder="Enter pass code (e.g. CERA-LAB-103)"
                  className="flex-1 rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
                />
                <OrangeButton type="submit" className="px-3.5 py-2 text-xs">
                  <QrCode className="w-3.5 h-3.5" /> Verify
                </OrangeButton>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!manualName.trim()) return;
                  await onCheckIn({ meetupId: hostingMeetup.id, manualName: manualName.trim() });
                  setManualName("");
                }}
                className="flex gap-2"
              >
                <input
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Walk-in attendee name..."
                  className="flex-1 rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
                />
                <OutlineButton type="submit" className="px-3.5 py-2 text-xs">
                  <UserCheck className="w-3.5 h-3.5" /> Check in
                </OutlineButton>
              </form>
            </div>

            {/* Run of Show */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9A9AB0]">Run of show</p>
              {hostingMeetup.runOfShowJson.map((item) => {
                const nextStatus =
                  item.status === "upcoming"
                    ? "live"
                    : item.status === "live"
                    ? "complete"
                    : "upcoming";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onUpdateRunOfShow(hostingMeetup.id, item.id, nextStatus)}
                    className="w-full rounded-xl border border-white/10 bg-[#12121A] px-3.5 py-2.5 flex items-center justify-between text-xs hover:border-[#FF6A00]/35 cursor-pointer"
                  >
                    <span className="font-semibold text-white flex items-center gap-2">
                      <CheckCircle2
                        className={`w-4 h-4 ${
                          item.status === "complete"
                            ? "text-emerald-400"
                            : item.status === "live"
                            ? "text-[var(--cera-orange-text)]"
                            : "text-white/25"
                        }`}
                      />
                      {item.label}
                    </span>
                    <StatusBadge
                      tone={item.status === "complete" ? "green" : item.status === "live" ? "orange" : "neutral"}
                     label={item.status} />
                  </button>
                );
              })}
            </div>

            {/* Attendees quick check-in */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9A9AB0]">Attendees</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {hostingMeetup.attendees.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-white/10 bg-[#0D0D14] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">{a.attendeeName}</p>
                      <p className="text-[10px] text-[#9A9AB0] font-mono">{a.passCode}</p>
                    </div>
                    {a.status === "checked_in" ? (
                      <StatusBadge tone="green" label="Checked in" />
                    ) : (
                      <OutlineButton
                        className="px-2.5 py-1 text-[11px]"
                        onClick={() => onCheckIn({ meetupId: hostingMeetup.id, rsvpId: a.id })}
                      >
                        Check in
                      </OutlineButton>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </GlowCard>
        );
      })()}

      {/* QR Pass Modal (when triggered from Discover / Circle) */}
      <ModalSheet open={Boolean(passMeetup)} onClose={() => setPassMeetup(null)} title="Confirmed Entry Pass">
        {passMeetup && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-2xl bg-white text-[#0B0B0F] p-4">
              <QrCodeSvg value={passMeetup.myRsvp?.passCode || passMeetup.id} size={120} />
              <div>
                <p className="text-sm font-black">DEMO PASS</p>
                <p className="text-xs font-semibold text-neutral-700">{passMeetup.title}</p>
                <p className="text-xs font-mono bg-neutral-100 px-2 py-0.5 rounded mt-1 inline-block">
                  {passMeetup.myRsvp?.passCode}
                </p>
                <p className="text-[11px] text-neutral-500 mt-1">{passMeetup.dateLabel}</p>
              </div>
            </div>
            <OrangeButton
              className="w-full justify-center"
              onClick={() =>
                downloadMeetupIcs({
                  title: passMeetup.title,
                  description: passMeetup.description,
                  locationLabel: passMeetup.locationLabel,
                  startIso: passMeetup.startIso,
                  endIso: passMeetup.endIso,
                  passCode: passMeetup.myRsvp?.passCode,
                })
              }
            >
              <CalendarPlus className="w-4 h-4" /> Add to calendar
            </OrangeButton>
          </div>
        )}
      </ModalSheet>

      {/* CREATE WORKSHOP MODAL (Screen 20) */}
      <ModalSheet open={createMeetupOpen} onClose={() => setCreateMeetupOpen(false)} title="Create Workshop / Meetup">
        <form onSubmit={handleCreateSubmit} className="space-y-3">
          <input
            required
            value={wTitle}
            onChange={(e) => setWTitle(e.target.value)}
            placeholder="Workshop title"
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2.5 text-sm font-semibold text-white outline-none focus:border-[var(--cera-orange)]"
          />
          <textarea
            rows={2}
            value={wDesc}
            onChange={(e) => setWDesc(e.target.value)}
            placeholder="What will members learn?"
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={wDate}
              onChange={(e) => setWDate(e.target.value)}
              placeholder="Date & time"
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
            <input
              value={wLoc}
              onChange={(e) => setWLoc(e.target.value)}
              placeholder="Location"
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input
              type="number"
              min={5}
              value={wCap}
              onChange={(e) => setWCap(Number(e.target.value))}
              placeholder="Capacity"
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
            <input
              value={wPrice}
              onChange={(e) => setWPrice(e.target.value)}
              placeholder="Price"
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
            <input
              value={wCoHost}
              onChange={(e) => setWCoHost(e.target.value)}
              placeholder="Co-host"
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
          </div>
          <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#12121A] px-3 py-2 text-xs text-[#D8D8E4] cursor-pointer">
            <span>Waitlist enabled</span>
            <input
              type="checkbox"
              checked={wWaitlist}
              onChange={(e) => setWWaitlist(e.target.checked)}
              className="accent-[#FF6A00]"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <OutlineButton type="button" onClick={() => setCreateMeetupOpen(false)}>
              Cancel
            </OutlineButton>
            <OrangeButton type="submit" disabled={creating || !wTitle.trim()}>
              {creating ? "Publishing..." : "Publish workshop"}
            </OrangeButton>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
