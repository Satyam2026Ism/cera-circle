"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, MessageSquare, Send } from "lucide-react";
import { ModalSheet, OrangeButton } from "@/components/ui/Primitives";
import type { CircleMessageRecord, CircleMessageThreadSummary } from "@/types/cera";

export interface DmPeer {
  userId: string;
  name: string;
  subtitle?: string;
  avatarUrl?: string;
}

export function DirectMessageModal({
  open,
  onClose,
  currentUserId,
  peer,
  onSelectPeer,
  threads,
  onSent,
}: {
  open: boolean;
  onClose: () => void;
  currentUserId: string;
  peer: DmPeer | null;
  onSelectPeer: (peer: DmPeer | null) => void;
  threads: CircleMessageThreadSummary[];
  onSent: () => Promise<void>;
}) {
  const [messages, setMessages] = useState<CircleMessageRecord[]>([]);
  const [loadedPeerId, setLoadedPeerId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadThread = useCallback(async () => {
    if (!peer) return;
    const pid = peer.userId;
    try {
      const res = await fetch(
        `/api/v1/community?messagesWith=${encodeURIComponent(pid)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as { messages: CircleMessageRecord[] };
        setMessages(json.messages || []);
      }
    } catch {
      // silent refresh retry
    } finally {
      setLoadedPeerId(pid);
    }
  }, [peer]);

  useEffect(() => {
    if (!open || !peer) return;
    const init = setTimeout(() => {
      void loadThread();
    }, 0);
    const timer = setInterval(() => {
      void loadThread();
    }, 5000);
    return () => {
      clearTimeout(init);
      clearInterval(timer);
    };
  }, [open, peer, loadThread]);

  const loading = Boolean(peer && loadedPeerId !== peer.userId);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!peer || !text.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/v1/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_message",
          recipientUserId: peer.userId,
          recipientName: peer.name,
          content: text.trim(),
        }),
      });
      if (res.ok) {
        setText("");
        await loadThread();
        await onSent();
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={peer ? peer.name : "Direct Messages"}
      subtitle={
        peer
          ? peer.subtitle || "1-to-1 private conversation • Synced across accounts"
          : "Conversations with members across CERA Circle"
      }
    >
      {!peer ? (
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {threads.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <MessageSquare className="w-7 h-7 text-[#7D7D90] mx-auto" />
              <p className="text-sm font-semibold text-white">No messages yet</p>
              <p className="text-xs text-[#9A9AB0]">
                Open Circles → People and click <strong>Message</strong> on any member to start chatting.
              </p>
            </div>
          ) : (
            threads.map((t) => (
              <button
                key={t.peerUserId}
                type="button"
                onClick={() =>
                  onSelectPeer({
                    userId: t.peerUserId,
                    name: t.peerName,
                    avatarUrl: t.peerAvatarUrl,
                  })
                }
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#12121A] p-3 hover:border-[#FF6A00]/45 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {t.peerAvatarUrl ? (
                    <img
                      src={t.peerAvatarUrl}
                      alt={t.peerName}
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#FF6A00]/20 flex items-center justify-center text-xs font-bold text-[var(--cera-orange-text)] shrink-0">
                      {t.peerName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{t.peerName}</p>
                    <p className="text-xs text-[#9A9AB0] truncate">{t.lastMessage}</p>
                  </div>
                </div>
                {t.unreadCount > 0 && (
                  <span className="rounded-full bg-[var(--cera-orange)] px-2 py-0.5 text-[10px] font-bold text-white shrink-0">
                    {t.unreadCount}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {threads.length > 0 && (
            <button
              type="button"
              onClick={() => onSelectPeer(null)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A9AB0] hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> All conversations
            </button>
          )}

          <div className="h-72 overflow-y-auto rounded-2xl border border-white/10 bg-[#0B0B11] p-3 space-y-2.5">
            {loading ? (
              <p className="text-xs text-[#7D7D90] text-center py-8">Loading messages...</p>
            ) : messages.length === 0 ? (
              <p className="text-xs text-[#7D7D90] text-center py-8">
                Say hello to <strong className="text-white">{peer.name}</strong>! Messages are saved in Postgres and appear instantly in their account.
              </p>
            ) : (
              messages.map((m) => {
                const mine = m.senderUserId === currentUserId;
                return (
                  <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs ${
                        mine
                          ? "bg-[var(--cera-orange)] text-white rounded-br-sm"
                          : "bg-[#1A1A26] text-[#ECECF5] border border-white/10 rounded-bl-sm"
                      }`}
                    >
                      {!mine && (
                        <p className="text-[10px] font-bold text-[#FFB27A] mb-0.5">{m.senderName}</p>
                      )}
                      <p className="whitespace-pre-wrap break-words">{m.content}</p>
                      <p className={`text-[9px] mt-1 ${mine ? "text-white/75 text-right" : "text-[#7D7D90]"}`}>
                        {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSend} className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Message ${peer.name}...`}
              className="flex-1 rounded-xl border border-white/15 bg-[#0C0C12] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[var(--cera-orange)]"
            />
            <OrangeButton type="submit" disabled={sending || !text.trim()} className="px-4 py-2.5">
              <Send className="w-4 h-4" />
            </OrangeButton>
          </form>
        </div>
      )}
    </ModalSheet>
  );
}
