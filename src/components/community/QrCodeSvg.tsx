"use client";

import React, { useMemo } from "react";

/**
 * Deterministic SVG QR-style pass matrix (zero external deps) for Demo Entry Passes.
 * Encodes the passCode string into a crisp finder-patterned 21x21 matrix.
 */
export function QrCodeSvg({ value, size = 132 }: { value: string; size?: number }) {
  const modules = useMemo(() => {
    const N = 21;
    const grid: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || center;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, N - 7);
    drawFinder(N - 7, 0);

    // Timing patterns
    for (let i = 8; i < N - 8; i++) {
      grid[6][i] = i % 2 === 0;
      grid[i][6] = i % 2 === 0;
    }

    // Deterministic pseudo-random fill seeded by passCode
    let h = 2166136261;
    for (let i = 0; i < value.length; i++) {
      h ^= value.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const nextBit = () => {
      h ^= h << 13;
      h ^= h >>> 17;
      h ^= h << 5;
      return (h >>> 0) % 100 < 52;
    };

    const inFinderZone = (r: number, c: number) =>
      (r < 8 && c < 8) || (r < 8 && c >= N - 8) || (r >= N - 8 && c < 8);

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (inFinderZone(r, c) || r === 6 || c === 6) continue;
        grid[r][c] = nextBit();
      }
    }
    return grid;
  }, [value]);

  const N = modules.length;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${N + 2} ${N + 2}`}
      className="rounded-lg bg-white p-1.5 shadow-sm shrink-0"
      aria-label={`QR Entry Pass ${value}`}
    >
      <rect width={N + 2} height={N + 2} fill="#FFFFFF" />
      {modules.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c + 1} y={r + 1} width={1} height={1} fill="#0B0B0F" /> : null
        )
      )}
    </svg>
  );
}

/** Downloads a standards-compliant .ics calendar invite for any Meetup/Workshop. */
export function downloadMeetupIcs(meetup: {
  title: string;
  description: string;
  locationLabel: string;
  startIso?: string;
  endIso?: string;
  passCode?: string;
}) {
  const fmt = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const start = meetup.startIso ? fmt(meetup.startIso) : "20270103T033000Z";
  const end = meetup.endIso ? fmt(meetup.endIso) : "20270103T053000Z";
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CERA Circle//Community//EN",
    "BEGIN:VEVENT",
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${meetup.title.replace(/[\r\n]+/g, " ")}`,
    `DESCRIPTION:${(meetup.description + (meetup.passCode ? ` | Pass: ${meetup.passCode}` : "")).replace(/[\r\n]+/g, " ")}`,
    `LOCATION:${meetup.locationLabel.replace(/[\r\n]+/g, " ")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([body], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${meetup.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
