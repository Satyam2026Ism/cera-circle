"use client";

import React from "react";

export function CeraWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex flex-col items-center leading-none select-none">
      <div className="flex items-baseline gap-0.5">
        <span
          className={`font-extrabold tracking-tight text-[var(--cera-text)] ${
            compact ? "text-[17px]" : "text-[20px]"
          }`}
        >
          cera
        </span>
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#FF6B00] shadow-[0_0_8px_#FF6B00]" />
      </div>
      <span
        className={`text-[var(--cera-text-muted)] font-medium tracking-[0.18em] ${
          compact ? "text-[8px] -mt-0.5" : "text-[9px] mt-0.5"
        }`}
      >
        circle
      </span>
    </div>
  );
}

export function CeraSignatureEmblem({
  size = 32,
  glow = false,
}: {
  size?: number;
  glow?: boolean;
}) {
  const uid = React.useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={Math.round(size * 0.56)}
      viewBox="0 0 120 68"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={glow ? "drop-shadow-[0_0_12px_rgba(255,107,0,0.65)]" : ""}
      aria-label="CERA Signature"
    >
      <defs>
        <linearGradient id={`silver-${uid}`} x1="8" y1="12" x2="64" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3F4F6" />
          <stop offset="50%" stopColor="#9CA3AF" />
          <stop offset="100%" stopColor="#D1D5DB" />
        </linearGradient>
        <linearGradient id={`orange-${uid}`} x1="54" y1="12" x2="112" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF9A3C" />
          <stop offset="55%" stopColor="#FF6B00" />
          <stop offset="100%" stopColor="#E65100" />
        </linearGradient>
      </defs>
      {/* Left metallic silver loop */}
      <path
        d="M57 34C50 22 40 12 27 12C15.5 12 7 21.8 7 34C7 46.2 15.5 56 27 56C40 56 50 46 57 34Z"
        stroke={`url(#silver-${uid})`}
        strokeWidth="10.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right glowing CERA orange loop */}
      <path
        d="M63 34C70 22 80 12 93 12C104.5 12 113 21.8 113 34C113 46.2 104.5 56 93 56C80 56 70 46 63 34Z"
        stroke={`url(#orange-${uid})`}
        strokeWidth="10.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Subtle cross bridge highlight */}
      <path
        d="M51 25C56 30 64 38 69 43"
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
