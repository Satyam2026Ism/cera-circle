"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { MapPin } from "lucide-react";

const POPULAR_LOCATIONS = [
  "Mumbai, India",
  "New Delhi, India",
  "Delhi NCR, India",
  "Bengaluru, India",
  "Hyderabad, India",
  "Pune, India",
  "Chennai, India",
  "Kolkata, India",
  "Ahmedabad, India",
  "Gurugram, India",
  "Noida, India",
  "Jaipur, India",
  "Chandigarh, India",
  "Goa, India",
  "Kochi, India",
  "Surat, India",
  "Indore, India",
  "Lucknow, India",
  "Nagpur, India",
  "Bhopal, India",
  "Patna, India",
  "Ranchi, India",
  "Dhanbad, India",
  "Vadodara, India",
  "Coimbatore, India",
  "Visakhapatnam, India",
  "Thiruvananthapuram, India",
  "Bhubaneswar, India",
  "Guwahati, India",
  "Dehradun, India",
  "Udaipur, India",
  "Mysuru, India",
  "Mangaluru, India",
  "Nashik, India",
  "Rajkot, India",
  "Varanasi, India",
  "Kanpur, India",
  "Agra, India",
  "Amritsar, India",
  "Jodhpur, India",
  "Raipur, India",
  "Vijayawada, India",
  "Madurai, India",
  "Navi Mumbai, India",
  "Thane, India",
  "Faridabad, India",
  "Ghaziabad, India",
  "Shimla, India",
  "Dubai, UAE",
  "Abu Dhabi, UAE",
  "Singapore",
  "London, UK",
  "Manchester, UK",
  "New York, USA",
  "San Francisco, USA",
  "Los Angeles, USA",
  "Chicago, USA",
  "Austin, USA",
  "Seattle, USA",
  "Boston, USA",
  "Toronto, Canada",
  "Vancouver, Canada",
  "Sydney, Australia",
  "Melbourne, Australia",
  "Berlin, Germany",
  "Munich, Germany",
  "Paris, France",
  "Amsterdam, Netherlands",
  "Tokyo, Japan",
  "Seoul, South Korea",
  "Doha, Qatar",
  "Riyadh, Saudi Arabia",
  "Remote / Worldwide",
];

function matchLocalLocations(query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return POPULAR_LOCATIONS.slice(0, 6);
  const starts: string[] = [];
  const contains: string[] = [];
  for (const loc of POPULAR_LOCATIONS) {
    const lower = loc.toLowerCase();
    if (lower.startsWith(q)) starts.push(loc);
    else if (lower.includes(q)) contains.push(loc);
  }
  return [...starts, ...contains].slice(0, 6);
}

interface PhotonFeature {
  properties?: {
    name?: string;
    city?: string;
    state?: string;
    country?: string;
    osm_value?: string;
  };
}

export function LocationAutocomplete({
  value,
  onChange,
  placeholder = "City / Location (e.g. Mumbai, India)",
  className = "",
}: {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [remoteState, setRemoteState] = useState<{ query: string; items: string[] }>({
    query: "",
    items: [],
  });
  const containerRef = useRef<HTMLDivElement>(null);

  const localSuggestions = useMemo(() => matchLocalLocations(value), [value]);

  useEffect(() => {
    const q = value.trim();
    if (!open || q.length < 3) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lang=en`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const json = (await res.json()) as { features?: PhotonFeature[] };
        const formatted: string[] = [];
        const seen = new Set<string>();
        for (const feat of json.features ?? []) {
          const p = feat.properties;
          if (!p) continue;
          const primary = p.city || p.name;
          if (!primary) continue;
          const label = p.country
            ? primary.toLowerCase() === p.country.toLowerCase()
              ? primary
              : `${primary}, ${p.country}`
            : p.state
            ? `${primary}, ${p.state}`
            : primary;
          const key = label.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            formatted.push(label);
          }
        }
        setRemoteState({ query: q, items: formatted.slice(0, 5) });
      } catch {
        // Silent fallback to instant local catalog
      }
    }, 260);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [value, open]);

  const suggestions = useMemo(() => {
    const q = value.trim();
    const activeRemote = q.length >= 3 && remoteState.query === q ? remoteState.items : [];
    const merged: string[] = [];
    const seen = new Set<string>();
    for (const item of [...localSuggestions, ...activeRemote]) {
      const key = item.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(item);
      }
    }
    return merged.slice(0, 7);
  }, [localSuggestions, remoteState, value]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function pickSuggestion(item: string) {
    onChange(item);
    setOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      pickSuggestion(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <input
        type="text"
        value={value}
        autoComplete="off"
        onFocus={() => {
          setOpen(true);
          setActiveIndex(-1);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none focus:border-[#FF6B00] ${className}`}
      />
      {open && suggestions.length > 0 && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-52 overflow-y-auto rounded-xl border border-[var(--cera-border)] bg-[var(--cera-surface)] p-1 shadow-xl backdrop-blur-md"
        >
          {suggestions.map((item, idx) => {
            const active = idx === activeIndex || item.toLowerCase() === value.trim().toLowerCase();
            return (
              <button
                key={item}
                type="button"
                role="option"
                aria-selected={active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pickSuggestion(item);
                }}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                  active
                    ? "bg-[#FF6B00]/18 text-[var(--cera-orange-text)] font-semibold"
                    : "text-[var(--cera-text)] hover:bg-[#FF6B00]/10"
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                <span className="truncate">{item}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
