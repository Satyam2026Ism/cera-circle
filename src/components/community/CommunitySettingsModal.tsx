"use client";

import React, { useState } from "react";
import {
  FileUploadButton,
  ModalSheet,
  OrangeButton,
  OutlineButton,
} from "@/components/ui/Primitives";
import type { CircleGroupRecord } from "@/types/cera";

const ACCENT_SWATCHES = [
  "#FF6A00",
  "#10B981",
  "#3B82F6",
  "#8B5CF6",
  "#EC4899",
  "#F59E0B",
];

export function CommunitySettingsModal({
  open,
  onClose,
  group,
  onSaved,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  group: CircleGroupRecord;
  onSaved: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [name, setName] = useState(group.name);
  const [description, setDescription] = useState(group.description);
  const [rules, setRules] = useState(group.rules);
  const [coverUrl, setCoverUrl] = useState(group.coverUrl);
  const [accentColor, setAccentColor] = useState(group.accentColor || "#FF6A00");
  const [visibility, setVisibility] = useState<"public" | "private">(
    group.visibility === "private" ? "private" : "public"
  );
  const [approvalRequired, setApprovalRequired] = useState(group.approvalRequired);
  const [inviteAutoApprove, setInviteAutoApprove] = useState(group.inviteAutoApprove ?? true);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/v1/community/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_circle_settings",
          groupId: group.id,
          name: name.trim(),
          description: description.trim(),
          rules: rules.trim(),
          coverUrl: coverUrl || undefined,
          accentColor,
          visibility,
          approvalRequired,
          inviteAutoApprove,
        }),
      });
      if (res.ok) {
        onToast("Community settings saved!");
        await onSaved();
        onClose();
      } else {
        const json = await res.json().catch(() => null);
        onToast(json?.error || "Could not update settings");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalSheet open={open} onClose={onClose} title="Community Settings">
      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Community Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-sm text-white outline-none focus:border-[var(--cera-orange)]"
          />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
          />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-[#9A9AB0] block mb-1">Community Rules</label>
          <input
            value={rules}
            onChange={(e) => setRules(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-white outline-none focus:border-[var(--cera-orange)]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-[#9A9AB0] block">Cover Image</label>
          <FileUploadButton
            label={coverUrl ? "Replace Cover Image" : "Upload Cover Image"}
            accept="image/*"
            bucketType="public"
            category="community_covers"
            onUploaded={(up) => {
              if (up.publicUrl) setCoverUrl(up.publicUrl);
            }}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-[#9A9AB0] block">Brand Accent Color</label>
          <div className="flex gap-2">
            {ACCENT_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setAccentColor(c)}
                className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                  accentColor === c ? "border-white scale-110" : "border-transparent"
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <button
            type="button"
            onClick={() => setVisibility("public")}
            className={`rounded-xl border p-2.5 font-semibold cursor-pointer ${
              visibility === "public"
                ? "border-[var(--cera-orange)] bg-[#FF6A00]/15 text-white"
                : "border-white/10 bg-[#12121A] text-[#9A9AB0]"
            }`}
          >
            Public
          </button>
          <button
            type="button"
            onClick={() => setVisibility("private")}
            className={`rounded-xl border p-2.5 font-semibold cursor-pointer ${
              visibility === "private"
                ? "border-[var(--cera-orange)] bg-[#FF6A00]/15 text-white"
                : "border-white/10 bg-[#12121A] text-[#9A9AB0]"
            }`}
          >
            Private
          </button>
        </div>

        <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#12121A] px-3 py-2 text-xs text-[#D8D8E4] cursor-pointer">
          <span>Require host approval for join requests</span>
          <input
            type="checkbox"
            checked={approvalRequired}
            onChange={(e) => setApprovalRequired(e.target.checked)}
            className="accent-[#FF6A00]"
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#12121A] px-3 py-2 text-xs text-[#D8D8E4] cursor-pointer">
          <span>Auto-approve people joining via invite link</span>
          <input
            type="checkbox"
            checked={inviteAutoApprove}
            onChange={(e) => setInviteAutoApprove(e.target.checked)}
            className="accent-[#FF6A00]"
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <OutlineButton type="button" onClick={onClose}>Cancel</OutlineButton>
          <OrangeButton type="submit" disabled={saving || !name.trim()}>
            {saving ? "Saving..." : "Save Settings"}
          </OrangeButton>
        </div>
      </form>
    </ModalSheet>
  );
}
