"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Globe,
  Lock,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  CeraAiGeneratedBadge,
  FileUploadButton,
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
} from "@/components/ui/Primitives";
import type { CircleGroupRecord, CircleMeetupRecord, CirclePostRecord, CommunityHubPayload } from "@/types/cera";
import type { DmPeer } from "./DirectMessageModal";

export function CommunityCirclesView({
  hub,
  posts,
  connectedKeys,
  userName,
  onToggleCircleMembership,
  onCreateCircle,
  onConnectMember,
  onMessageMember,
  onAddResource,
  onDeleteResource,
  onOpenMeetup,
  onCreatePostInPulse,
  createCircleOpen,
  setCreateCircleOpen,
}: {
  hub: CommunityHubPayload;
  posts: CirclePostRecord[];
  connectedKeys: Set<string>;
  userName: string;
  onToggleCircleMembership: (groupId: string) => Promise<void>;
  onCreateCircle: (payload: {
    name: string;
    industry: string;
    city: string;
    visibility: "public" | "private";
    description: string;
    rules: string;
    ritualsJson?: Array<{ title: string; cadence: string }>;
    subGroupsJson?: Array<{ name: string }>;
    approvalRequired: boolean;
    discussionsEnabled: boolean;
    resourcesEnabled: boolean;
    isAiDrafted: boolean;
  }) => Promise<void>;
  onConnectMember: (userId: string, name: string, subtitle: string) => Promise<void>;
  onMessageMember: (peer: DmPeer) => void;
  onAddResource: (payload: {
    groupId: string;
    fileName: string;
    fileType: string;
    fileSize: string;
    downloadUrl: string;
    subGroup: string;
    membersOnly: boolean;
  }) => Promise<void>;
  onDeleteResource: (resourceId: string) => Promise<void>;
  onOpenMeetup: (meetup: CircleMeetupRecord) => void;
  onCreatePostInPulse: () => void;
  createCircleOpen: boolean;
  setCreateCircleOpen: (open: boolean) => void;
}) {
  const [subTab, setSubTab] = useState<"discover" | "my_circles" | "managing">("discover");
  const [selectedCircleId, setSelectedCircleId] = useState<string | null>(null);
  const [insideTab, setInsideTab] = useState<"activity" | "people" | "participate" | "resources">("activity");
  const [memberSearch, setMemberSearch] = useState("");
  const [resSearch, setResSearch] = useState("");
  const [activeSubGroup, setActiveSubGroup] = useState<string>("All");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create Circle with CERA modal state (Screen 11 — Live Gemini)
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiDrafted, setAiDrafted] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiModelNote, setAiModelNote] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newCity, setNewCity] = useState(hub.preferences.city || "");
  const [newIndustry, setNewIndustry] = useState("Events & Experiences");
  const [newDescription, setNewDescription] = useState("");
  const [newVisibility, setNewVisibility] = useState<"public" | "private">("public");
  const [newRules, setNewRules] = useState("");
  const [newRituals, setNewRituals] = useState<Array<{ title: string; cadence: string }>>([]);
  const [newSubGroups, setNewSubGroups] = useState<Array<{ name: string }>>([]);
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [discussionsEnabled, setDiscussionsEnabled] = useState(true);
  const [resourcesEnabled, setResourcesEnabled] = useState(true);
  const [creating, setCreating] = useState(false);

  // Share File modal state (Resources tab)
  const [shareOpen, setShareOpen] = useState(false);
  const [resSubGroup, setResSubGroup] = useState("General");
  const [resMembersOnly, setResMembersOnly] = useState(true);
  const [resUploaded, setResUploaded] = useState<{
    fileName: string;
    fileType: string;
    fileSize: string;
    downloadUrl: string;
  } | null>(null);
  const [resSaving, setResSaving] = useState(false);

  const selectedCircle: CircleGroupRecord | null =
    hub.circles.find((c) => c.id === selectedCircleId) || null;

  const filteredCircles = hub.circles.filter((c) => {
    if (subTab === "my_circles") return c.myStatus === "joined" || c.myStatus === "pending";
    if (subTab === "managing") return c.myRole === "owner" || c.myRole === "host";
    return true;
  });

  async function applyAiDraft() {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiError(null);
    setAiModelNote(null);
    try {
      const res = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "draft_circle",
          prompt: aiPrompt.trim(),
          city: newCity.trim() || hub.preferences.city || "Indore",
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.result) {
        throw new Error(json?.error || "Gemini could not draft the Circle right now.");
      }
      const draft = json.result as {
        name?: string;
        industry?: string;
        city?: string;
        visibility?: "public" | "private";
        description?: string;
        rules?: string;
        rituals?: Array<{ title: string; cadence: string }>;
        subGroups?: Array<{ name: string }>;
        approvalRequired?: boolean;
        discussionsEnabled?: boolean;
        resourcesEnabled?: boolean;
      };
      if (draft.name) setNewName(draft.name);
      if (draft.industry) setNewIndustry(draft.industry);
      if (draft.city) setNewCity(draft.city);
      if (draft.description) setNewDescription(draft.description);
      if (draft.rules) setNewRules(draft.rules);
      if (draft.visibility === "public" || draft.visibility === "private") {
        setNewVisibility(draft.visibility);
      }
      if (typeof draft.approvalRequired === "boolean") setApprovalRequired(draft.approvalRequired);
      if (typeof draft.discussionsEnabled === "boolean") setDiscussionsEnabled(draft.discussionsEnabled);
      if (typeof draft.resourcesEnabled === "boolean") setResourcesEnabled(draft.resourcesEnabled);
      if (Array.isArray(draft.rituals)) setNewRituals(draft.rituals);
      if (Array.isArray(draft.subGroups)) setNewSubGroups(draft.subGroups);
      setAiDrafted(true);
      setAiModelNote(json.engineNote || `Powered by ${json.model || "Gemini"}`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Could not draft with Gemini");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await onCreateCircle({
        name: newName.trim(),
        industry: newIndustry,
        city: newCity.trim() || "Indore",
        visibility: newVisibility,
        description: newDescription.trim() || `Curated community circle created for ${newName.trim()}.`,
        rules: newRules.trim(),
        ritualsJson: newRituals.length > 0 ? newRituals : undefined,
        subGroupsJson: newSubGroups.length > 0 ? newSubGroups : undefined,
        approvalRequired,
        discussionsEnabled,
        resourcesEnabled,
        isAiDrafted: aiDrafted,
      });
      setCreateCircleOpen(false);
    } finally {
      setCreating(false);
    }
  }

  // INSIDE A CIRCLE (Screens 07, 08, 09, 10)
  if (selectedCircle) {
    const pinnedMeetup = hub.meetups.find((m) => m.circleGroupId === selectedCircle.id);
    const circleResources = selectedCircle.resources.filter((r) => {
      const matchGroup = activeSubGroup === "All" || r.subGroup === activeSubGroup;
      const matchQuery = !resSearch.trim() || r.fileName.toLowerCase().includes(resSearch.toLowerCase());
      return matchGroup && matchQuery;
    });
    const filteredMembers = hub.membersDirectory.filter(
      (m) =>
        !memberSearch.trim() ||
        m.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
        m.designation.toLowerCase().includes(memberSearch.toLowerCase())
    );
    const fileIcon = (t: string) =>
      t === "XLSX" ? (
        <FileSpreadsheet className="w-5 h-5 text-emerald-400 shrink-0" />
      ) : (
        <FileText className={`w-5 h-5 shrink-0 ${t === "PDF" ? "text-rose-400" : "text-sky-400"}`} />
      );

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => {
            setSelectedCircleId(null);
            setInsideTab("activity");
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B3B3C3] hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Circles
        </button>

        {/* Hero Cover & Preview Details (Screen 07) */}
        <GlowCard glow className="overflow-hidden">
          <div className="relative h-44 sm:h-52 w-full">
            <img
              src={selectedCircle.coverUrl || "/images/seed/cover-indore-crew.jpg"}
              alt={selectedCircle.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D14] via-[#0D0D14]/45 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <StatusBadge tone={selectedCircle.visibility === "public" ? "green" : "orange"} label={selectedCircle.visibility === "public" ? "Public" : "Private"} />
                  <span className="text-xs text-[#E4E4EE] font-semibold">
                    {selectedCircle.memberCount.toLocaleString("en-IN")} members
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">{selectedCircle.name}</h2>
                <p className="text-xs text-[#D8D8E4] mt-0.5 flex items-center gap-2">
                  <span>Hosted by {selectedCircle.hostName}</span>
                  <span>•</span>
                  <span>{selectedCircle.city}</span>
                </p>
              </div>
              <div className="shrink-0">
                {selectedCircle.myStatus === "joined" ? (
                  <OutlineButton
                    onClick={async () => {
                      setBusyId(selectedCircle.id);
                      await onToggleCircleMembership(selectedCircle.id);
                      setBusyId(null);
                    }}
                    disabled={busyId === selectedCircle.id}
                    className="border-emerald-500/40 text-emerald-300"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Joined
                  </OutlineButton>
                ) : selectedCircle.myStatus === "pending" ? (
                  <OutlineButton className="border-amber-500/40 text-amber-300">
                    Request sent
                  </OutlineButton>
                ) : (
                  <OrangeButton
                    onClick={async () => {
                      setBusyId(selectedCircle.id);
                      await onToggleCircleMembership(selectedCircle.id);
                      setBusyId(null);
                    }}
                    disabled={busyId === selectedCircle.id}
                  >
                    {selectedCircle.visibility === "private" ? "Request to join" : "Join Circle"}
                  </OrangeButton>
                )}
              </div>
            </div>
          </div>

          {/* Rules & Rituals Strip */}
          <div className="p-4 border-t border-white/10 space-y-3">
            <p className="text-sm text-[#D8D8E4]">{selectedCircle.description}</p>
            <div className="flex flex-wrap items-center gap-2">
              {selectedCircle.ritualsJson.map((r) => (
                <div
                  key={r.title}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#12121A] px-3 py-1.5 text-xs"
                >
                  <Calendar className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  <span className="font-semibold text-white">{r.title}</span>
                  <span className="text-[#9A9AB0]">{r.cadence}</span>
                </div>
              ))}
              <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#12121A] px-3 py-1.5 text-xs text-[#B3B3C3]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Rules: {selectedCircle.rules}</span>
              </div>
            </div>
          </div>

          {/* Inside Circle Sub-Tabs (Screen 08) */}
          <div className="px-4 pb-3 flex gap-2 overflow-x-auto border-t border-white/10 pt-3">
            {(
              [
                { id: "activity", label: "Activity" },
                { id: "people", label: "People" },
                { id: "participate", label: "Participate" },
                { id: "resources", label: "Resources" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setInsideTab(t.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  insideTab === t.id
                    ? "bg-[var(--cera-orange)] text-white"
                    : "bg-[#12121A] text-[#B3B3C3] hover:text-white border border-white/10"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </GlowCard>

        {/* TAB: ACTIVITY (Screen 08) */}
        {insideTab === "activity" && (
          <div className="space-y-3">
            {pinnedMeetup && (
              <div className="rounded-2xl border border-[#FF6A00]/35 bg-[#FF6A00]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cera-orange-text)]">
                    Pinned Meetup
                  </p>
                  <p className="text-sm font-bold text-white mt-0.5">{pinnedMeetup.title}</p>
                  <p className="text-xs text-[#D8D8E4]">
                    {pinnedMeetup.dateLabel} • {pinnedMeetup.locationLabel}
                  </p>
                </div>
                <OrangeButton className="px-4 py-2 text-xs" onClick={() => onOpenMeetup(pinnedMeetup)}>
                  RSVP / View Pass
                </OrangeButton>
              </div>
            )}
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#9A9AB0] uppercase tracking-wider">Recent Activity</p>
              <OutlineButton className="px-3 py-1.5 text-xs" onClick={onCreatePostInPulse}>
                <Plus className="w-3.5 h-3.5" /> Add a post
              </OutlineButton>
            </div>
            {posts.slice(0, 4).map((p) => (
              <GlowCard key={p.id} className="p-4 space-y-2.5">
                <div className="flex items-center gap-3">
                  <img
                    src={p.authorAvatarUrl || "/images/seed/avatar-aditi-sen.jpg"}
                    alt={p.authorName}
                    className="w-9 h-9 rounded-full object-cover"
                  />
                  <div>
                    <p className="text-xs font-bold text-white">{p.authorName}</p>
                    <p className="text-[11px] text-[#9A9AB0]">{p.authorRoleLabel}</p>
                  </div>
                </div>
                <h4 className="text-sm font-bold text-white">{p.title}</h4>
                <p className="text-xs text-[#C7C7D6]">{p.content}</p>
                {p.mediaJson?.[0]?.url && (
                  <img
                    src={p.mediaJson[0].url}
                    alt={p.title}
                    className="w-full h-52 object-cover rounded-xl border border-white/10"
                  />
                )}
              </GlowCard>
            ))}
          </div>
        )}

        {/* TAB: PEOPLE (Screen 09) */}
        {insideTab === "people" && (
          <div className="space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#7D7D90] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search members..."
                className="w-full rounded-xl border border-white/15 bg-[#12121A] pl-10 pr-4 py-2.5 text-sm text-white outline-none focus:border-[var(--cera-orange)]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredMembers.map((m) => {
                const key = `person:${m.userId}`;
                const connected = connectedKeys.has(key);
                return (
                  <GlowCard key={m.userId} className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {m.avatarUrl ? (
                        <img
                          src={m.avatarUrl}
                          alt={m.name}
                          className="w-12 h-12 rounded-2xl object-cover shrink-0 border border-white/10"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-2xl bg-[#FF6A00]/15 flex items-center justify-center font-bold text-[var(--cera-orange-text)] shrink-0">
                          {m.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{m.name}</p>
                        <p className="text-xs text-[#9A9AB0] truncate">
                          {m.designation} • {m.location.split(",")[0]}
                        </p>
                        <p className="text-[11px] text-[#7D7D90] mt-0.5">
                          {m.mutualConnections} mutual • {m.sharedCircles} shared Circles
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                      {connected ? (
                        <OutlineButton className="px-3 py-1.5 text-[11px] border-emerald-500/40 text-emerald-300">
                          Connected
                        </OutlineButton>
                      ) : (
                        <OrangeButton
                          className="px-3 py-1.5 text-[11px]"
                          onClick={() => onConnectMember(m.userId, m.name, m.designation)}
                        >
                          <UserPlus className="w-3.5 h-3.5" /> Connect
                        </OrangeButton>
                      )}
                      {(() => {
                        const unread =
                          hub.messageThreads?.find((t) => t.peerUserId === m.userId)?.unreadCount || 0;
                        return (
                          <OutlineButton
                            className={`px-3 py-1.5 text-[11px] ${
                              unread > 0
                                ? "border-[#FF6B00] bg-[#FF6B00]/18 text-white shadow-[0_0_12px_rgba(255,107,0,0.35)]"
                                : ""
                            }`}
                            onClick={() =>
                              onMessageMember({
                                userId: m.userId,
                                name: m.name,
                                subtitle: `${m.designation} • ${m.location.split(",")[0]}`,
                                avatarUrl: m.avatarUrl,
                              })
                            }
                          >
                            <MessageSquare className={`w-3.5 h-3.5 ${unread > 0 ? "text-[var(--cera-orange-text)]" : ""}`} />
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
                    </div>
                  </GlowCard>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: PARTICIPATE */}
        {insideTab === "participate" && (
          <GlowCard className="p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Jump into {selectedCircle.name}</h3>
            <p className="text-xs text-[#B3B3C3]">
              Contribute to live discussions, join upcoming meetups, or submit concepts to Arena challenges.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {hub.arenaChallenges.slice(0, 2).map((c) => (
                <div key={c.id} className="rounded-xl border border-white/10 bg-[#12121A] p-3">
                  <StatusBadge tone="orange" label={c.badgeLabel} />
                  <p className="text-sm font-bold text-white mt-2">{c.title}</p>
                  <p className="text-xs text-[#9A9AB0] mt-0.5">{c.prizeLabel} • {c.deadlineLabel}</p>
                </div>
              ))}
            </div>
          </GlowCard>
        )}

        {/* TAB: RESOURCES (Screen 10) */}
        {insideTab === "resources" && (
          <div className="space-y-4">
            {/* Sub-groups */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9A9AB0]">Groups</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveSubGroup("All")}
                  className={`rounded-2xl border p-3 text-left text-xs font-bold transition-all cursor-pointer ${
                    activeSubGroup === "All"
                      ? "border-[var(--cera-orange)] bg-[#FF6A00]/15 text-white"
                      : "border-white/10 bg-[#12121A] text-[#B3B3C3]"
                  }`}
                >
                  <Users className="w-4 h-4 mb-1.5 text-[var(--cera-orange-text)]" />
                  All Groups
                </button>
                {selectedCircle.subGroupsJson.map((sg) => (
                  <button
                    key={sg.name}
                    type="button"
                    onClick={() => setActiveSubGroup(sg.name)}
                    className={`relative overflow-hidden rounded-2xl border h-20 text-left p-3 transition-all cursor-pointer ${
                      activeSubGroup === sg.name
                        ? "border-[var(--cera-orange)] ring-1 ring-[#FF6A00]/40"
                        : "border-white/10"
                    }`}
                  >
                    {sg.imageUrl && (
                      <img src={sg.imageUrl} alt={sg.name} className="absolute inset-0 w-full h-full object-cover" />
                    )}
                    <div className="absolute inset-0 bg-black/55" />
                    <div className="relative z-10">
                      <p className="text-xs font-bold text-white">{sg.name}</p>
                      {sg.memberCount && (
                        <p className="text-[10px] text-[#D8D8E4]">{sg.memberCount} members</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Shared Files */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9A9AB0]">Shared files</p>
                  <p className="text-[11px] text-[#7D7D90]">
                    {selectedCircle.myStatus === "joined" || selectedCircle.myRole === "owner"
                      ? "Any joined member or host can upload & share files here."
                      : "Join this Circle first to upload or share files."}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#9A9AB0] inline-flex items-center gap-1">
                    <Lock className="w-3 h-3 text-[var(--cera-orange-text)]" /> Members only
                  </span>
                  {(selectedCircle.myStatus === "joined" || selectedCircle.myRole === "owner") && (
                    <OrangeButton
                      className="px-3 py-1.5 text-xs"
                      onClick={() => {
                        setResSubGroup(selectedCircle.subGroupsJson[0]?.name || "General");
                        setResUploaded(null);
                        setShareOpen(true);
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" /> Share File
                    </OrangeButton>
                  )}
                </div>
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-[#7D7D90] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={resSearch}
                  onChange={(e) => setResSearch(e.target.value)}
                  placeholder="Search resources..."
                  className="w-full rounded-xl border border-white/15 bg-[#12121A] pl-10 pr-4 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
                />
              </div>
              <div className="space-y-2">
                {circleResources.length === 0 ? (
                  <p className="text-xs text-[#7D7D90] py-4 text-center">No resources in this group yet.</p>
                ) : (
                  circleResources.map((r) => (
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
                          href={r.downloadUrl || "/docs/seed/doc-lighting-checklist.pdf"}
                          download
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:border-[var(--cera-orange)] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" /> Download
                        </a>
                        {(selectedCircle.myRole === "owner" || r.uploadedByName === userName) && (
                          <button
                            type="button"
                            onClick={() => onDeleteResource(r.id)}
                            className="w-8 h-8 rounded-xl border border-white/10 flex items-center justify-center text-[#9A9AB0] hover:text-rose-400 hover:border-rose-400/40 cursor-pointer"
                            aria-label="Remove file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Share File Modal */}
            <ModalSheet
              open={shareOpen}
              onClose={() => setShareOpen(false)}
              title={`Share File • ${selectedCircle.name}`}
              subtitle="Uploaded files are visible to all joined members (includes built-in File Converter)."
            >
              <div className="space-y-3.5">
                <div>
                  <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Sub-Group</label>
                  <select
                    value={resSubGroup}
                    onChange={(e) => setResSubGroup(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
                  >
                    <option value="General">General</option>
                    {selectedCircle.subGroupsJson.map((sg) => (
                      <option key={sg.name} value={sg.name}>{sg.name}</option>
                    ))}
                  </select>
                </div>

                <FileUploadButton
                  label={resUploaded ? `Replace (${resUploaded.fileName})` : "Upload / Convert & Share File"}
                  bucketType="public"
                  category="circle_resources"
                  onUploaded={(up) => {
                    if (up.publicUrl) {
                      const ext = up.fileName.split(".").pop()?.toUpperCase() || "FILE";
                      const kb = up.sizeBytes ? `${Math.max(1, Math.round(up.sizeBytes / 1024))} KB` : "Uploaded";
                      setResUploaded({
                        fileName: up.fileName,
                        fileType: ext.slice(0, 10),
                        fileSize: kb,
                        downloadUrl: up.publicUrl,
                      });
                    }
                  }}
                />

                {resUploaded && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                    Ready to share: <strong>{resUploaded.fileName}</strong> ({resUploaded.fileSize})
                  </div>
                )}

                <label className="flex items-center gap-2 text-xs text-[#D8D8E4] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={resMembersOnly}
                    onChange={(e) => setResMembersOnly(e.target.checked)}
                    className="accent-[#FF6A00]"
                  />
                  Members only
                </label>

                <div className="flex justify-end gap-2 pt-1">
                  <OutlineButton onClick={() => setShareOpen(false)}>Cancel</OutlineButton>
                  <OrangeButton
                    disabled={!resUploaded || resSaving}
                    onClick={async () => {
                      if (!resUploaded) return;
                      setResSaving(true);
                      try {
                        await onAddResource({
                          groupId: selectedCircle.id,
                          ...resUploaded,
                          subGroup: resSubGroup,
                          membersOnly: resMembersOnly,
                        });
                        setShareOpen(false);
                        setResUploaded(null);
                      } finally {
                        setResSaving(false);
                      }
                    }}
                  >
                    {resSaving ? "Sharing..." : "Share to Circle"}
                  </OrangeButton>
                </div>
              </div>
            </ModalSheet>
          </div>
        )}
      </div>
    );
  }

  // DISCOVER / MY CIRCLES / MANAGING (Screen 06)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(
            [
              { id: "discover", label: "Discover" },
              { id: "my_circles", label: "My Circles" },
              { id: "managing", label: "Managing" },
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
        <OrangeButton className="px-4 py-2 text-xs" onClick={() => setCreateCircleOpen(true)}>
          <Sparkles className="w-3.5 h-3.5" /> Create with CERA
        </OrangeButton>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredCircles.length === 0 ? (
          <GlowCard className="p-6 text-center md:col-span-2">
            <p className="text-sm font-semibold text-white">No Circles in this view yet.</p>
            <p className="text-xs text-[#9A9AB0] mt-1">
              Explore public Circles or draft your own with CERA AI.
            </p>
          </GlowCard>
        ) : (
          filteredCircles.map((c) => (
            <GlowCard key={c.id} className="overflow-hidden flex flex-col">
              <div className="relative h-40 w-full">
                <img
                  src={c.coverUrl || "/images/seed/cover-indore-crew.jpg"}
                  alt={c.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E15] via-black/35 to-black/30" />
                <div className="absolute top-3 left-3 flex gap-1.5 items-center">
                  <span className="rounded-full bg-black/75 backdrop-blur-sm border border-white/15 px-2.5 py-0.5 text-[11px] font-bold" style={{ color: c.visibility === "public" ? "#6EE7B7" : "#FDBA74" }}>
                    {c.visibility === "public" ? "Public" : "Private"}
                  </span>
                  {c.isAiDrafted && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/75 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-semibold text-[#FFB27A] border border-[#FF6A00]/40">
                      <Sparkles className="w-3 h-3" /> CERA Setup
                    </span>
                  )}
                </div>
                <div className="absolute bottom-3 left-4 right-4">
                  <h3 className="text-lg font-bold text-white">{c.name}</h3>
                  <p className="text-xs text-[#D8D8E4]">
                    {c.memberCount.toLocaleString("en-IN")} {c.memberCount === 1 ? "member" : "members"} • {c.city}
                  </p>
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <p className="text-xs text-[#B3B3C3] line-clamp-2">{c.description}</p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[#9A9AB0]">Hosted by {c.hostName}</span>
                  <div className="flex gap-2">
                    {c.myStatus !== "joined" && (
                      <OutlineButton
                        className="px-3 py-1.5 text-xs"
                        onClick={async () => {
                          setBusyId(c.id);
                          await onToggleCircleMembership(c.id);
                          setBusyId(null);
                        }}
                        disabled={busyId === c.id}
                      >
                        {c.myStatus === "pending"
                          ? "Requested"
                          : c.visibility === "private"
                          ? "Request to join"
                          : "Join"}
                      </OutlineButton>
                    )}
                    <OutlineButton className="px-3 py-1.5 text-xs" onClick={() => setSelectedCircleId(c.id)}>
                      Preview
                    </OutlineButton>
                    <Link
                      href={`/c/${c.slug}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-[var(--cera-orange)] px-3.5 py-1.5 text-xs font-semibold text-white hover:brightness-110 transition-all"
                    >
                      Open <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </GlowCard>
          ))
        )}
      </div>

      {/* Create a Circle with CERA Modal (Screen 11) */}
      <ModalSheet open={createCircleOpen} onClose={() => setCreateCircleOpen(false)} title="Create a Circle with CERA">
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="rounded-2xl border border-[#FF6A00]/30 bg-[#FF6A00]/10 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                Describe your Circle
              </p>
              {aiDrafted && <CeraAiGeneratedBadge />}
            </div>
            <div className="flex gap-2">
              <input
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Start a Circle for Indore stage designers"
                className="flex-1 rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
              />
              <OrangeButton type="button" loading={aiLoading} onClick={applyAiDraft} className="px-3.5 py-2 text-xs whitespace-nowrap">
                {aiLoading ? "Drafting..." : "Draft with Gemini"}
              </OrangeButton>
            </div>
            {aiError && <p className="text-[11px] text-rose-400">{aiError}</p>}
            {aiModelNote && (
              <p className="text-[11px] text-emerald-300">{aiModelNote}</p>
            )}
            <p className="text-[11px] text-[#D8D8E4]">
              CERA calls live Gemini to draft your Circle name, rules, rituals, sub-groups &amp; toggles. Owner: <strong>{userName}</strong>.
            </p>
          </div>

          {newDescription && (
            <div>
              <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Description</label>
              <textarea
                rows={2}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
              />
            </div>
          )}

          <div>
            <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Circle Name</label>
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Mumbai AI Builders"
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2.5 text-sm font-semibold text-white outline-none focus:border-[var(--cera-orange)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Category / Industry</label>
              <select
                value={newIndustry}
                onChange={(e) => setNewIndustry(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
              >
                <option value="Events & Experiences">Events &amp; Experiences</option>
                <option value="Technology">Technology</option>
                <option value="Real Estate">Real Estate</option>
                <option value="Fashion">Fashion</option>
                {!["Events & Experiences", "Technology", "Real Estate", "Fashion"].includes(newIndustry) && newIndustry && (
                  <option value={newIndustry}>{newIndustry}</option>
                )}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">City</label>
              <input
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                placeholder="e.g. Mumbai"
                className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Rules</label>
            <input
              value={newRules}
              onChange={(e) => setNewRules(e.target.value)}
              placeholder="Ask before sharing client files. Respect members."
              className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
            />
          </div>

          {/* Explicit Public / Private Visibility Picker */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-[#9A9AB0] block">Visibility</label>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setNewVisibility("public");
                  setApprovalRequired(false);
                }}
                className={`rounded-xl border px-3 py-2.5 font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  newVisibility === "public"
                    ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200"
                    : "border-white/10 bg-[#12121A] text-[#9A9AB0] hover:text-white"
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> Public
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewVisibility("private");
                  setApprovalRequired(true);
                }}
                className={`rounded-xl border px-3 py-2.5 font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  newVisibility === "private"
                    ? "border-[var(--cera-orange)] bg-[#FF6A00]/15 text-white"
                    : "border-white/10 bg-[#12121A] text-[#9A9AB0] hover:text-white"
                }`}
              >
                <Lock className="w-3.5 h-3.5" /> Private
              </button>
            </div>
            <p className="text-[10px] text-[#7D7D90]">
              {newVisibility === "public"
                ? "Public: anyone signed in can browse and join immediately."
                : "Private: non-members see preview only — posts, files & members stay hidden until approved or invited."}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#12121A] px-3 py-2.5 cursor-pointer">
              <span className="text-[#D8D8E4]">Approval required</span>
              <input
                type="checkbox"
                checked={approvalRequired}
                onChange={(e) => setApprovalRequired(e.target.checked)}
                className="accent-[#FF6A00]"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#12121A] px-3 py-2.5 cursor-pointer">
              <span className="text-[#D8D8E4]">Discussions enabled</span>
              <input
                type="checkbox"
                checked={discussionsEnabled}
                onChange={(e) => setDiscussionsEnabled(e.target.checked)}
                className="accent-[#FF6A00]"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#12121A] px-3 py-2.5 cursor-pointer sm:col-span-2">
              <span className="text-[#D8D8E4]">Shared Resources library enabled</span>
              <input
                type="checkbox"
                checked={resourcesEnabled}
                onChange={(e) => setResourcesEnabled(e.target.checked)}
                className="accent-[#FF6A00]"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <OutlineButton type="button" onClick={() => setCreateCircleOpen(false)}>
              Cancel
            </OutlineButton>
            <OrangeButton type="submit" disabled={creating || !newName.trim()}>
              {creating ? "Creating..." : "Create Circle"}
            </OrangeButton>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
