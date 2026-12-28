"use client";

import React, { useState } from "react";
import { CheckCircle2, Globe, Send, Users } from "lucide-react";
import { ModalSheet, OrangeButton, OutlineButton } from "@/components/ui/Primitives";

export function CommunityRecapModal({
  open,
  onClose,
  authorName,
  authorAvatar,
  orgLabel = "Indore Event Crew",
  initialTitle = "Stage Lighting Lab recap",
  initialCaption = "Our first hands-on DMX console and IP65 outdoor rigging session with 24 checked-in technicians.",
  mediaUrl = "/images/seed/meetup-lighting-lab.jpg",
  onPublish,
  onViewCircle,
}: {
  open: boolean;
  onClose: () => void;
  authorName: string;
  authorAvatar?: string;
  orgLabel?: string;
  initialTitle?: string;
  initialCaption?: string;
  mediaUrl?: string;
  onPublish: (payload: {
    title: string;
    content: string;
    mediaUrl: string;
    orgLabel: string;
    creatorApproved: boolean;
    photoPermissionConfirmed: boolean;
  }) => Promise<void>;
  onViewCircle?: () => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [caption, setCaption] = useState(initialCaption);
  const [creatorApproved, setCreatorApproved] = useState(true);
  const [photoPermission, setPhotoPermission] = useState(true);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handlePublish() {
    setBusy(true);
    try {
      await onPublish({
        title,
        content: caption,
        mediaUrl,
        orgLabel,
        creatorApproved,
        photoPermissionConfirmed: photoPermission,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalSheet open={open} onClose={onClose} title="Preview Community Recap Post">
      <div className="space-y-4">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#D8D8E4]">
          <Globe className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
          Public
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#12121A] p-4 space-y-3">
          <div className="flex items-center gap-3">
            {authorAvatar ? (
              <img src={authorAvatar} alt={authorName} className="w-9 h-9 rounded-full object-cover" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#FF6A00]/20 flex items-center justify-center text-xs font-bold text-[var(--cera-orange-text)]">
                {authorName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-sm font-bold text-white">{authorName}</p>
              <p className="text-[11px] text-[#9A9AB0]">{orgLabel}</p>
            </div>
          </div>

          {editing ? (
            <div className="space-y-2.5">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-sm font-semibold text-white outline-none focus:border-[var(--cera-orange)]"
              />
              <textarea
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0C0C12] px-3 py-2 text-xs text-[#D8D8E4] outline-none focus:border-[var(--cera-orange)]"
              />
            </div>
          ) : (
            <div>
              <h3 className="text-base font-bold text-white">{title}</h3>
              <p className="text-xs text-[#B3B3C3] mt-1">{caption}</p>
            </div>
          )}

          {mediaUrl && (
            <img
              src={mediaUrl}
              alt={title}
              className="w-full h-48 rounded-xl object-cover border border-white/10"
            />
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => setCreatorApproved((v) => !v)}
              className={`flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                creatorApproved ? "text-emerald-400" : "text-[#7D7D90]"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              Creator approved
            </button>
            <button
              type="button"
              onClick={() => setPhotoPermission((v) => !v)}
              className={`flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                photoPermission ? "text-emerald-400" : "text-[#7D7D90]"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              Photo permissions confirmed
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <OutlineButton onClick={() => setEditing((v) => !v)} className="justify-center">
            {editing ? "Done editing" : "Edit caption"}
          </OutlineButton>
          <OrangeButton
            disabled={busy || !creatorApproved || !photoPermission}
            onClick={handlePublish}
            className="justify-center"
          >
            <Send className="w-3.5 h-3.5" />
            {busy ? "Publishing..." : "Publish to Community"}
          </OrangeButton>
        </div>

        {onViewCircle && (
          <OutlineButton onClick={() => { onClose(); onViewCircle(); }} className="w-full justify-center">
            <Users className="w-3.5 h-3.5" />
            View Circle
          </OutlineButton>
        )}
      </div>
    </ModalSheet>
  );
}
