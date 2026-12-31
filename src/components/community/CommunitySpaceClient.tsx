"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Globe,
  Lock,
  MessageSquare,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  FileUploadButton,
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
  ToastBanner,
} from "@/components/ui/Primitives";
import {
  CreateSosModal,
  QuickHelpCard,
  SosDetailModal,
} from "@/components/community/CommunityPulseExtras";
import { CommunityArenaView } from "@/components/community/CommunityArenaView";
import { CommunityMeetupsView } from "@/components/community/CommunityMeetupsView";
import { CommunityRecapModal } from "@/components/community/CommunityRecapModal";
import { DirectMessageModal, type DmPeer } from "@/components/community/DirectMessageModal";
import { InviteMembersModal } from "@/components/community/InviteMembersModal";
import { CommunitySettingsModal } from "@/components/community/CommunitySettingsModal";
import type {
  CircleMeetupRecord,
  CircleSosRecord,
  CommunityHubPayload,
  CommunitySpacePayload,
  MePayload,
} from "@/types/cera";

export function CommunitySpaceClient({
  initialSpace,
  me,
  inviteCodeParam,
  emailTokenParam,
}: {
  initialSpace: CommunitySpacePayload;
  me: MePayload;
  inviteCodeParam: string | null;
  emailTokenParam: string | null;
}) {
  const [space, setSpace] = useState<CommunitySpacePayload>(initialSpace);
  const [tab, setTab] = useState<"pulse" | "members" | "arena" | "meetups">("pulse");
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Modals
  const [inviteOpen, setInviteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [createSosOpen, setCreateSosOpen] = useState(false);
  const [activeSos, setActiveSos] = useState<CircleSosRecord | null>(null);
  const [shareFileOpen, setShareFileOpen] = useState(false);
  const [createChallengeOpen, setCreateChallengeOpen] = useState(false);
  const [createMeetupOpen, setCreateMeetupOpen] = useState(false);
  const [createPollOpen, setCreatePollOpen] = useState(false);
  const [recapMeetup, setRecapMeetup] = useState<CircleMeetupRecord | null>(null);
  const [dmOpen, setDmOpen] = useState(false);
  const [dmPeer, setDmPeer] = useState<DmPeer | null>(null);

  // Post form
  const [postCat, setPostCat] = useState<"Events" | "Industry" | "Ideas" | "Opportunities">("Events");
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postMediaUrl, setPostMediaUrl] = useState("");
  const [crossPostGlobal, setCrossPostGlobal] = useState(false);

  // Resource upload form
  const [resSubGroup, setResSubGroup] = useState(
    initialSpace.group.subGroupsJson[0]?.name || "General"
  );
  const [resUploaded, setResUploaded] = useState<{
    fileName: string;
    fileType: string;
    fileSize: string;
    downloadUrl: string;
  } | null>(null);

  // Poll form
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOpts, setPollOpts] = useState("Yes\nMaybe\nNo");

  const { group } = space;
  const accent = group.accentColor || "#FF6A00";
  const isJoined = group.myStatus === "joined" || space.isOwner;
  const userName = me.personal.profile?.fullName || me.user.name || "CERA Member";

  const refresh = useCallback(async () => {
    const qs = new URLSearchParams({ groupSlug: group.slug });
    if (inviteCodeParam) qs.set("invite", inviteCodeParam);
    const res = await fetch(`/api/v1/community/manage?${qs.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const next = (await res.json()) as CommunitySpacePayload;
      setSpace(next);
      if (activeSos) {
        const updated = next.sosRequests.find((s) => s.id === activeSos.id);
        if (updated) setActiveSos(updated);
      }
    }
  }, [group.slug, inviteCodeParam, activeSos]);

  // Live poll every 5s so incoming DM badges appear automatically without refreshing
  useEffect(() => {
    const timer = setInterval(() => {
      void refresh();
    }, 5000);
    return () => clearInterval(timer);
  }, [refresh]);

  const unreadByPeer = new Map<string, number>();
  for (const t of space.messageThreads || []) {
    if (t.unreadCount > 0) unreadByPeer.set(t.peerUserId, t.unreadCount);
  }
  const memberUnreadTotal = space.members.reduce(
    (acc, m) => acc + (m.userId !== me.user.id ? unreadByPeer.get(m.userId) || 0 : 0),
    0
  );

  async function postCommunity(payload: Record<string, unknown>, okMsg: string) {
    const res = await fetch("/api/v1/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      setToast(json?.error || "Could not complete action");
      return;
    }
    await refresh();
    setToast(okMsg);
  }

  async function postManage(payload: Record<string, unknown>, okMsg: string) {
    const res = await fetch("/api/v1/community/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      setToast(json?.error || "Could not complete action");
      return;
    }
    await refresh();
    setToast(okMsg);
  }

  async function handleJoinOrRequest() {
    setBusy(true);
    try {
      if (emailTokenParam) {
        await postManage({ action: "accept_email_invite", token: emailTokenParam }, `Welcome to ${group.name}!`);
      } else if (inviteCodeParam && space.inviteValid) {
        await postManage(
          { action: "join_by_invite", slug: group.slug, inviteCode: inviteCodeParam },
          group.inviteAutoApprove ? `Joined ${group.name}!` : "Join request submitted!"
        );
      } else {
        await postCommunity({ action: "toggle_circle_membership", groupId: group.id }, "Membership updated!");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) return;
    setBusy(true);
    try {
      await postManage(
        {
          action: "create_circle_post",
          groupId: group.id,
          category: postCat,
          title: postTitle.trim(),
          content: postContent.trim(),
          mediaUrl: postMediaUrl,
          crossPostGlobal: group.visibility === "public" && crossPostGlobal,
        },
        crossPostGlobal && group.visibility === "public"
          ? "Published to community & global CERA Pulse!"
          : "Published to community!"
      );
      setPostTitle("");
      setPostContent("");
      setPostMediaUrl("");
      setCrossPostGlobal(false);
      setComposeOpen(false);
    } finally {
      setBusy(false);
    }
  }

  // Adapter payload for reusing Arena & Meetups views cleanly
  const scopedHub: CommunityHubPayload = {
    preferences: {
      userId: me.user.id,
      goalsJson: [],
      interestsJson: [group.industry],
      city: group.city,
      onboardingDone: true,
    },
    sosRequests: space.sosRequests,
    circles: [group],
    arenaChallenges: space.arenaChallenges,
    meetups: space.meetups,
    polls: space.polls,
    unreadMessagesCount: space.unreadMessagesCount,
    messageThreads: space.messageThreads,
    membersDirectory: [],
    partnerBusinesses: [],
  };

  const fileIcon = (t: string) =>
    t === "XLSX" ? (
      <FileSpreadsheet className="w-5 h-5 text-emerald-400 shrink-0" />
    ) : (
      <FileText className={`w-5 h-5 shrink-0 ${t === "PDF" ? "text-rose-400" : "text-sky-400"}`} />
    );

  return (
    <div className="space-y-4">
      {/* Top Back & Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B3B3C3] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Back to CERA Circle
        </Link>
        <div className="flex items-center gap-2 flex-wrap">
          <OutlineButton
            className="px-3 py-1.5 text-xs"
            onClick={() => {
              setDmPeer(null);
              setDmOpen(true);
            }}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Messages
            {space.unreadMessagesCount > 0 && (
              <span className="rounded-full bg-[var(--cera-orange)] px-1.5 text-[10px] font-bold text-white">
                {space.unreadMessagesCount}
              </span>
            )}
          </OutlineButton>
          {space.canManage && (
            <>
              <OutlineButton className="px-3 py-1.5 text-xs" onClick={() => setInviteOpen(true)}>
                <UserPlus className="w-3.5 h-3.5" /> Invite
              </OutlineButton>
              <OutlineButton className="px-3 py-1.5 text-xs" onClick={() => setSettingsOpen(true)}>
                <Settings className="w-3.5 h-3.5" /> Settings
              </OutlineButton>
            </>
          )}
        </div>
      </div>

      {/* Invite Banner when visiting via link / token */}
      {!isJoined && (emailTokenParam || (inviteCodeParam && space.inviteValid)) && (
        <div
          className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ borderColor: `${accent}66`, backgroundColor: `${accent}18` }}
        >
          <div>
            <p className="text-xs font-bold text-white">
              You have been invited to join {group.name}
            </p>
            <p className="text-[11px] text-[#D8D8E4]">
              Accept below to unlock this community&apos;s Pulse, Members, Files, Arena &amp; Meetups.
            </p>
          </div>
          <OrangeButton disabled={busy} onClick={handleJoinOrRequest} className="px-4 py-2 text-xs">
            {busy ? "Joining..." : "Accept Invite & Join"}
          </OrangeButton>
        </div>
      )}

      {/* Community Hero Header */}
      <GlowCard glow className="overflow-hidden">
        <div className="relative h-48 sm:h-56 w-full">
          <img
            src={group.coverUrl || "/images/seed/cover-indore-crew.jpg"}
            alt={group.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C12] via-[#0C0C12]/50 to-transparent" />
          <div
            className="absolute top-0 left-0 right-0 h-1"
            style={{ backgroundColor: accent }}
          />
          <div className="absolute top-3 left-4 flex items-center gap-2 flex-wrap">
            <StatusBadge
              label={group.visibility === "public" ? "Public Community" : "Private Community"}
              tone={group.visibility === "public" ? "green" : "orange"}
            />
            {space.isOwner && <StatusBadge label="Owner" tone="amber" />}
            {!space.isOwner && group.myRole === "host" && <StatusBadge label="Host" tone="amber" />}
          </div>
          <div className="absolute bottom-4 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">{group.name}</h1>
              <p className="text-xs text-[#D8D8E4] mt-0.5 flex items-center gap-2 flex-wrap">
                <span>Hosted by {group.hostName}</span>
                <span>•</span>
                <span>{group.city}</span>
                <span>•</span>
                <span>{group.memberCount.toLocaleString("en-IN")} members</span>
              </p>
            </div>
            <div className="shrink-0">
              {space.isOwner ? (
                <OutlineButton className="px-4 py-2 text-xs border-emerald-500/40 text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" /> Managing
                </OutlineButton>
              ) : group.myStatus === "joined" ? (
                <OutlineButton
                  disabled={busy}
                  onClick={handleJoinOrRequest}
                  className="px-4 py-2 text-xs border-emerald-500/40 text-emerald-300"
                >
                  <CheckCircle2 className="w-4 h-4" /> Joined
                </OutlineButton>
              ) : group.myStatus === "pending" ? (
                <OutlineButton className="px-4 py-2 text-xs border-amber-500/40 text-amber-300">
                  Request Pending
                </OutlineButton>
              ) : (
                <OrangeButton disabled={busy} onClick={handleJoinOrRequest} className="px-5 py-2 text-xs">
                  {group.visibility === "private" || group.approvalRequired
                    ? "Request to Join"
                    : "Join Community"}
                </OrangeButton>
              )}
            </div>
          </div>
        </div>
        <div className="p-4 border-t border-white/10 space-y-2.5">
          <p className="text-sm text-[#D8D8E4]">{group.description}</p>
          <div className="flex flex-wrap gap-2">
            {group.ritualsJson.map((r) => (
              <span
                key={r.title}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#12121A] px-2.5 py-1 text-[11px] text-[#E4E4EE]"
              >
                <Calendar className="w-3 h-3" style={{ color: accent }} />
                <strong>{r.title}</strong> • {r.cadence}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#12121A] px-2.5 py-1 text-[11px] text-[#B3B3C3]">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              {group.rules}
            </span>
          </div>
        </div>
      </GlowCard>

      {/* STRICT PRIVATE GATE */}
      {!space.canViewContent ? (
        <GlowCard className="p-8 text-center space-y-3">
          <Lock className="w-8 h-8 text-[var(--cera-orange-text)] mx-auto" />
          <h2 className="text-lg font-bold text-white">This is a private community</h2>
          <p className="text-xs text-[#9A9AB0] max-w-md mx-auto">
            Posts, SOS requests, member directory, shared files, Arena challenges, and meetups stay strictly private to approved members of <strong>{group.name}</strong>.
          </p>
          <OrangeButton disabled={busy} onClick={handleJoinOrRequest} className="mx-auto px-5 py-2.5 text-xs">
            {emailTokenParam || space.inviteValid
              ? "Accept Invite & Enter"
              : group.myStatus === "pending"
              ? "Request Already Sent"
              : "Request to Join"}
          </OrangeButton>
        </GlowCard>
      ) : (
        <>
          {/* 4-Tab Independent Community Nav */}
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(
                [
                  { id: "pulse", label: "Pulse", icon: Sparkles },
                  {
                    id: "members",
                    label: `Members & Files${space.pendingRequests.length ? ` (${space.pendingRequests.length})` : ""}${memberUnreadTotal ? ` • ${memberUnreadTotal}` : ""}`,
                    icon: Users,
                  },
                  { id: "arena", label: `Arena (${space.arenaChallenges.length})`, icon: Trophy },
                  { id: "meetups", label: `Meetups (${space.meetups.length})`, icon: Calendar },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? "text-white shadow-lg"
                        : "bg-[var(--cera-surface)] text-[#B3B3C3] border border-white/10 hover:text-white"
                    }`}
                    style={active ? { backgroundColor: accent } : undefined}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>
            {tab === "pulse" && isJoined && (
              <div className="flex gap-2">
                <OutlineButton className="px-3 py-1.5 text-xs" onClick={() => setCreateSosOpen(true)}>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> SOS
                </OutlineButton>
                <OrangeButton className="px-3.5 py-1.5 text-xs" onClick={() => setComposeOpen(true)}>
                  <Plus className="w-3.5 h-3.5" /> New Post
                </OrangeButton>
              </div>
            )}
          </div>

          {/* TAB: PULSE (Strictly Scoped to this Community) */}
          {tab === "pulse" && (
            <div className="space-y-4">
              {space.sosRequests.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> Community SOS ({space.sosRequests.length})
                  </p>
                  {space.sosRequests.map((s) => (
                    <QuickHelpCard key={s.id} sos={s} onOpenDetail={(x) => setActiveSos(x)} />
                  ))}
                </div>
              )}

              {space.posts.length === 0 ? (
                <GlowCard className="p-8 text-center space-y-2">
                  <Sparkles className="w-7 h-7 text-[var(--cera-orange-text)] mx-auto" />
                  <p className="text-sm font-bold text-white">Start the conversation in {group.name}</p>
                  <p className="text-xs text-[#9A9AB0]">
                    Posts created here stay strictly inside this independent community{group.visibility === "public" ? " unless you choose to cross-post to global CERA Pulse." : "."}
                  </p>
                  {isJoined && (
                    <OrangeButton className="mx-auto mt-2 px-4 py-2 text-xs" onClick={() => setComposeOpen(true)}>
                      <Plus className="w-3.5 h-3.5" /> Create First Post
                    </OrangeButton>
                  )}
                </GlowCard>
              ) : (
                <div className="space-y-3">
                  {space.posts.map((p) => (
                    <GlowCard key={p.id} className="p-4 sm:p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          {p.authorAvatarUrl ? (
                            <img src={p.authorAvatarUrl} alt={p.authorName} className="w-9 h-9 rounded-full object-cover" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-[#FF6A00]/20 flex items-center justify-center text-xs font-bold text-[var(--cera-orange-text)]">
                              {p.authorName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-bold text-white">{p.authorName}</p>
                            <p className="text-[11px] text-[#9A9AB0]">
                              {p.authorRoleLabel}
                              {p.crossPostGlobal ? " • Cross-posted to CERA Pulse" : " • Community Only"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge label={p.category} tone="neutral" />
                          {(p.authorUserId === me.user.id || space.canManage) && (
                            <button
                              type="button"
                              onClick={() =>
                                postManage(
                                  { action: "delete_circle_post", postId: p.id, groupId: group.id },
                                  "Post deleted"
                                )
                              }
                              className="text-[#7D7D90] hover:text-rose-400 cursor-pointer"
                              aria-label="Delete post"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white">{p.title}</h3>
                        <p className="text-sm text-[#D8D8E4] mt-1 whitespace-pre-wrap">{p.content}</p>
                      </div>
                      {p.mediaJson?.[0]?.url && (
                        <img
                          src={p.mediaJson[0].url}
                          alt={p.title}
                          className="w-full max-h-80 object-cover rounded-xl border border-white/10"
                        />
                      )}
                    </GlowCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: MEMBERS, PENDING QUEUE & SHARED FILES */}
          {tab === "members" && (
            <div className="space-y-5">
              {/* Pending Approval Queue (Owners & Hosts only) */}
              {space.canManage && space.pendingRequests.length > 0 && (
                <GlowCard glow className="p-4 space-y-3 border-amber-500/40">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Pending Join Requests ({space.pendingRequests.length})
                  </p>
                  <div className="space-y-2">
                    {space.pendingRequests.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-xl border border-white/10 bg-[#12121A] p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">{m.name}</p>
                          <p className="text-[11px] text-[#9A9AB0] truncate">
                            {m.email || m.designation} • {m.location}
                          </p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <OrangeButton
                            className="px-3 py-1.5 text-xs"
                            onClick={() =>
                              postManage(
                                { action: "manage_member", groupId: group.id, memberId: m.id, operation: "approve" },
                                `Approved ${m.name}!`
                              )
                            }
                          >
                            <UserCheck className="w-3.5 h-3.5" /> Approve
                          </OrangeButton>
                          <OutlineButton
                            className="px-3 py-1.5 text-xs"
                            onClick={() =>
                              postManage(
                                { action: "manage_member", groupId: group.id, memberId: m.id, operation: "reject" },
                                `Rejected request`
                              )
                            }
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </OutlineButton>
                        </div>
                      </div>
                    ))}
                  </div>
                </GlowCard>
              )}

              {/* Members Directory */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9A9AB0]">
                    Members ({space.members.length})
                  </p>
                  {space.canManage && (
                    <OrangeButton className="px-3.5 py-1.5 text-xs" onClick={() => setInviteOpen(true)}>
                      <UserPlus className="w-3.5 h-3.5" /> Add / Invite
                    </OrangeButton>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {space.members.map((m) => (
                    <GlowCard key={m.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {m.avatarUrl ? (
                          <img src={m.avatarUrl} alt={m.name} className="w-11 h-11 rounded-xl object-cover shrink-0" />
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-[#FF6A00]/20 flex items-center justify-center text-xs font-bold text-[var(--cera-orange-text)] shrink-0">
                            {m.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-white truncate">{m.name}</p>
                            <StatusBadge
                              label={m.role}
                              tone={m.role === "owner" ? "orange" : m.role === "host" ? "amber" : "neutral"}
                            />
                          </div>
                          <p className="text-[11px] text-[#9A9AB0] truncate">{m.designation}</p>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 shrink-0">
                        {m.userId !== me.user.id && (() => {
                          const unread = unreadByPeer.get(m.userId) || 0;
                          return (
                            <OutlineButton
                              className={`px-2.5 py-1 text-[11px] relative ${
                                unread > 0
                                  ? "border-[#FF6B00] bg-[#FF6B00]/18 text-white shadow-[0_0_12px_rgba(255,107,0,0.35)]"
                                  : ""
                              }`}
                              onClick={() => {
                                setDmPeer({ userId: m.userId, name: m.name, subtitle: m.designation, avatarUrl: m.avatarUrl });
                                setDmOpen(true);
                              }}
                            >
                              <MessageSquare className={`w-3 h-3 ${unread > 0 ? "text-[var(--cera-orange-text)]" : ""}`} />
                              <span>Message</span>
                              {unread > 0 && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cera-orange)] px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                  {unread}
                                </span>
                              )}
                            </OutlineButton>
                          );
                        })()}
                        {space.canManage && m.role !== "owner" && m.userId !== me.user.id && (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                postManage(
                                  {
                                    action: "manage_member",
                                    groupId: group.id,
                                    memberId: m.id,
                                    operation: m.role === "host" ? "demote_member" : "promote_host",
                                  },
                                  "Member role updated"
                                )
                              }
                              className="text-[10px] text-[#B3B3C3] hover:text-white underline cursor-pointer"
                            >
                              {m.role === "host" ? "Make member" : "Make host"}
                            </button>
                            <span className="text-[#555]">•</span>
                            <button
                              type="button"
                              onClick={() =>
                                postManage(
                                  { action: "manage_member", groupId: group.id, memberId: m.id, operation: "remove" },
                                  `Removed ${m.name}`
                                )
                              }
                              className="text-[10px] text-rose-400 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    </GlowCard>
                  ))}
                </div>
              </div>

              {/* Shared Files */}
              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9A9AB0]">
                    Shared Files ({group.resources.length})
                  </p>
                  {isJoined && (
                    <OrangeButton
                      className="px-3.5 py-1.5 text-xs"
                      onClick={() => {
                        setResUploaded(null);
                        setShareFileOpen(true);
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" /> Share File
                    </OrangeButton>
                  )}
                </div>
                {group.resources.length === 0 ? (
                  <p className="text-xs text-[#7D7D90] py-4 text-center">No files shared in this community yet.</p>
                ) : (
                  <div className="space-y-2">
                    {group.resources.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl border border-white/10 bg-[#12121A] p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {fileIcon(r.fileType)}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white truncate">{r.fileName}</p>
                            <p className="text-[11px] text-[#9A9AB0]">
                              {r.fileType} • {r.fileSize} • {r.subGroup} • by {r.uploadedByName}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={r.downloadUrl}
                            download
                            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:border-[var(--cera-orange)]"
                          >
                            <Download className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" /> Download
                          </a>
                          {(space.canManage || r.uploadedByName === userName) && (
                            <button
                              type="button"
                              onClick={() =>
                                postCommunity(
                                  { action: "delete_circle_resource", resourceId: r.id },
                                  "File removed"
                                )
                              }
                              className="w-8 h-8 rounded-xl border border-white/10 flex items-center justify-center text-[#9A9AB0] hover:text-rose-400 cursor-pointer"
                              aria-label="Remove file"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: ARENA (Scoped) */}
          {tab === "arena" && (
            <CommunityArenaView
              hub={scopedHub}
              createChallengeOpen={createChallengeOpen}
              setCreateChallengeOpen={setCreateChallengeOpen}
              onSubmitEntry={async (p) => {
                await postCommunity({ action: "submit_arena_entry", ...p }, "Entry submitted!");
              }}
              onScoreEntry={async (p) => {
                await postCommunity({ action: "score_arena_entry", ...p }, "Winner updated!");
              }}
              onSelectQuote={async (quotationId, rfqId) => {
                await postCommunity({ action: "select_production_quote", quotationId, rfqId }, "Vendor selected!");
              }}
              onCreateChallenge={async (p) => {
                await postCommunity(
                  { action: "create_challenge", ...p, circleGroupId: group.id },
                  "Challenge posted to this community!"
                );
              }}
            />
          )}

          {/* TAB: MEETUPS & POLLS (Scoped) */}
          {tab === "meetups" && (
            <div className="space-y-4">
              {isJoined && (
                <div className="flex justify-end">
                  <OutlineButton className="px-3.5 py-1.5 text-xs" onClick={() => setCreatePollOpen(true)}>
                    <Plus className="w-3.5 h-3.5" /> Create Poll
                  </OutlineButton>
                </div>
              )}
              <CommunityMeetupsView
                hub={scopedHub}
                userName={userName}
                createMeetupOpen={createMeetupOpen}
                setCreateMeetupOpen={setCreateMeetupOpen}
                onRsvp={async (meetupId) => {
                  await postCommunity({ action: "rsvp_meetup", meetupId }, "RSVP confirmed — QR Pass ready!");
                }}
                onCheckIn={async (p) => {
                  await postCommunity({ action: "check_in_attendee", ...p }, "Checked in!");
                }}
                onUpdateRunOfShow={async (meetupId, itemId, status) => {
                  await postCommunity({ action: "update_run_of_show", meetupId, itemId, status }, "Run of show updated");
                }}
                onCreateMeetup={async (p) => {
                  await postCommunity(
                    { action: "create_meetup", ...p, circleGroupId: group.id },
                    "Workshop published to this community!"
                  );
                }}
                onVotePoll={async (pollId, optionId) => {
                  await postCommunity({ action: "vote_poll", pollId, optionId }, "Vote recorded!");
                }}
                onOpenRecap={(m) => setRecapMeetup(m)}
              />
            </div>
          )}
        </>
      )}

      {/* CREATE SCOPED POST MODAL */}
      <ModalSheet open={composeOpen} onClose={() => setComposeOpen(false)} title={`Post in ${group.name}`}>
        <form onSubmit={handleCreatePost} className="space-y-3">
          <select
            value={postCat}
            onChange={(e) => setPostCat(e.target.value as typeof postCat)}
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white"
          >
            <option value="Events">Events</option>
            <option value="Industry">Industry</option>
            <option value="Ideas">Ideas</option>
            <option value="Opportunities">Opportunities</option>
          </select>
          <input
            required
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
            placeholder="Post title"
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2.5 text-sm text-white outline-none focus:border-[var(--cera-orange)]"
          />
          <textarea
            required
            rows={4}
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            placeholder="Share an update with your community..."
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
          />
          <FileUploadButton
            label={postMediaUrl ? "Image attached (Replace)" : "Attach Photo"}
            accept="image/*"
            bucketType="public"
            category="community_posts"
            onUploaded={(up) => {
              if (up.publicUrl) setPostMediaUrl(up.publicUrl);
            }}
          />
          {group.visibility === "public" && (
            <label className="flex items-center gap-2 text-xs text-[#D8D8E4] cursor-pointer rounded-xl border border-white/10 bg-[#12121A] p-2.5">
              <input
                type="checkbox"
                checked={crossPostGlobal}
                onChange={(e) => setCrossPostGlobal(e.target.checked)}
                className="accent-[#FF6A00]"
              />
              <Globe className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
              Also share to global CERA Pulse feed
            </label>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <OutlineButton type="button" onClick={() => setComposeOpen(false)}>Cancel</OutlineButton>
            <OrangeButton type="submit" disabled={busy}>
              {busy ? "Posting..." : "Publish Post"}
            </OrangeButton>
          </div>
        </form>
      </ModalSheet>

      {/* SHARE FILE MODAL */}
      <ModalSheet open={shareFileOpen} onClose={() => setShareFileOpen(false)} title={`Share File • ${group.name}`}>
        <div className="space-y-3">
          <select
            value={resSubGroup}
            onChange={(e) => setResSubGroup(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white"
          >
            <option value="General">General</option>
            {group.subGroupsJson.map((sg) => (
              <option key={sg.name} value={sg.name}>{sg.name}</option>
            ))}
          </select>
          <FileUploadButton
            label={resUploaded ? `Replace (${resUploaded.fileName})` : "Upload / Convert & Share File"}
            bucketType="public"
            category="circle_resources"
            onUploaded={(up) => {
              if (up.publicUrl) {
                setResUploaded({
                  fileName: up.fileName,
                  fileType: (up.fileName.split(".").pop() || "FILE").toUpperCase().slice(0, 10),
                  fileSize: up.sizeBytes ? `${Math.max(1, Math.round(up.sizeBytes / 1024))} KB` : "Uploaded",
                  downloadUrl: up.publicUrl,
                });
              }
            }}
          />
          <div className="flex justify-end gap-2">
            <OutlineButton onClick={() => setShareFileOpen(false)}>Cancel</OutlineButton>
            <OrangeButton
              disabled={!resUploaded}
              onClick={async () => {
                if (!resUploaded) return;
                await postCommunity(
                  { action: "add_circle_resource", groupId: group.id, ...resUploaded, subGroup: resSubGroup, membersOnly: true },
                  `Shared ${resUploaded.fileName}!`
                );
                setShareFileOpen(false);
              }}
            >
              Share to Community
            </OrangeButton>
          </div>
        </div>
      </ModalSheet>

      {/* CREATE POLL MODAL */}
      <ModalSheet open={createPollOpen} onClose={() => setCreatePollOpen(false)} title="Create Community Poll">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const opts = pollOpts.split("\n").map((s) => s.trim()).filter(Boolean);
            if (!pollQuestion.trim() || opts.length < 2) return;
            await postManage(
              { action: "create_poll", groupId: group.id, question: pollQuestion.trim(), options: opts },
              "Poll published!"
            );
            setPollQuestion("");
            setCreatePollOpen(false);
          }}
          className="space-y-3"
        >
          <input
            required
            value={pollQuestion}
            onChange={(e) => setPollQuestion(e.target.value)}
            placeholder="e.g. What workshop should we run next?"
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2.5 text-sm text-white outline-none focus:border-[var(--cera-orange)]"
          />
          <textarea
            rows={3}
            value={pollOpts}
            onChange={(e) => setPollOpts(e.target.value)}
            placeholder="One option per line"
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
          />
          <div className="flex justify-end gap-2">
            <OutlineButton type="button" onClick={() => setCreatePollOpen(false)}>Cancel</OutlineButton>
            <OrangeButton type="submit">Publish Poll</OrangeButton>
          </div>
        </form>
      </ModalSheet>

      {/* SOS, RECAP, DM, INVITE, SETTINGS MODALS */}
      <SosDetailModal
        sos={activeSos}
        onClose={() => setActiveSos(null)}
        onReply={async (sosId, message, isPrivate) => {
          await postCommunity({ action: "reply_sos", sosId, message, isPrivate }, "Reply sent!");
        }}
      />
      <CreateSosModal
        open={createSosOpen}
        onClose={() => setCreateSosOpen(false)}
        defaultCity={group.city}
        onCreate={async (p) => {
          await postCommunity(
            { action: "create_sos", ...p, circleGroupId: group.id },
            "Community SOS posted!"
          );
        }}
      />
      <CommunityRecapModal
        open={Boolean(recapMeetup)}
        onClose={() => setRecapMeetup(null)}
        authorName={userName}
        authorAvatar={me.personal.profile?.avatarUrl || ""}
        orgLabel={group.name}
        initialTitle={recapMeetup ? `${recapMeetup.title} recap` : `${group.name} recap`}
        mediaUrl={recapMeetup?.coverUrl || group.coverUrl}
        onPublish={async (p) => {
          await postCommunity(
            { action: "publish_recap_post", ...p, circleGroupId: group.id, crossPostGlobal: false },
            "Recap posted to community!"
          );
          setTab("pulse");
        }}
      />
      <DirectMessageModal
        open={dmOpen}
        onClose={() => {
          setDmOpen(false);
          void refresh();
        }}
        currentUserId={me.user.id}
        peer={dmPeer}
        onSelectPeer={setDmPeer}
        threads={space.messageThreads}
        onSent={refresh}
      />
      {space.canManage && (
        <>
          <InviteMembersModal
            open={inviteOpen}
            onClose={() => setInviteOpen(false)}
            group={group}
            invites={space.invites}
            onRefresh={refresh}
            onToast={(msg) => setToast(msg)}
          />
          <CommunitySettingsModal
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            group={group}
            onSaved={refresh}
            onToast={(msg) => setToast(msg)}
          />
        </>
      )}

      <ToastBanner message={toast} onClear={() => setToast(null)} />
    </div>
  );
}
