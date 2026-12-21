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
      className={
        glow
          ? "drop-shadow-[0_0_16px_rgba(255,107,0,0.7)]"
          : "drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
      }
      aria-label="CERA Signature"
    >
      <defs>
        <linearGradient
          id={`silver-${uid}`}
          x1="6"
          y1="10"
          x2="62"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="40%" stopColor="#CBD5E1" />
          <stop offset="72%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient
          id={`orange-${uid}`}
          x1="54"
          y1="10"
          x2="114"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFD08A" />
          <stop offset="40%" stopColor="#FF7A1A" />
          <stop offset="75%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#FF9E44" />
        </linearGradient>
      </defs>
      {/* Left brushed metallic silver loop */}
      <path
        d="M57 34C50 22 40 12 27 12C15.5 12 7 21.8 7 34C7 46.2 15.5 56 27 56C40 56 50 46 57 34Z"
        stroke={`url(#silver-${uid})`}
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Subtle metallic bevel highlight on left loop */}
      <path
        d="M15 24C21 16 32 14 43 20"
        stroke="#FFFFFF"
        strokeOpacity="0.6"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Right glowing CERA orange loop */}
      <path
        d="M63 34C70 22 80 12 93 12C104.5 12 113 21.8 113 34C113 46.2 104.5 56 93 56C80 56 70 46 63 34Z"
        stroke={`url(#orange-${uid})`}
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Specular flame highlight on right loop */}
      <path
        d="M78 18C88 14 99 16 105 24"
        stroke="#FFF7ED"
        strokeOpacity="0.65"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Cross bridge metallic highlight */}
      <path
        d="M51 25C56 30 64 38 69 43"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
