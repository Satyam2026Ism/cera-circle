"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Calendar,
  ChevronRight,
  Lock,
  MapPin,
  MessageSquare,
  Send,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
} from "@/components/ui/Primitives";
import type { ArenaChallengeRecord, CircleMeetupRecord, CircleSosRecord } from "@/types/cera";

export function CatchUpBanner({
  latestReplyName,
  activeChallenge,
  upcomingMeetup,
  onOpenReply,
  onOpenBrief,
  onOpenMeetup,
}: {
  latestReplyName: string;
  activeChallenge?: ArenaChallengeRecord;
  upcomingMeetup?: CircleMeetupRecord;
  onOpenReply: () => void;
  onOpenBrief: () => void;
  onOpenMeetup: () => void;
}) {
  return (
    <GlowCard className="p-4 space-y-3 border-[#FF6A00]/25 bg-[#121017]">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--cera-orange-text)] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          Catch up • From your Circles
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={onOpenReply}
          className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0D0D14] p-3 hover:border-[#FF6A00]/40 transition-colors text-left cursor-pointer"
        >
          <img
            src="/images/seed/avatar-neha-joshi.jpg"
            alt={latestReplyName}
            className="w-10 h-10 rounded-xl object-cover shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">
              {latestReplyName} replied to your question
            </p>
            <p className="text-[11px] text-[var(--cera-orange-text)] flex items-center gap-1 mt-0.5">
              Read reply <ChevronRight className="w-3 h-3" />
            </p>
          </div>
        </button>

        {activeChallenge && (
          <button
            type="button"
            onClick={onOpenBrief}
            className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0D0D14] p-3 hover:border-[#FF6A00]/40 transition-colors text-left cursor-pointer"
          >
            <img
              src={activeChallenge.coverUrl}
              alt={activeChallenge.title}
              className="w-10 h-10 rounded-xl object-cover shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{activeChallenge.title}</p>
              <p className="text-[11px] text-[#9A9AB0] flex items-center gap-1 mt-0.5">
                {activeChallenge.deadlineLabel} • View brief
              </p>
            </div>
          </button>
        )}

        {upcomingMeetup && (
          <button
            type="button"
            onClick={onOpenMeetup}
            className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0D0D14] p-3 hover:border-[#FF6A00]/40 transition-colors text-left cursor-pointer"
          >
            <img
              src={upcomingMeetup.coverUrl}
              alt={upcomingMeetup.title}
              className="w-10 h-10 rounded-xl object-cover shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{upcomingMeetup.title}</p>
              <p className="text-[11px] text-[#9A9AB0] flex items-center gap-1 mt-0.5">
                <Calendar className="w-3 h-3" /> {upcomingMeetup.dateLabel}
              </p>
            </div>
          </button>
        )}
      </div>
    </GlowCard>
  );
}

export function QuickHelpCard({
  sos,
  onOpenDetail,
}: {
  sos: CircleSosRecord;
  onOpenDetail: (sos: CircleSosRecord) => void;
}) {
  const isUrgent = sos.categoryLabel.toUpperCase() === "URGENT";
  return (
    <div className="rounded-2xl border border-white/10 bg-[#12121A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#FF6A00]/35 transition-colors">
      <div className="flex items-start gap-3 min-w-0">
        {sos.mediaUrl ? (
          <img
            src={sos.mediaUrl}
            alt={sos.title}
            className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/10"
          />
        ) : (
          <div className="w-14 h-14 rounded-xl bg-[#FF6A00]/15 flex items-center justify-center shrink-0">
            <Wrench className="w-5 h-5 text-[var(--cera-orange-text)]" />
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge tone={isUrgent ? "orange" : "neutral"} label={sos.categoryLabel} />
            <span className="text-[11px] text-[#9A9AB0] inline-flex items-center gap-1">
              <MapPin className="w-3 h-3" /> {sos.city}
              {sos.area ? ` • ${sos.area}` : ""} • {sos.timeWindow}
            </span>
          </div>
          <h4 className="text-sm font-bold text-white mt-1 truncate">{sos.title}</h4>
          <p className="text-xs text-[#9A9AB0] line-clamp-1">{sos.description}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-[11px] text-[#9A9AB0] inline-flex items-center gap-1">
          <MessageSquare className="w-3.5 h-3.5" /> {sos.replies.length}
        </span>
        <OrangeButton className="px-4 py-2 text-xs" onClick={() => onOpenDetail(sos)}>
          I can help
        </OrangeButton>
      </div>
    </div>
  );
}

export function SosDetailModal({
  sos,
  onClose,
  onReply,
}: {
  sos: CircleSosRecord | null;
  onClose: () => void;
  onReply: (sosId: string, message: string, isPrivate: boolean) => Promise<void>;
}) {
  const [message, setMessage] = useState("");
  const [isPrivate, setIsPrivate] = useState(true);
  const [busy, setBusy] = useState(false);

  if (!sos) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!sos || !message.trim()) return;
    setBusy(true);
    try {
      await onReply(sos.id, message.trim(), isPrivate);
      setMessage("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalSheet open={Boolean(sos)} onClose={onClose} title="Quick Help / SOS">
      <div className="space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <StatusBadge tone="orange" label={sos.categoryLabel} />
          <span className="text-xs text-[#B3B3C3] inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
            {sos.city}
            {sos.area ? ` • ${sos.area}` : ""} • {sos.timeWindow}
          </span>
        </div>

        <div>
          <h3 className="text-lg font-bold text-white">{sos.title}</h3>
          <p className="text-sm text-[#B3B3C3] mt-1">{sos.description}</p>
        </div>

        {sos.mediaUrl && (
          <img
            src={sos.mediaUrl}
            alt={sos.title}
            className="w-full h-44 rounded-2xl object-cover border border-white/10"
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-white/10 bg-[#12121A] p-3">
            <p className="text-[11px] font-semibold text-[#9A9AB0]">Scope</p>
            <p className="text-white font-semibold mt-0.5">{sos.radiusScope}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#12121A] p-3 flex items-center gap-2">
            <Lock className="w-4 h-4 text-[var(--cera-orange-text)] shrink-0" />
            <div>
              <p className="text-[11px] font-semibold text-[#9A9AB0]">Privacy</p>
              <p className="text-white font-semibold mt-0.5">
                {sos.privateRepliesOnly ? "Private replies only" : "Open thread"}
              </p>
            </div>
          </div>
        </div>

        {/* Replies */}
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A9AB0]">
            Responses ({sos.replies.length})
          </p>
          {sos.replies.length === 0 ? (
            <p className="text-xs text-[#7D7D90] italic">No replies yet — be the first to respond.</p>
          ) : (
            sos.replies.map((r) => (
              <div key={r.id} className="rounded-xl border border-white/10 bg-[#12121A] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{r.authorName}</span>
                  {r.isPrivate && (
                    <span className="text-[10px] font-semibold text-emerald-400 inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Private
                    </span>
                  )}
                </div>
                {r.authorRole && <p className="text-[11px] text-[#9A9AB0]">{r.authorRole}</p>}
                <p className="text-xs text-[#E4E4EE] mt-1">{r.message}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={submit} className="space-y-2.5 pt-2 border-t border-white/10">
          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share availability, equipment spec, ETA, and rate..."
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
          />
          <div className="flex items-center justify-between gap-3">
            <label className="text-xs text-[#B3B3C3] inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="accent-[#FF6A00]"
              />
              Send privately to requester
            </label>
            <OrangeButton type="submit" disabled={busy || !message.trim()} className="px-4 py-2 text-xs">
              <Send className="w-3.5 h-3.5" />
              {busy ? "Sending..." : "Send reply"}
            </OrangeButton>
          </div>
        </form>
      </div>
    </ModalSheet>
  );
}

export function CreateSosModal({
  open,
  onClose,
  defaultCity,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  defaultCity: string;
  onCreate: (payload: {
    title: string;
    description: string;
    categoryLabel: string;
    city: string;
    area: string;
    timeWindow: string;
    radiusScope: string;
    privateRepliesOnly: boolean;
  }) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryLabel, setCategoryLabel] = useState("URGENT");
  const [city, setCity] = useState(defaultCity || "Indore");
  const [area, setArea] = useState("Vijay Nagar");
  const [timeWindow, setTimeWindow] = useState("Within 2 hours");
  const [radiusScope, setRadiusScope] = useState("Nearby opted-in equipment providers (15 km)");
  const [privateRepliesOnly, setPrivateRepliesOnly] = useState(true);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      await onCreate({
        title: title.trim(),
        description: description.trim(),
        categoryLabel,
        city: city.trim() || "Indore",
        area: area.trim(),
        timeWindow: timeWindow.trim() || "Within 2 hours",
        radiusScope,
        privateRepliesOnly,
      });
      setTitle("");
      setDescription("");
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalSheet open={open} onClose={onClose} title="Send Quick Help / SOS">
      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Request Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Need a 40 kVA silent generator"
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2.5 text-sm text-white outline-none focus:border-[var(--cera-orange)]"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Urgency / Role</label>
            <select
              value={categoryLabel}
              onChange={(e) => setCategoryLabel(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2.5 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            >
              <option value="URGENT">URGENT</option>
              <option value="AV TECHNICIANS">AV TECHNICIANS</option>
              <option value="CREW CALL">CREW CALL</option>
              <option value="EQUIPMENT">EQUIPMENT</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Needed By</label>
            <input
              value={timeWindow}
              onChange={(e) => setTimeWindow(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2.5 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">City</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2.5 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Area / Venue</label>
            <input
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Vijay Nagar"
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2.5 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
          </div>
        </div>
        <div>
          <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Details</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share specs, venue load-in rules, or shift duration..."
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
          />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Scope</label>
          <input
            value={radiusScope}
            onChange={(e) => setRadiusScope(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-[#D8D8E4] cursor-pointer">
          <input
            type="checkbox"
            checked={privateRepliesOnly}
            onChange={(e) => setPrivateRepliesOnly(e.target.checked)}
            className="accent-[#FF6A00]"
          />
          Private replies only (quotes stay hidden from competitors)
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <OutlineButton type="button" onClick={onClose}>
            Cancel
          </OutlineButton>
          <OrangeButton type="submit" disabled={busy || !title.trim()}>
            {busy ? "Sending..." : "Send SOS"}
          </OrangeButton>
        </div>
      </form>
    </ModalSheet>
  );
}
