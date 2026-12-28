"use client";

import React from "react";
import {
  Award,
  BarChart3,
  Briefcase,
  Cpu,
  Layers,
  Mail,
  Phone,
  Rocket,
  Settings,
  Star,
  Trophy,
} from "lucide-react";

export function BrandProviderIcon({
  provider,
  size = 28,
}: {
  provider: string;
  size?: number;
}) {
  const key = provider.toLowerCase();

  if (key === "whatsapp") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className="shrink-0"
        aria-label="WhatsApp"
      >
        <circle cx="16" cy="16" r="14" fill="#25D366" />
        <path
          d="M22.3 18.8c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.3-.2-.3 0-.5.1-.7.1-.1.3-.3.5-.5.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5-.1-.2-.7-1.7-1-2.3-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.3-.6-.4z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (key === "google") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className="shrink-0"
        aria-label="Google"
      >
        <rect width="32" height="32" rx="9" fill="#FFFFFF" />
        <path
          d="M24.6 16.2c0-.6-.1-1.2-.2-1.8H16v3.5h4.8c-.2 1.1-.8 2-1.8 2.6v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.5z"
          fill="#4285F4"
        />
        <path
          d="M16 25c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.5-1.9.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H7.9v2.3C9.4 23 12.5 25 16 25z"
          fill="#34A853"
        />
        <path
          d="M10.9 17.7c-.2-.5-.3-1.1-.3-1.7s.1-1.2.3-1.7V12H7.9C7.3 13.2 7 14.6 7 16s.3 2.8.9 4l3-2.3z"
          fill="#FBBC05"
        />
        <path
          d="M16 10.5c1.3 0 2.5.5 3.4 1.3l2.6-2.6C20.5 7.8 18.4 7 16 7c-3.5 0-6.6 2-8.1 5l3 2.3c.7-2.2 2.7-3.8 5.1-3.8z"
          fill="#EA4335"
        />
      </svg>
    );
  }

  if (key === "linkedin") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className="shrink-0"
        aria-label="LinkedIn"
      >
        <rect x="2" y="2" width="28" height="28" rx="7" fill="#0A66C2" />
        <path
          d="M10.5 13.5v9.2M10.5 9.8v.4M14.8 22.7v-5.3c0-1.9 1.1-3.2 2.8-3.2 1.6 0 2.5 1.1 2.5 3.1v5.4"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="10.5" cy="9.8" r="1.4" fill="#FFFFFF" />
      </svg>
    );
  }

  if (key === "gmail") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className="shrink-0"
        aria-label="Gmail"
      >
        <rect x="2" y="2" width="28" height="28" rx="8" fill="#FFFFFF" />
        <path d="M7 11.5v10h3.5v-6.5l5.5 4.2 5.5-4.2v6.5H25v-10L16 18 7 11.5z" fill="#EA4335" />
        <path d="M7 11.5l3.5 2.7v7.3H8.5C7.7 21.5 7 20.8 7 20v-8.5z" fill="#4285F4" />
        <path d="M25 11.5l-3.5 2.7v7.3h2c.8 0 1.5-.7 1.5-1.5v-8.5z" fill="#34A853" />
      </svg>
    );
  }

  if (key === "slack") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className="shrink-0"
        aria-label="Slack"
      >
        <rect x="2" y="2" width="28" height="28" rx="8" fill="#1C1F2B" stroke="#384056" />
        <rect x="8" y="13.5" width="7" height="2.6" rx="1.3" fill="#36C5F0" />
        <circle cx="13.7" cy="10.2" r="1.4" fill="#36C5F0" />
        <rect x="16.5" y="8" width="2.6" height="7" rx="1.3" fill="#2EB67D" />
        <circle cx="21.8" cy="13.7" r="1.4" fill="#2EB67D" />
        <rect x="17" y="16.5" width="7" height="2.6" rx="1.3" fill="#ECB22E" />
        <circle cx="18.3" cy="21.8" r="1.4" fill="#ECB22E" />
        <rect x="13" y="17" width="2.6" height="7" rx="1.3" fill="#E01E5A" />
        <circle cx="10.2" cy="18.3" r="1.4" fill="#E01E5A" />
      </svg>
    );
  }

  if (key === "youtube") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className="shrink-0"
        aria-label="YouTube"
      >
        <rect x="2" y="5.5" width="28" height="21" rx="6.5" fill="#FF0000" />
        <path d="M13.5 12l7.5 4-7.5 4v-8z" fill="#FFFFFF" />
      </svg>
    );
  }

  if (key === "instagram") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className="shrink-0"
        aria-label="Instagram"
      >
        <defs>
          <linearGradient id="ig-grad" x1="4" y1="28" x2="28" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F58529" />
            <stop offset="50%" stopColor="#DD2A7B" />
            <stop offset="100%" stopColor="#515BD4" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="28" height="28" rx="8" fill="url(#ig-grad)" />
        <rect x="8.5" y="8.5" width="15" height="15" rx="4.5" stroke="#FFF" strokeWidth="2" />
        <circle cx="16" cy="16" r="3.6" stroke="#FFF" strokeWidth="2" />
        <circle cx="20.6" cy="11.4" r="1.1" fill="#FFF" />
      </svg>
    );
  }

  if (key === "linkedin") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className="shrink-0"
        aria-label="LinkedIn"
      >
        <rect x="2" y="2" width="28" height="28" rx="6" fill="#0A66C2" />
        <path
          d="M10.5 13.5v10M10.5 9.8a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8ZM15.5 23.5v-10h3.3v1.4c.7-1 1.8-1.7 3.3-1.7 2.5 0 4.2 1.6 4.2 4.7v5.6h-3.4v-5c0-1.5-.6-2.4-1.9-2.4-1.2 0-2 .9-2 2.4v5h-3.5Z"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (key === "x") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className="shrink-0"
        aria-label="X"
      >
        <rect x="2" y="2" width="28" height="28" rx="7" fill="#111318" stroke="#303642" />
        <path
          d="M9.5 9h3.4l4.1 5.6L21.8 9H24l-5.9 6.9L24.5 23h-3.4l-4.4-6-5.2 6H9.3l6.2-7.2L9.5 9Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (key === "facebook") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className="shrink-0"
        aria-label="Facebook Pages"
      >
        <rect x="2" y="2" width="28" height="28" rx="14" fill="#1877F2" />
        <path
          d="M17.8 26v-8.8h3l.5-3.5h-3.5v-2.2c0-1 .3-1.7 1.8-1.7h1.9V6.7c-.4-.1-1.5-.2-2.7-.2-2.7 0-4.5 1.6-4.5 4.6v2.6H11.3v3.5h3V26h3.5Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (key === "tally") {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-lg bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white font-extrabold text-[11px] shrink-0 shadow-sm"
      >
        XML
      </div>
    );
  }

  if (key === "ex05-1") {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-xl bg-gradient-to-br from-violet-500 to-indigo-700 flex items-center justify-center text-white shrink-0 shadow-[0_0_14px_rgba(139,92,246,0.35)]"
      >
        <Layers className="w-4 h-4" />
      </div>
    );
  }

  if (key === "ex05-2") {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-xl bg-gradient-to-br from-[#FF6B00] to-[#E65100] flex items-center justify-center text-white font-black text-sm shrink-0 shadow-[0_0_16px_rgba(255,107,0,0.45)]"
      >
        ∞
      </div>
    );
  }

  if (key === "ex05-3") {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-white shrink-0 shadow-[0_0_14px_rgba(56,189,248,0.35)]"
      >
        <BarChart3 className="w-4 h-4" />
      </div>
    );
  }

  if (key === "ex05-4") {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-xl bg-gradient-to-br from-emerald-500 to-green-700 flex items-center justify-center text-white shrink-0 shadow-[0_0_14px_rgba(16,185,129,0.35)]"
      >
        <Settings className="w-4 h-4" />
      </div>
    );
  }

  if (key === "phone") {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-lg border border-[var(--cera-border)] bg-[var(--cera-surface-elevated)] flex items-center justify-center text-[var(--cera-text)] shrink-0"
      >
        <Phone className="w-4 h-4" />
      </div>
    );
  }

  if (key === "email") {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-lg border border-[var(--cera-border)] bg-[var(--cera-surface-elevated)] flex items-center justify-center text-[var(--cera-text)] shrink-0"
      >
        <Mail className="w-4 h-4" />
      </div>
    );
  }

  if (key === "crm") {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shrink-0"
      >
        <Briefcase className="w-4 h-4" />
      </div>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-lg border border-[#FF6B00]/40 bg-[#FF6B00]/15 flex items-center justify-center text-[var(--cera-orange-text)] shrink-0"
    >
      <Cpu className="w-4 h-4" />
    </div>
  );
}

/**
 * Glowing golden hexagonal achievement badges matching Uploaded Image 1 & ME Screen 05
 */
export function AchievementHexBadge({
  badgeType,
  title,
  onClick,
}: {
  badgeType: string;
  title: string;
  onClick?: () => void;
}) {
  const key = (badgeType + " " + title).toLowerCase();
  const Icon = key.includes("impact") || key.includes("rocket")
    ? Rocket
    : key.includes("leader") || key.includes("trophy")
    ? Trophy
    : key.includes("contributor") || key.includes("laurel")
    ? Award
    : Star;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-2xl border border-[var(--cera-border)] hover:border-[#FFB020]/70 bg-[var(--cera-nested-bg)] px-2 py-3 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer"
    >
      <div className="relative w-12 h-12 flex items-center justify-center">
        <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_0_12px_rgba(255,176,32,0.5)]">
          <defs>
            <linearGradient id="hex-gold-frame" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE082" />
              <stop offset="45%" stopColor="#FFB020" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
            <linearGradient id="hex-gold-fill" x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#5C3B0C" />
              <stop offset="100%" stopColor="#2A1A05" />
            </linearGradient>
          </defs>
          <polygon
            points="32,4 56,18 56,46 32,60 8,46 8,18"
            fill="url(#hex-gold-fill)"
            stroke="url(#hex-gold-frame)"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <polygon
            points="32,10 50,20.5 50,43.5 32,54 14,43.5 14,20.5"
            fill="none"
            stroke="#FDE68A"
            strokeOpacity="0.4"
            strokeWidth="1.2"
          />
        </svg>
        <Icon className="w-5 h-5 text-[#FDE68A] absolute drop-shadow-[0_0_6px_rgba(255,193,7,0.8)]" />
      </div>
      <span className="text-[11px] font-bold leading-tight text-[var(--cera-text)] line-clamp-2">
        {title}
      </span>
    </button>
  );
}
