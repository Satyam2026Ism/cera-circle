"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  Plus,
  Send,
  Share2,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { CeraSignatureEmblem } from "@/components/brand/CeraIcons";
import {
  FileUploadButton,
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
  ToastBanner,
} from "@/components/ui/Primitives";
import type { CirclePostRecord, MePayload } from "@/types/cera";
import { CIRCLE_FEED_ITEMS } from "@/lib/constants";
import { matchCircleDiscovery } from "@/lib/circle-matching";
import { formatShortDate } from "@/lib/utils";

export function CircleTab({
  data,
  onRefresh,
}: {
  data: MePayload;
  onRefresh?: () => Promise<void>;
}) {
  const [feedView, setFeedView] = useState<
    "All" | "Events" | "Industry" | "Ideas" | "Opportunities" | "Community"
  >("All");
  const [communityFilter, setCommunityFilter] = useState<
    "all" | "communities" | "people" | "opportunities"
  >("all");
  const [heroIdx, setHeroIdx] = useState(0);

  const [composeOpen, setComposeOpen] = useState(false);
  const [postCat, setPostCat] = useState<"Events" | "Industry" | "Ideas" | "Opportunities">(
    "Events"
  );
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postTags, setPostTags] = useState("#BrandActivation #EventExecution");
  const [postMedia, setPostMedia] = useState<
    Array<{ id: string; url: string; caption?: string }>
  >([]);
  const [linkedProjId, setLinkedProjId] = useState("");

  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const firstName = (
    data.personal.profile?.fullName ||
    data.user.name ||
    "Friend"
  ).split(" ")[0];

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

  const dbPosts: CirclePostRecord[] = data.circle?.posts || [];
  const connectedKeys = new Set(
    (data.circle?.connections || []).map((c) => c.targetKey)
  );

  const activeBiz =
    data.activeContext.type === "business"
      ? data.businesses.find((b) => b.id === data.activeContext.businessId)
      : null;

  const discovery = matchCircleDiscovery({
    industries: activeBiz
      ? [activeBiz.industry]
      : data.personal.profile?.selectedIndustries?.length
      ? data.personal.profile.selectedIndustries
      : data.personal.profile?.industry
      ? [data.personal.profile.industry]
      : [],
    roleOrHeadline: activeBiz
      ? `${activeBiz.name} ${activeBiz.shortDescription}`
      : data.personal.profile?.designation || "",
    skills: activeBiz
      ? activeBiz.serviceCategories
      : data.personal.skills.map((s) => s.name),
    dbProfiles: data.circle?.discoveredProfiles || [],
    dbBusinesses: data.circle?.discoveredBusinesses || [],
    dbListings: data.circle?.discoveredListings || [],
  });

  const filteredPosts =
    feedView === "All"
      ? dbPosts
      : dbPosts.filter(
          (p) => p.category.toLowerCase() === feedView.toLowerCase()
        );

  const visibleFallbackFeed =
    feedView === "All"
      ? CIRCLE_FEED_ITEMS
      : CIRCLE_FEED_ITEMS.filter((f) => f.category === feedView);

  async function publishPost(e: React.FormEvent) {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) return;
    setBusy(true);
    try {
      const hashtagsJson = postTags
        .split(/\s+/)
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch("/api/v1/circle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_post",
          category: postCat,
          tag: linkedProjId ? "Case Highlight" : "Event Highlight",
          title: postTitle.trim(),
          content: postContent.trim(),
          hashtagsJson,
          mediaJson: postMedia,
          linkedProjectId: linkedProjId || null,
        }),
      });
      if (res.ok) {
        setComposeOpen(false);
        setPostTitle("");
        setPostContent("");
        setPostMedia([]);
        await onRefresh?.();
        setToast("Update published cleanly to Circle Feed!");
      }
    } finally {
      setBusy(false);
    }
  }

  async function toggleLike(postId: string) {
    await fetch("/api/v1/circle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_like", postId }),
    });
    await onRefresh?.();
  }

  async function submitComment(postId: string) {
    if (!commentText.trim()) return;
    setBusy(true);
    try {
      await fetch("/api/v1/circle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_comment",
          postId,
          content: commentText.trim(),
        }),
      });
      setCommentText("");
      await onRefresh?.();
      setToast("Comment posted");
    } finally {
      setBusy(false);
    }
  }

  async function toggleConnection(
    targetKey: string,
    targetType: "person" | "community" | "opportunity",
    targetName: string,
    targetSubtitle: string
  ) {
    const res = await fetch("/api/v1/circle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_connection",
        targetKey,
        targetType,
        targetName,
        targetSubtitle,
        status: targetType === "community" ? "joined" : "connected",
      }),
    });
    if (res.ok) {
      const json = await res.json().catch(() => ({}));
      await onRefresh?.();
      setToast(
        json.connected === false
          ? `Removed ${targetName}`
          : targetType === "community"
          ? `Joined ${targetName}!`
          : `Connected with ${targetName}!`
      );
    }
  }

  return (
    <div className="space-y-4">
      {/* Greeting & Create Post CTA */}
      <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Good Morning, {firstName}
          </h1>
          <p className="text-xs text-[var(--cera-text-muted)]">
            Your workspace feed, event highlights, communities &amp; next best actions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/me"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#FF6B00]/45 bg-[#FF6B00]/10 px-3 py-1.5 text-xs font-semibold text-[var(--cera-orange-text)]"
          >
            ME {data.personal.completeness}%
          </Link>
          <OrangeButton
            onClick={() => setComposeOpen(true)}
            className="px-3.5 py-1.5 text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Create Post
          </OrangeButton>
        </div>
      </div>

      {/* Featured Banner Carousel */}
      <GlowCard glow className="overflow-hidden relative">
        <div className="h-40 sm:h-48 bg-gradient-to-br from-[#1C120B] via-[#3A1E08] to-[#0E1118] p-5 flex flex-col justify-between relative">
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
              <p className="text-xs font-bold">Ask CERA</p>
              <p className="text-[10px] text-[var(--cera-text-muted)]">Voice &amp; AI Plans</p>
            </div>
          </GlowCard>
        </Link>
        <Link href="/work">
          <GlowCard className="p-3 flex items-center gap-2.5 hover:border-[#FF6B00]/50">
            <CheckCircle2 className="w-5 h-5 text-[var(--cera-orange-text)]" />
            <div>
              <p className="text-xs font-bold">Work &amp; Projects</p>
              <p className="text-[10px] text-[var(--cera-text-muted)]">
                {data.workspace.projects?.length || 0} projects • {data.workspace.tasks.length} tasks
              </p>
            </div>
          </GlowCard>
        </Link>
        <Link href="/explore">
          <GlowCard className="p-3 flex items-center gap-2.5 hover:border-[#FF6B00]/50">
            <TrendingUp className="w-5 h-5 text-[var(--cera-orange-text)]" />
            <div>
              <p className="text-xs font-bold">Explore</p>
              <p className="text-[10px] text-[var(--cera-text-muted)]">9 ecosystems</p>
            </div>
          </GlowCard>
        </Link>
        <Link href="/me">
          <GlowCard className="p-3 flex items-center gap-2.5 hover:border-[#FF6B00]/50">
            <Sparkles className="w-5 h-5 text-[var(--cera-orange-text)]" />
            <div>
              <p className="text-xs font-bold">My Identity</p>
              <p className="text-[10px] text-[var(--cera-text-muted)]">Profile &amp; Storage</p>
            </div>
          </GlowCard>
        </Link>
      </div>

      {/* Circle Feed / Community Sub-Tab Pills (Execution V09) */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {(["All", "Events", "Industry", "Ideas", "Opportunities", "Community"] as const).map(
            (pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => setFeedView(pill)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold border cursor-pointer transition-all whitespace-nowrap ${
                  feedView === pill
                    ? "cera-pill-active-white"
                    : "bg-[var(--cera-surface)] text-[var(--cera-text-muted)] border-[var(--cera-border)]"
                }`}
              >
                {pill}
              </button>
            )
          )}
        </div>

        {/* COMMUNITY VIEW: Dynamically matched to Profile / Skills & Live DB */}
        {feedView === "Community" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: "all", label: "All Matched" },
                    { id: "communities", label: "Communities" },
                    { id: "people", label: "People" },
                    { id: "opportunities", label: "Opportunities" },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setCommunityFilter(sub.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold border cursor-pointer ${
                      communityFilter === sub.id
                        ? "border-[#FF6B00] bg-[#FF6B00]/16 text-[var(--cera-text)]"
                        : "border-[var(--cera-border)] bg-[var(--cera-surface)] text-[var(--cera-text-muted)]"
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
              <StatusBadge
                label={
                  discovery.hasLiveDbMatches
                    ? `Matched: ${discovery.primaryIndustry} • Live Network`
                    : `Matched: ${discovery.primaryIndustry}`
                }
                tone="green"
              />
            </div>

            {(communityFilter === "all" || communityFilter === "communities") && (
              <div className="space-y-2.5">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  Communities for You
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {discovery.communities.slice(0, 6).map((c) => {
                    const joined = connectedKeys.has(c.key);
                    return (
                      <GlowCard key={c.key} className="overflow-hidden">
                        <img src={c.img} alt={c.title} className="w-full h-24 object-cover" />
                        <div className="p-3 space-y-2">
                          <div className="flex items-start justify-between gap-1.5">
                            <p className="text-xs font-bold truncate">{c.title}</p>
                            {c.matchReason && (
                              <StatusBadge label={c.matchReason} tone="amber" />
                            )}
                          </div>
                          <p className="text-[10px] text-[var(--cera-text-muted)]">
                            {c.subtitle}
                          </p>
                          <OutlineButton
                            glow={!joined}
                            onClick={() =>
                              toggleConnection(c.key, "community", c.title, c.subtitle)
                            }
                            className="w-full py-1.5 text-[11px]"
                          >
                            {joined ? "Joined ✓" : "Join Community"}
                          </OutlineButton>
                        </div>
                      </GlowCard>
                    );
                  })}
                </div>
              </div>
            )}

            {(communityFilter === "all" || communityFilter === "people") && (
              <div className="space-y-2.5">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  People You Should Connect With
                </p>
                <div className="space-y-2">
                  {discovery.people.map((peer) => {
                    const connected = connectedKeys.has(peer.key);
                    return (
                      <GlowCard
                        key={peer.key}
                        className="p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {peer.profileHref ? (
                              <Link
                                href={peer.profileHref}
                                className="text-xs font-bold hover:text-[var(--cera-orange-text)] truncate"
                              >
                                {peer.name}
                              </Link>
                            ) : (
                              <p className="text-xs font-bold truncate">{peer.name}</p>
                            )}
                            {peer.isLiveDb && <StatusBadge label="Live Member" tone="green" />}
                            {peer.verified && <StatusBadge label="Verified" tone="orange" />}
                            {!peer.isLiveDb && peer.matchReason && (
                              <StatusBadge label={peer.matchReason} tone="neutral" />
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--cera-text-muted)] truncate">
                            {peer.subtitle}
                          </p>
                        </div>
                        <OrangeButton
                          onClick={() =>
                            toggleConnection(peer.key, "person", peer.name, peer.subtitle)
                          }
                          className="px-3 py-1.5 text-[11px] shrink-0"
                        >
                          <UserPlus className="w-3 h-3" />
                          {connected ? "Connected ✓" : "Connect"}
                        </OrangeButton>
                      </GlowCard>
                    );
                  })}
                </div>
              </div>
            )}

            {(communityFilter === "all" || communityFilter === "opportunities") && (
              <div className="space-y-2.5">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  Businesses &amp; Opportunities Matched to You
                </p>
                <div className="space-y-2">
                  {discovery.opportunities.map((opp) => {
                    const connected = connectedKeys.has(opp.key);
                    return (
                      <GlowCard
                        key={opp.key}
                        className="p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {opp.profileHref ? (
                              <Link
                                href={opp.profileHref}
                                className="text-xs font-bold hover:text-[var(--cera-orange-text)] truncate"
                              >
                                {opp.name}
                              </Link>
                            ) : (
                              <p className="text-xs font-bold truncate">{opp.name}</p>
                            )}
                            {opp.isLiveDb && <StatusBadge label="Live Platform" tone="green" />}
                            {opp.matchReason && (
                              <StatusBadge label={opp.matchReason} tone="amber" />
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--cera-text-muted)] truncate">
                            {opp.subtitle}
                          </p>
                        </div>
                        <OrangeButton
                          onClick={() =>
                            toggleConnection(opp.key, "opportunity", opp.name, opp.subtitle)
                          }
                          className="px-3 py-1.5 text-[11px] shrink-0"
                        >
                          <UserPlus className="w-3 h-3" />
                          {connected ? "Connected ✓" : "Connect"}
                        </OrangeButton>
                      </GlowCard>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Real & Sample DB Posts (Execution V09) */}
            {filteredPosts.map((post) => {
              const liked = (post.likedByUserIds || []).includes(data.user.id);
              const isCommentsOpen = commentPostId === post.id;
              return (
                <GlowCard key={post.id} glow={post.isSampleDemo} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CeraSignatureEmblem size={28} glow={post.isVerifiedAuthor} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs font-bold truncate">{post.authorName}</p>
                          {post.isVerifiedAuthor && (
                            <StatusBadge label="Verified" tone="green" />
                          )}
                          {post.isSampleDemo && (
                            <StatusBadge label="Sample Highlight" tone="amber" />
                          )}
                        </div>
                        <p className="text-[10px] text-[var(--cera-text-muted)] truncate">
                          {post.authorRoleLabel} • {formatShortDate(post.createdAt)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge label={post.tag} tone="orange" />
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-bold">{post.title}</h4>
                    <p className="text-xs text-[var(--cera-text-muted)] leading-relaxed">
                      {post.content}
                    </p>
                    {post.hashtagsJson.length > 0 && (
                      <p className="text-[11px] text-[var(--cera-orange-text)] font-medium">
                        {post.hashtagsJson.join(" ")}
                      </p>
                    )}
                  </div>

                  {post.mediaJson.length > 0 && (
                    <div
                      className={`grid gap-2 ${
                        post.mediaJson.length > 1 ? "grid-cols-2" : "grid-cols-1"
                      }`}
                    >
                      {post.mediaJson.slice(0, 4).map((m) => (
                        <div
                          key={m.id}
                          className="rounded-xl overflow-hidden border border-[var(--cera-border)] bg-black/30"
                        >
                          <img
                            src={m.url}
                            alt={m.caption || post.title}
                            className="w-full h-36 object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Like | Comment | Share Action Strip */}
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--cera-border)] text-xs">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => toggleLike(post.id)}
                        className={`inline-flex items-center gap-1 cursor-pointer ${
                          liked ? "text-[#FF6B00] font-bold" : "text-[var(--cera-text-muted)]"
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${liked ? "fill-current" : ""}`} />
                        {post.likesCount}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCommentPostId(isCommentsOpen ? null : post.id)
                        }
                        className="inline-flex items-center gap-1 text-[var(--cera-text-muted)] hover:text-[var(--cera-text)] cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        {post.commentsCount} Replies
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/v1/circle", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "share_bump", postId: post.id }),
                          });
                          navigator.clipboard?.writeText(window.location.href);
                          await onRefresh?.();
                          setToast("Link copied & share logged");
                        }}
                        className="inline-flex items-center gap-1 text-[var(--cera-text-muted)] hover:text-[var(--cera-text)] cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        {post.sharesCount}
                      </button>
                    </div>
                    {post.linkedProjectId && (
                      <Link
                        href="/work"
                        className="text-[11px] font-semibold text-[var(--cera-orange-text)] hover:underline"
                      >
                        View Case in Work →
                      </Link>
                    )}
                  </div>

                  {/* Nested Comments Thread */}
                  {isCommentsOpen && (
                    <div className="space-y-2 pt-2 border-t border-[var(--cera-border)]/60">
                      {post.comments.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-2 text-xs"
                        >
                          <p className="font-bold">
                            {c.authorName}{" "}
                            <span className="text-[10px] font-normal text-[var(--cera-text-muted)]">
                              • {c.authorRoleLabel}
                            </span>
                          </p>
                          <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                            {c.content}
                          </p>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <input
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Write a reply..."
                          className="flex-1 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-1.5 text-xs outline-none"
                        />
                        <OrangeButton
                          loading={busy}
                          onClick={() => submitComment(post.id)}
                          className="px-3 py-1.5 text-xs"
                        >
                          <Send className="w-3 h-3" />
                        </OrangeButton>
                      </div>
                    </div>
                  )}
                </GlowCard>
              );
            })}

            {/* Starter Curated Feed Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {visibleFallbackFeed.map((item, index) => (
                <GlowCard key={item.id} glow={index === 0 && filteredPosts.length === 0} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CeraSignatureEmblem size={22} />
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
        )}
      </div>

      {/* Create Post Modal (Execution V09) */}
      <ModalSheet
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Create Circle Post (V09)"
        subtitle="Share event highlights, project stories, and opportunities with your network."
      >
        <form onSubmit={publishPost} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={postCat}
              onChange={(e) => setPostCat(e.target.value as typeof postCat)}
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
            >
              <option value="Events">Events</option>
              <option value="Industry">Industry</option>
              <option value="Ideas">Ideas</option>
              <option value="Opportunities">Opportunities</option>
            </select>
            <select
              value={linkedProjId}
              onChange={(e) => setLinkedProjId(e.target.value)}
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
            >
              <option value="">No Linked Project</option>
              {(data.workspace.projects || []).map((p) => (
                <option key={p.id} value={p.id}>
                  Case: {p.name}
                </option>
              ))}
            </select>
          </div>

          <input
            required
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
            placeholder="Post Title / Highlight Headline"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs outline-none"
          />

          <textarea
            required
            rows={4}
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            placeholder="Share outcomes, highlights, behind-the-scenes execution, or collaboration calls..."
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs outline-none"
          />

          <input
            value={postTags}
            onChange={(e) => setPostTags(e.target.value)}
            placeholder="#Hashtags (space separated)"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
          />

          <div className="space-y-2">
            <FileUploadButton
              label="Add Photos (Cloudflare R2)"
              accept="image/*"
              bucketType="public"
              category="circle-posts"
              contextType={data.activeContext.type}
              businessId={data.activeContext.businessId}
              onUploaded={(up) => {
                if (up.publicUrl) {
                  setPostMedia((prev) => [
                    ...prev,
                    { id: `pm_${Date.now()}`, url: up.publicUrl!, caption: up.fileName },
                  ]);
                }
              }}
            />
            {postMedia.length > 0 && (
              <div className="flex gap-2 overflow-x-auto">
                {postMedia.map((m) => (
                  <div
                    key={m.id}
                    className="w-16 h-16 rounded-lg overflow-hidden border border-[var(--cera-border)] shrink-0 flex items-center justify-center"
                  >
                    <img src={m.url} alt={m.caption || "Photo"} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <OrangeButton type="submit" loading={busy} className="w-full py-2.5 text-xs">
            <ImageIcon className="w-3.5 h-3.5" /> Publish to Circle Feed →
          </OrangeButton>
        </form>
      </ModalSheet>

      <ToastBanner message={toast} onClear={() => setToast(null)} />
    </div>
  );
}
