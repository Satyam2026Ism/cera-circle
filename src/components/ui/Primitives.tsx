"use client";

import React, { useRef, useState } from "react";
import { Loader2, Upload, X, Check, Copy, Mail, MessageCircle, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function GlowCard({
  children,
  glow = false,
  className,
  onClick,
}: {
  children: React.ReactNode;
  glow?: boolean;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        glow ? "cera-card-glow" : "cera-card",
        "text-[var(--cera-text)]",
        onClick && "cursor-pointer active:scale-[0.99] transition-transform",
        className
      )}
    >
      {children}
    </div>
  );
}

export function OrangeButton({
  children,
  className,
  disabled,
  loading,
  onClick,
  type = "button",
}: {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={cn(
        "cera-btn-orange inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
        className
      )}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

export function OutlineButton({
  children,
  className,
  disabled,
  glow = false,
  onClick,
  type = "button",
}: {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  glow?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-xs sm:text-sm font-medium text-[var(--cera-text)] transition-all disabled:opacity-50 cursor-pointer",
        glow
          ? "border-[#FF6B00]/75 bg-[var(--cera-surface-elevated)] shadow-[0_0_14px_rgba(255,107,0,0.28)] hover:bg-[#FF6B00]/15"
          : "border-[var(--cera-border)] bg-[var(--cera-surface-elevated)] hover:border-[#FF6B00]/65",
        className
      )}
    >
      {children}
    </button>
  );
}

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "green" | "orange" | "amber" | "red" | "neutral";
}) {
  const toneStyles: Record<string, React.CSSProperties> = {
    green: {
      backgroundColor: "var(--badge-green-bg)",
      color: "var(--badge-green-text)",
      borderColor: "var(--badge-green-border)",
    },
    orange: {
      backgroundColor: "rgba(255, 107, 0, 0.14)",
      color: "var(--cera-orange-text)",
      borderColor: "rgba(255, 107, 0, 0.45)",
    },
    amber: {
      backgroundColor: "var(--badge-amber-bg)",
      color: "var(--badge-amber-text)",
      borderColor: "var(--badge-amber-border)",
    },
    red: {
      backgroundColor: "var(--badge-red-bg)",
      color: "var(--badge-red-text)",
      borderColor: "var(--badge-red-border)",
    },
    neutral: {
      backgroundColor: "var(--cera-surface-elevated)",
      color: "var(--cera-text-muted)",
      borderColor: "var(--cera-border)",
    },
  };

  return (
    <span
      style={toneStyles[tone]}
      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap"
    >
      {label}
    </span>
  );
}

export function ToggleSwitch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label || "Toggle"}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 focus:outline-none disabled:opacity-50",
        checked
          ? "bg-[#FF6B00] border-[#FF8C24] shadow-[0_0_12px_rgba(255,107,0,0.45)]"
          : "bg-[var(--cera-surface-elevated)] border-[var(--cera-border)]"
      )}
    >
      <span
        className={cn(
          "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 mt-[1px]",
          checked ? "translate-x-5" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

export function ProgressBar({
  value,
  label,
}: {
  value: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="w-full">
      {label && (
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-[var(--cera-text-muted)] font-medium">{label}</span>
          <span className="font-bold text-[var(--cera-text)] tabular-nums">
            {clamped}%
          </span>
        </div>
      )}
      <div className="h-2 w-full rounded-full bg-[var(--cera-surface-elevated)] border border-[var(--cera-border)]/50 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#FF6B00] to-[#FFB020] transition-all duration-500"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function ModalSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[var(--cera-surface)] text-[var(--cera-text)] border border-[var(--cera-border)] shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--cera-border)]">
          <div>
            <h3 className="text-base font-bold text-[var(--cera-text)]">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[var(--cera-text-muted)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[var(--cera-surface-elevated)] text-[var(--cera-text-muted)] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto space-y-4">{children}</div>
      </div>
    </div>
  );
}

export function SubScreenHeader({
  title,
  subtitle,
  onBack,
  rightSlot,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="flex items-start gap-2.5">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mt-0.5 p-1.5 rounded-full bg-[var(--cera-surface)] border border-[var(--cera-border)] text-[var(--cera-text)] hover:border-[#FF6B00]/60 cursor-pointer"
            aria-label="Back"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
          </button>
        )}
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[var(--cera-text)]">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[var(--cera-text-muted)] mt-0.5 leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {rightSlot}
    </div>
  );
}

export function FileUploadButton({
  label,
  accept,
  bucketType = "private",
  category = "uploads",
  contextType,
  businessId,
  onUploaded,
  className,
}: {
  label: string;
  accept?: string;
  bucketType?: "private" | "public";
  category?: string;
  contextType?: "personal" | "business";
  businessId?: string | null;
  onUploaded: (result: {
    storageKey: string;
    publicUrl: string | null;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
  }) => void | Promise<void>;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const presignRes = await fetch("/api/v1/storage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "presign",
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          bucketType,
          category,
          contextType,
          businessId,
        }),
      });
      if (!presignRes.ok) {
        const errData = await presignRes.json().catch(() => ({}));
        throw new Error(errData.error || "Could not prepare upload");
      }
      const presign = await presignRes.json();

      const putRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type || "application/octet-stream",
        },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error("File upload failed");
      }

      await onUploaded({
        storageKey: presign.key,
        publicUrl: presign.publicUrl,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="inline-flex flex-col">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleFileChange}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#FF6B00]/60 bg-[#FF6B00]/10 px-4 py-2.5 text-xs font-semibold text-[var(--cera-orange-text)] hover:bg-[#FF6B00]/15 transition-colors cursor-pointer disabled:opacity-50",
          className
        )}
      >
        {uploading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Upload className="w-4 h-4" />
        )}
        {uploading ? "Uploading..." : label}
      </button>
      {error && <span className="text-[11px] text-rose-400 mt-1">{error}</span>}
    </div>
  );
}

export function ShareChannelBar({
  title,
  message,
  url,
  recipientEmail,
  onCopied,
}: {
  title: string;
  message: string;
  url: string;
  recipientEmail?: string;
  onCopied?: (msg: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${message}\n${url}`)}`;
  const mailtoUrl = `mailto:${encodeURIComponent(recipientEmail || "")}?subject=${encodeURIComponent(
    title
  )}&body=${encodeURIComponent(`${message}\n\nOpen here: ${url}`)}`;

  async function handleCopy() {
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onCopied?.("Link copied to clipboard");
  }

  async function handleNativeShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      await navigator.share({ title, text: message, url }).catch(() => {});
    } else {
      await handleCopy();
    }
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-500 hover:bg-emerald-500/25 transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
        </a>

        <a
          href={mailtoUrl}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-surface-elevated)] px-3 py-2 text-xs font-semibold text-[var(--cera-text)] hover:border-[#FF6B00]/60 transition-colors"
        >
          <Mail className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" /> Email
        </a>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-surface-elevated)] px-3 py-2 text-xs font-semibold text-[var(--cera-text)] hover:border-[#FF6B00]/60 transition-colors cursor-pointer"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-500" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
          )}
          {copied ? "Copied!" : "Copy Link"}
        </button>

        <button
          type="button"
          onClick={handleNativeShare}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#FF6B00]/50 bg-[#FF6B00]/12 px-3 py-2 text-xs font-semibold text-[var(--cera-orange-text)] hover:bg-[#FF6B00]/20 transition-colors cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" /> More Apps
        </button>
      </div>
    </div>
  );
}

export function CheckCircleToggle({
  checked,
  className,
}: {
  checked: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200 active:scale-90",
        checked
          ? "bg-emerald-500 border-emerald-400 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)] scale-105"
          : "border-[var(--cera-border-strong)] bg-[var(--cera-input-bg)] text-[var(--cera-orange-text)] group-hover:border-[#FF6B00] group-hover:bg-[#FF6B00]/12",
        className
      )}
    >
      <Check
        strokeWidth={3}
        className={cn(
          "w-3 h-3 transition-all duration-200",
          checked
            ? "opacity-100 scale-100"
            : "opacity-0 scale-50 group-hover:opacity-65 group-hover:scale-90"
        )}
      />
    </span>
  );
}

export function ToastBanner({
  message,
  onClear,
}: {
  message: string | null;
  onClear: () => void;
}) {
  if (!message) return null;
  return (
    <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[var(--cera-surface)] border border-[#FF6B00]/70 px-4 py-2 text-xs font-semibold text-[var(--cera-text)] shadow-[0_8px_30px_rgba(0,0,0,0.45)]">
      <Check className="w-3.5 h-3.5 text-emerald-500" />
      <span>{message}</span>
      <button onClick={onClear} className="ml-1 text-[var(--cera-text-muted)] hover:text-[var(--cera-text)] cursor-pointer">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
