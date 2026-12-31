"use client";

import React, { useState } from "react";
import {
  Check,
  Link2,
  Mail,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
} from "lucide-react";
import {
  ModalSheet,
  OrangeButton,
  OutlineButton,
  ShareChannelBar,
  StatusBadge,
} from "@/components/ui/Primitives";
import type { CircleGroupInviteItem, CircleGroupRecord } from "@/types/cera";

export function InviteMembersModal({
  open,
  onClose,
  group,
  invites,
  onRefresh,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  group: CircleGroupRecord;
  invites: CircleGroupInviteItem[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [tab, setTab] = useState<"link" | "direct" | "email">("link");
  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  // Direct user search state
  const [searchQ, setSearchQ] = useState("");
  const [searchResults, setSearchResults] = useState<
    Array<{ userId: string; name: string; email: string; designation: string; avatarUrl: string }>
  >([]);
  const [directRole, setDirectRole] = useState<"member" | "host">("member");
  const [searching, setSearching] = useState(false);

  // Email invite state
  const [inviteEmail, setInviteEmail] = useState("");
  const [emailRole, setEmailRole] = useState<"member" | "host">("member");
  const [sending, setSending] = useState(false);
  const [rotating, setRotating] = useState(false);

  const shareUrl = `${origin}/c/${group.slug}?invite=${encodeURIComponent(group.inviteCode)}`;

  async function runSearch(q: string) {
    setSearchQ(q);
    if (q.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(
        `/api/v1/community/manage?userSearch=${encodeURIComponent(q.trim())}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = await res.json();
        setSearchResults(json.users || []);
      }
    } finally {
      setSearching(false);
    }
  }

  async function addDirect(userId: string, name: string) {
    const res = await fetch("/api/v1/community/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_member_direct",
        groupId: group.id,
        userId,
        role: directRole,
      }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok) {
      onToast(`Added ${name} as ${directRole}!`);
      await onRefresh();
    } else {
      onToast(json?.error || "Could not add member");
    }
  }

  async function sendEmailInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/v1/community/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "invite_by_email",
          groupId: group.id,
          email: inviteEmail.trim(),
          role: emailRole,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setInviteEmail("");
        onToast(
          json?.emailSent
            ? "Invite email sent!"
            : "Invite link created! Share it below (Resend sandbox/dev mode)."
        );
        await onRefresh();
      } else {
        onToast(json?.error || "Could not create invite");
      }
    } finally {
      setSending(false);
    }
  }

  async function regenerateCode() {
    setRotating(true);
    try {
      const res = await fetch("/api/v1/community/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "regenerate_invite", groupId: group.id }),
      });
      if (res.ok) {
        onToast("Invite link rotated — old links disabled.");
        await onRefresh();
      }
    } finally {
      setRotating(false);
    }
  }

  async function revokeInvite(inviteId: string) {
    const res = await fetch("/api/v1/community/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke_invite", groupId: group.id, inviteId }),
    });
    if (res.ok) {
      onToast("Invitation revoked");
      await onRefresh();
    }
  }

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={`Invite & Add Members • ${group.name}`}
      subtitle="Share an invite link, add existing CERA users, or send email invites."
    >
      <div className="space-y-4">
        {/* Sub-tabs */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#0D0D14] p-1 border border-white/10">
          {(
            [
              { id: "link", label: "Share Link", icon: Link2 },
              { id: "direct", label: "Add User", icon: UserPlus },
              { id: "email", label: "Email Invite", icon: Mail },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold cursor-pointer transition-all ${
                  tab === t.id ? "bg-[var(--cera-orange)] text-white" : "text-[#B3B3C3] hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {/* SHARE LINK TAB */}
        {tab === "link" && (
          <div className="space-y-3">
            <div className="rounded-xl border border-white/10 bg-[#0D0D14] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-[#9A9AB0]">Community Invite URL</p>
                <StatusBadge
                  label={group.inviteAutoApprove ? "Auto-approve" : "Requires approval"}
                  tone={group.inviteAutoApprove ? "green" : "amber"}
                />
              </div>
              <p className="text-xs font-mono text-white break-all bg-black/40 rounded-lg p-2 border border-white/10">
                {shareUrl}
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={rotating}
                  onClick={regenerateCode}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A9AB0] hover:text-white cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${rotating ? "animate-spin" : ""}`} />
                  Regenerate link
                </button>
              </div>
            </div>

            <ShareChannelBar
              title={`Join ${group.name} on CERA Circle`}
              message={`You're invited to join ${group.name} (${group.city}) on CERA Circle!`}
              url={shareUrl}
              onCopied={() => onToast("Invite link copied!")}
            />
          </div>
        )}

        {/* ADD EXISTING USER TAB */}
        {tab === "direct" && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#7D7D90] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQ}
                  onChange={(e) => runSearch(e.target.value)}
                  placeholder="Search by name or email..."
                  className="w-full rounded-xl border border-white/15 bg-[#0C0C12] pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
                />
              </div>
              <select
                value={directRole}
                onChange={(e) => setDirectRole(e.target.value as "member" | "host")}
                className="rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none"
              >
                <option value="member">Member</option>
                <option value="host">Host</option>
              </select>
            </div>

            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {searching ? (
                <p className="text-xs text-[#7D7D90] text-center py-4">Searching users...</p>
              ) : searchQ.trim().length < 2 ? (
                <p className="text-xs text-[#7D7D90] text-center py-4">
                  Type at least 2 characters to search CERA Circle accounts.
                </p>
              ) : searchResults.length === 0 ? (
                <p className="text-xs text-[#7D7D90] text-center py-4">
                  No matching account found — switch to <strong>Email Invite</strong>.
                </p>
              ) : (
                searchResults.map((u) => (
                  <div
                    key={u.userId}
                    className="rounded-xl border border-white/10 bg-[#12121A] p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{u.name}</p>
                      <p className="text-[11px] text-[#9A9AB0] truncate">{u.email}</p>
                    </div>
                    <OrangeButton
                      className="px-3 py-1.5 text-xs shrink-0"
                      onClick={() => addDirect(u.userId, u.name)}
                    >
                      <Check className="w-3.5 h-3.5" /> Add
                    </OrangeButton>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* EMAIL INVITE TAB */}
        {tab === "email" && (
          <div className="space-y-4">
            <form onSubmit={sendEmailInvite} className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="flex-1 rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
                />
                <select
                  value={emailRole}
                  onChange={(e) => setEmailRole(e.target.value as "member" | "host")}
                  className="rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="member">Member</option>
                  <option value="host">Host</option>
                </select>
              </div>
              <OrangeButton type="submit" disabled={sending || !inviteEmail.trim()} className="w-full justify-center py-2 text-xs">
                <Mail className="w-3.5 h-3.5" /> {sending ? "Sending invite..." : "Send Email Invitation"}
              </OrangeButton>
            </form>

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A9AB0]">
                Pending Invites ({invites.length})
              </p>
              {invites.length === 0 ? (
                <p className="text-xs text-[#7D7D90]">No pending email invitations.</p>
              ) : (
                invites.map((inv) => {
                  const tokUrl = `${origin}/c/${group.slug}?token=${encodeURIComponent(inv.inviteToken)}`;
                  return (
                    <div
                      key={inv.id}
                      className="rounded-xl border border-white/10 bg-[#12121A] p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{inv.invitedEmail}</p>
                        <p className="text-[10px] text-[#9A9AB0]">Role: {inv.role}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <OutlineButton
                          className="px-2.5 py-1 text-[10px]"
                          onClick={async () => {
                            await navigator.clipboard?.writeText(tokUrl);
                            onToast("Personal invite link copied!");
                          }}
                        >
                          Copy link
                        </OutlineButton>
                        <button
                          type="button"
                          onClick={() => revokeInvite(inv.id)}
                          className="w-7 h-7 rounded-lg border border-white/10 flex items-center justify-center text-[#9A9AB0] hover:text-rose-400 cursor-pointer"
                          aria-label="Revoke invite"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </ModalSheet>
  );
}
