"use client";

import React, { useState } from "react";
import { ArrowLeft, Briefcase, Check, GraduationCap, MapPin, Sprout, Users } from "lucide-react";
import { GlowCard, OrangeButton, OutlineButton } from "@/components/ui/Primitives";
import { LocationAutocomplete } from "@/components/ui/LocationAutocomplete";
import type { CommunityPreferencesRecord } from "@/types/cera";

const GOALS = [
  { id: "Meet people", label: "Meet people", icon: Users },
  { id: "Learn new skills", label: "Learn new skills", icon: GraduationCap },
  { id: "Find projects", label: "Find projects", icon: Briefcase },
  { id: "Grow my community", label: "Grow my community", icon: Sprout },
];

const INTERESTS = [
  { id: "Events & Experiences", label: "Events & Experiences", img: "/images/seed/post-rain-show.jpg" },
  { id: "Technology", label: "Technology", img: "/images/seed/meetup-lighting-lab.jpg" },
  { id: "Real Estate", label: "Real Estate", img: "/images/cera/hero-skyline.jpg" },
  { id: "Fashion", label: "Fashion", img: "/images/seed/explore-fashion-photo.jpg" },
];

export function CommunityOnboardingCard({
  firstName,
  initial,
  onSave,
  onClose,
}: {
  firstName: string;
  initial: CommunityPreferencesRecord;
  onSave: (prefs: {
    goalsJson: string[];
    interestsJson: string[];
    city: string;
    onboardingDone: boolean;
  }) => Promise<void>;
  onClose: () => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [goals, setGoals] = useState<string[]>(initial.goalsJson || ["Meet people", "Find projects"]);
  const [interests, setInterests] = useState<string[]>(
    initial.interestsJson?.length ? initial.interestsJson : ["Events & Experiences"]
  );
  const [city, setCity] = useState(initial.city || "Indore");
  const [saving, setSaving] = useState(false);

  const toggle = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  async function finish(skip = false) {
    setSaving(true);
    try {
      await onSave({
        goalsJson: goals.length ? goals : ["Meet people"],
        interestsJson: interests.length ? interests : ["Events & Experiences"],
        city: city.trim() || "Indore",
        onboardingDone: true,
      });
      if (skip) onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <GlowCard glow className="p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {step === 2 && (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-8 h-8 rounded-lg border border-white/10 flex items-center justify-center text-[#B3B3C3] hover:text-white cursor-pointer"
              aria-label="Back to goals"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cera-orange-text)]">
              Personalise Community • Step {step} of 2
            </p>
            <h2 className="text-lg font-bold text-white">
              {step === 1 ? `What brings you here, ${firstName}?` : "Pick your interests & city"}
            </h2>
          </div>
        </div>
        <OutlineButton className="px-3 py-1.5 text-xs" onClick={() => finish(true)}>
          Skip
        </OutlineButton>
      </div>

      {/* Progress track */}
      <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full bg-[var(--cera-orange)] transition-all"
          style={{ width: step === 1 ? "50%" : "100%" }}
        />
      </div>

      {step === 1 ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-5 overflow-hidden rounded-2xl border border-white/10">
            <img
              src="/images/seed/meetup-poha-meet.jpg"
              alt="CERA Community crew"
              className="w-full h-48 md:h-56 object-cover"
            />
          </div>
          <div className="md:col-span-7 space-y-2.5">
            {GOALS.map((g) => {
              const Icon = g.icon;
              const active = goals.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggle(goals, setGoals, g.id)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-all text-left cursor-pointer ${
                    active
                      ? "border-[var(--cera-orange)] bg-[#FF6A00]/12 text-white"
                      : "border-white/10 bg-[#12121A] text-[#D8D8E4] hover:border-white/25"
                  }`}
                >
                  <span className="flex items-center gap-3 text-sm font-semibold">
                    <Icon className={`w-4 h-4 ${active ? "text-[var(--cera-orange-text)]" : "text-[#9A9AB0]"}`} />
                    {g.label}
                  </span>
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                      active
                        ? "bg-[var(--cera-orange)] border-[var(--cera-orange)] text-white"
                        : "border-white/20"
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                  </span>
                </button>
              );
            })}
            <OrangeButton className="w-full justify-center py-3 mt-2" onClick={() => setStep(2)}>
              Continue
            </OrangeButton>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {INTERESTS.map((item) => {
              const active = interests.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggle(interests, setInterests, item.id)}
                  className={`relative overflow-hidden rounded-2xl border h-36 text-left transition-all cursor-pointer group ${
                    active
                      ? "border-[var(--cera-orange)] ring-1 ring-[#FF6A00]/40"
                      : "border-white/10 hover:border-white/30"
                  }`}
                >
                  <img
                    src={item.img}
                    alt={item.label}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                  <span
                    className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-full flex items-center justify-center border ${
                      active
                        ? "bg-[var(--cera-orange)] border-[var(--cera-orange)] text-white"
                        : "border-white/40 bg-black/40"
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <span className="absolute bottom-3 left-3 right-3 text-xs font-bold text-white leading-tight">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
            <div className="flex-1">
              <label className="text-[11px] font-semibold text-[#9A9AB0] mb-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                Your Local City
              </label>
              <LocationAutocomplete
                value={city}
                onChange={setCity}
                placeholder="Search city (e.g. Indore, Mumbai)"
              />
            </div>
            <div className="sm:self-end">
              <OrangeButton
                className="w-full sm:w-auto px-6 py-3"
                disabled={saving}
                onClick={() => finish(false)}
              >
                {saving ? "Saving..." : "Show my Pulse"}
              </OrangeButton>
            </div>
          </div>
          <p className="text-[11px] text-[#7D7D90]">You can change your goals, interests, and city anytime.</p>
        </div>
      )}
    </GlowCard>
  );
}
