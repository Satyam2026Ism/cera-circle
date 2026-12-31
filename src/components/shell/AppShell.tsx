"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  Calendar,
  Compass,
  Home,
  MessageSquare,
  Search,
  User,
  Users,
  Check,
  ChevronDown,
  LogOut,
  FileText,
  CheckSquare,
} from "lucide-react";
import { CeraSignatureEmblem, CeraWordmark } from "@/components/brand/CeraIcons";
import { ModalSheet, StatusBadge } from "@/components/ui/Primitives";
import { MePayload } from "@/types/cera";
import { cn, formatShortDate } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";

export type PrimaryTab = "circle" | "work" | "cera" | "explore" | "me";

export function AppShell({
  data,
  activeTab,
  onRefresh,
  children,
}: {
  data: MePayload;
  activeTab: PrimaryTab;
  onRefresh: () => Promise<void> | void;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [openDrawer, setOpenDrawer] = useState<
    "notifications" | "search" | "chat" | "calendar" | "context" | null
  >(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{
    tasks: Array<{ id: string; title: string; projectName: string; status: string }>;
    files: Array<{ id: string; name: string; folder: string }>;
    drafts: Array<{ id: string; title: string; goalType: string }>;
    listings: Array<{ id: string; title: string; ecosystemId: string }>;
  } | null>(null);
  const [searching, setSearching] = useState(false);
  const [switchingCtx, setSwitchingCtx] = useState(false);
  const [myCommunities, setMyCommunities] = useState<
    Array<{ id: string; name: string; slug: string; accentColor: string; visibility: string }>
  >([]);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/community", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.circles) return;
        const mine = (json.circles as Array<{
          id: string;
          name: string;
          slug: string;
          accentColor?: string;
          visibility: string;
          myStatus: string | null;
          myRole: string | null;
        }>).filter((c) => c.myStatus === "joined" || c.myRole === "owner");
        setMyCommunities(
          mine.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            accentColor: c.accentColor || "#FF6A00",
            visibility: c.visibility,
          }))
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const themeMode = data.control.settings?.themeMode || "dark";
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", themeMode);
  }, [themeMode]);

  const unreadCount = data.notifications.filter((n) => !n.isRead).length;
  const activeBusiness = data.businesses.find(
    (b) => b.id === data.activeContext.businessId
  );

  async function runSearch(query: string) {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults(null);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(
        `/api/v1/workspace?q=${encodeURIComponent(query.trim())}`
      );
      if (res.ok) {
        setSearchResults(await res.json());
      }
    } finally {
      setSearching(false);
    }
  }

  async function switchContext(
    contextType: "personal" | "business",
    businessId?: string
  ) {
    setSwitchingCtx(true);
    try {
      const res = await fetch("/api/v1/me/context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contextType,
          businessId: businessId || null,
        }),
      });
      if (res.ok) {
        setOpenDrawer(null);
        await onRefresh();
      }
    } finally {
      setSwitchingCtx(false);
    }
  }

  async function markAllNotificationsRead() {
    await fetch("/api/v1/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_notifications_read" }),
    });
    await onRefresh();
  }

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  const navItems: Array<{
    id: PrimaryTab;
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "work", label: "Home", href: "/work", icon: Home },
    { id: "circle", label: "Community", href: "/circle", icon: Users },
    { id: "cera", label: "CERA", href: "/cera", icon: User },
    { id: "explore", label: "Explore", href: "/explore", icon: Compass },
    { id: "me", label: "Me", href: "/me", icon: User },
  ];

  return (
    <div className="min-h-screen bg-[var(--cera-bg)] text-[var(--cera-text)] flex flex-col md:flex-row">
      {/* Desktop Left Sidebar Rail (Theme-Adaptive) */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[var(--cera-border)] bg-[var(--cera-sidebar-bg)] px-4 py-5 z-30">
        <div className="flex items-center justify-between px-2 mb-5">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <CeraWordmark />
          </Link>
          <StatusBadge
            label={data.storageProvider === "r2" ? "R2 Live" : "Local Store"}
            tone={data.storageProvider === "r2" ? "green" : "amber"}
          />
        </div>

        {/* Context Switcher Pill */}
        <button
          type="button"
          onClick={() => setOpenDrawer("context")}
          className="mb-5 w-full flex items-center justify-between gap-2 rounded-2xl border border-[var(--cera-border)] bg-[var(--cera-surface)] px-3 py-2.5 text-left hover:border-[#FF6B00]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/45 flex items-center justify-center shrink-0 text-[var(--cera-orange-text)]">
              {data.activeContext.type === "business" ? (
                <Building2 className="w-4 h-4" />
              ) : (
                <User className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cera-text-muted)]">
                Active Context
              </p>
              <p className="text-xs font-bold text-[var(--cera-text)] truncate">
                {data.activeContext.type === "business" && activeBusiness
                  ? activeBusiness.name
                  : data.personal.profile?.fullName || data.user.name}
              </p>
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-[var(--cera-text-muted)] shrink-0" />
        </button>

        {/* Primary 5 Tabs */}
        <nav className="space-y-1.5 flex-1">
          {navItems.map((item) => {
            const active =
              activeTab === item.id ||
              (item.id === "circle" && pathname === "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all border",
                  active
                    ? "cera-card-glow text-[var(--cera-text)]"
                    : "border-transparent text-[var(--cera-text-muted)] hover:bg-[var(--cera-surface-elevated)] hover:border-[var(--cera-border)] hover:text-[var(--cera-text)]"
                )}
              >
                {item.id === "cera" ? (
                  <CeraSignatureEmblem size={24} glow={active} />
                ) : (
                  <Icon
                    className={cn(
                      "w-4 h-4",
                      active
                        ? "text-[var(--cera-orange-text)]"
                        : "text-[var(--cera-text-muted)]"
                    )}
                  />
                )}
                <span>{item.label}</span>
              </Link>
            );
          })}

          {/* My Communities Switcher */}
          <div className="pt-4 mt-2 border-t border-[var(--cera-border)] space-y-1.5">
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--cera-text-muted)]">
                My Communities
              </span>
              <Link
                href="/?section=circles&create=1"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent("cera:open-create-community"));
                }}
                className="text-[10px] font-bold text-[var(--cera-orange-text)] hover:underline"
              >
                + New
              </Link>
            </div>
            {myCommunities.length === 0 ? (
              <p className="px-2 text-[11px] text-[var(--cera-text-subtle)]">
                Join or create one
              </p>
            ) : (
              <div className="space-y-0.5 max-h-40 overflow-y-auto pr-0.5">
                {myCommunities.map((c) => {
                  const href = `/c/${c.slug}`;
                  const isActive = pathname === href;
                  return (
                    <Link
                      key={c.id}
                      href={href}
                      className={cn(
                        "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                        isActive
                          ? "bg-[#FF6B00]/16 text-[var(--cera-text)] font-semibold"
                          : "text-[var(--cera-text-muted)] hover:bg-[var(--cera-surface-elevated)] hover:text-[var(--cera-text)]"
                      )}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: c.accentColor }}
                      />
                      <span className="truncate">{c.name}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        <div className="pt-4 pb-16 border-t border-[var(--cera-border)] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--cera-text)] truncate">
              {data.user.name}
            </p>
            <p className="text-[11px] text-[var(--cera-text-muted)] truncate">
              {data.user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign Out"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--cera-text-muted)] hover:border-rose-500/50 hover:text-rose-500 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Universal Top Header */}
        <header className="sticky top-0 z-30 h-14 bg-[var(--cera-header-bg)] backdrop-blur-md border-b border-[var(--cera-border)] px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpenDrawer("notifications")}
              className="relative p-2 rounded-full hover:bg-[var(--cera-surface-elevated)] text-[var(--cera-text)] transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 rounded-full bg-[#FF6B00] px-1 text-[10px] font-bold text-white flex items-center justify-center shadow-[0_0_8px_#FF6B00]">
                  {unreadCount}
                </span>
              )}
            </button>

            <span className="md:hidden h-4 w-px bg-[var(--cera-border)]" />

            <Link href="/work" className="md:hidden">
              <CeraWordmark compact />
            </Link>

            <button
              type="button"
              onClick={() => setOpenDrawer("context")}
              className="hidden sm:inline-flex md:hidden items-center gap-1.5 rounded-full border border-[var(--cera-border)] bg-[var(--cera-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cera-text)]"
            >
              {data.activeContext.type === "business" && activeBusiness
                ? activeBusiness.name
                : "Personal"}
              <ChevronDown className="w-3 h-3" />
            </button>

            <div className="hidden md:flex items-center gap-2 text-xs text-[var(--cera-text-muted)]">
              <span className="inline-block w-2 h-2 rounded-full bg-[#FF6B00]" />
              <span>
                Context:{" "}
                <strong className="text-[var(--cera-text)]">
                  {data.activeContext.type === "business" && activeBusiness
                    ? `${activeBusiness.name} (Business)`
                    : "Personal Identity"}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setOpenDrawer("search")}
              className="p-2 rounded-full hover:bg-[var(--cera-surface-elevated)] text-[var(--cera-text)] transition-colors cursor-pointer"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setOpenDrawer("chat")}
              className="p-2 rounded-full hover:bg-[var(--cera-surface-elevated)] text-[var(--cera-text)] transition-colors cursor-pointer"
              aria-label="Chat"
            >
              <MessageSquare className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setOpenDrawer("calendar")}
              className="p-2 rounded-full hover:bg-[var(--cera-surface-elevated)] text-[var(--cera-text)] transition-colors cursor-pointer"
              aria-label="Calendar"
            >
              <Calendar className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Mobile Active Context Strip */}
        <div className="md:hidden px-4 pt-2.5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setOpenDrawer("context")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cera-border)] bg-[var(--cera-surface)] px-3 py-1 text-[11px] font-medium text-[var(--cera-text-muted)] hover:border-[#FF6B00]/50 cursor-pointer"
          >
            {data.activeContext.type === "business" ? (
              <Building2 className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
            ) : (
              <User className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
            )}
            <span className="text-[var(--cera-text)] font-semibold truncate max-w-[180px]">
              {data.activeContext.type === "business" && activeBusiness
                ? activeBusiness.name
                : "Personal Workspace"}
            </span>
            <ChevronDown className="w-3 h-3" />
          </button>
          <span className="text-[11px] font-medium text-[var(--cera-text-subtle)]">
            Strictly Yours
          </span>
        </div>

        {/* Main View Canvas */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-28 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed 5-Tab Bottom Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--cera-border)] bg-[var(--cera-nav-bg)] backdrop-blur-lg px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5">
        <div className="grid grid-cols-5 items-end max-w-md mx-auto">
          {navItems.map((item) => {
            const active =
              activeTab === item.id ||
              (item.id === "circle" && pathname === "/");
            const Icon = item.icon;

            if (item.id === "cera") {
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex flex-col items-center justify-center -mt-6 relative group"
                >
                  <div
                    className={cn(
                      "w-14 h-14 rounded-full flex items-center justify-center border-2 transition-all bg-[var(--cera-surface)]",
                      active
                        ? "border-[#FF6B00] shadow-[0_0_24px_rgba(255,107,0,0.65)]"
                        : "border-[#FF6B00]/75 shadow-[0_0_16px_rgba(255,107,0,0.4)]"
                    )}
                  >
                    <CeraSignatureEmblem size={34} glow />
                  </div>
                  <span
                    className={cn(
                      "text-[10px] font-bold mt-1 tracking-wide",
                      active
                        ? "text-[var(--cera-orange-text)]"
                        : "text-[var(--cera-text)]"
                    )}
                  >
                    CERA
                  </span>
                </Link>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                className="flex flex-col items-center justify-center py-1 gap-1"
              >
                <Icon
                  className={cn(
                    "w-5 h-5 transition-colors",
                    active ? "text-[#FF6B00]" : "text-[var(--cera-text-muted)]"
                  )}
                />
                <span
                  className={cn(
                    "text-[10px] font-medium",
                    active
                      ? "text-[var(--cera-orange-text)] font-bold"
                      : "text-[var(--cera-text-muted)]"
                  )}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Context Switcher Sheet */}
      <ModalSheet
        open={openDrawer === "context"}
        onClose={() => setOpenDrawer(null)}
        title="Switch Active Context"
        subtitle="Personal files, tasks, notifications, and CERA profile never mix with Business records."
      >
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={switchingCtx}
            onClick={() => switchContext("personal")}
            className={cn(
              "w-full flex items-center justify-between rounded-2xl border p-3.5 text-left transition-all cursor-pointer",
              data.activeContext.type === "personal"
                ? "cera-card-glow"
                : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)]"
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#FF6B00]/15 flex items-center justify-center text-[var(--cera-orange-text)]">
                <User className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--cera-text)]">
                  {data.personal.profile?.fullName || data.user.name}
                </p>
                <p className="text-xs text-[var(--cera-text-muted)]">
                  Personal Identity & Private Workspace
                </p>
              </div>
            </div>
            {data.activeContext.type === "personal" && (
              <Check className="w-4 h-4 text-[var(--cera-orange-text)]" />
            )}
          </button>

          {data.businesses.map((biz) => {
            const isActive =
              data.activeContext.type === "business" &&
              data.activeContext.businessId === biz.id;
            return (
              <button
                key={biz.id}
                type="button"
                disabled={switchingCtx}
                onClick={() => switchContext("business", biz.id)}
                className={cn(
                  "w-full flex items-center justify-between rounded-2xl border p-3.5 text-left transition-all cursor-pointer",
                  isActive
                    ? "cera-card-glow"
                    : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)]"
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[var(--cera-surface-elevated)] border border-[var(--cera-border)] flex items-center justify-center overflow-hidden">
                    {biz.logoUrl ? (
                      <img
                        src={biz.logoUrl}
                        alt={biz.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Building2 className="w-5 h-5 text-[var(--cera-orange-text)]" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-[var(--cera-text)]">
                        {biz.name}
                      </p>
                      <StatusBadge label={biz.myRole} tone="orange" />
                    </div>
                    <p className="text-xs text-[var(--cera-text-muted)]">
                      {biz.industry}
                    </p>
                  </div>
                </div>
                {isActive && (
                  <Check className="w-4 h-4 text-[var(--cera-orange-text)]" />
                )}
              </button>
            );
          })}

          <Link
            href="/me?section=business&screen=create"
            onClick={() => setOpenDrawer(null)}
            className="block text-center rounded-full border border-dashed border-[#FF6B00]/60 py-2.5 text-xs font-semibold text-[var(--cera-orange-text)] hover:bg-[#FF6B00]/10"
          >
            + Add Business Identity
          </Link>
        </div>
      </ModalSheet>

      {/* Notifications Drawer */}
      <ModalSheet
        open={openDrawer === "notifications"}
        onClose={() => setOpenDrawer(null)}
        title="Notifications"
        subtitle={`Scoped to ${
          data.activeContext.type === "business" && activeBusiness
            ? activeBusiness.name
            : "Personal Workspace"
        }`}
      >
        <div className="flex justify-end">
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="text-xs font-semibold text-[var(--cera-orange-text)] hover:underline cursor-pointer"
          >
            Mark all as read
          </button>
        </div>
        {data.notifications.length === 0 ? (
          <p className="text-xs text-[var(--cera-text-muted)] py-6 text-center">
            No notifications in this context yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {data.notifications.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "rounded-xl border p-3",
                  n.isRead
                    ? "border-[var(--cera-border)] bg-[var(--cera-nested-bg)]"
                    : "border-[#FF6B00]/55 bg-[#FF6B00]/10"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[var(--cera-text)]">
                    {n.title}
                  </p>
                  <span className="text-[11px] text-[var(--cera-text-muted)]">
                    {formatShortDate(n.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-[var(--cera-text-muted)] mt-1">
                  {n.body}
                </p>
              </div>
            ))}
          </div>
        )}
      </ModalSheet>

      {/* Context-Isolated Global Search Drawer */}
      <ModalSheet
        open={openDrawer === "search"}
        onClose={() => setOpenDrawer(null)}
        title="Global Search"
        subtitle={`Searches strictly inside ${
          data.activeContext.type === "business" && activeBusiness
            ? activeBusiness.name
            : "Personal Workspace"
        } (zero cross-context leakage)`}
      >
        <div className="flex items-center gap-2 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2.5 focus-within:border-[#FF6B00]">
          <Search className="w-4 h-4 text-[var(--cera-text-muted)]" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => runSearch(e.target.value)}
            placeholder="Search tasks, files, CERA drafts, listings..."
            className="w-full bg-transparent text-sm text-[var(--cera-text)] outline-none"
          />
        </div>
        {searching && (
          <p className="text-xs text-[var(--cera-text-muted)]">Searching...</p>
        )}
        {searchResults && (
          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--cera-text-muted)] mb-1.5">
                Files ({searchResults.files.length})
              </p>
              {searchResults.files.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center gap-2 text-xs py-1.5 border-b border-[var(--cera-border)]/50"
                >
                  <FileText className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  <span>{f.name}</span>
                  <span className="text-[var(--cera-text-muted)] ml-auto">
                    {f.folder}
                  </span>
                </div>
              ))}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--cera-text-muted)] mb-1.5">
                Tasks ({searchResults.tasks.length})
              </p>
              {searchResults.tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center gap-2 text-xs py-1.5 border-b border-[var(--cera-border)]/50"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{t.title}</span>
                  <span className="text-[var(--cera-text-muted)] ml-auto">
                    {t.projectName}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </ModalSheet>

      {/* Contextual Chat Drawer */}
      <ModalSheet
        open={openDrawer === "chat"}
        onClose={() => setOpenDrawer(null)}
        title="Contextual Chat"
        subtitle="Phase 1 Preview — conversations stay tied to exact Tasks, Projects, or Enquiries."
      >
        <div className="space-y-2.5">
          <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">CERA Onboarding Assistant</span>
              <StatusBadge label="Active" tone="green" />
            </div>
            <p className="text-xs text-[var(--cera-text-muted)] mt-1">
              Use CERA Identity inside Me to configure what CERA remembers and
              control permissions.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">
                Explore & Vendor Enquiries
              </span>
              <StatusBadge label="Phase 1 Manual" tone="amber" />
            </div>
            <p className="text-xs text-[var(--cera-text-muted)] mt-1">
              Real-time team & vendor threads unlock in Phase 2 while keeping
              external vendor views isolated from internal budgets.
            </p>
          </div>
        </div>
      </ModalSheet>

      {/* Visual Calendar Drawer */}
      <ModalSheet
        open={openDrawer === "calendar"}
        onClose={() => setOpenDrawer(null)}
        title="Schedule & Deadlines"
        subtitle="Tasks and deadlines in your active workspace context."
      >
        {data.workspace.tasks.length === 0 ? (
          <p className="text-xs text-[var(--cera-text-muted)] py-6 text-center">
            No scheduled task deadlines yet. Add a task in Work or CERA.
          </p>
        ) : (
          <div className="space-y-2">
            {data.workspace.tasks.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3"
              >
                <div>
                  <p className="text-xs font-bold">{t.title}</p>
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    {t.projectName} • {t.executionMethod.replace(/_/g, " ")}
                  </p>
                </div>
                <StatusBadge
                  label={t.deadline || t.status}
                  tone={t.status === "completed" ? "green" : "orange"}
                />
              </div>
            ))}
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
