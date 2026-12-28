"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Sparkles } from "lucide-react";

const SKILL_CATALOG = [
  // Events, Stage, Production & Experiential
  "Event Management",
  "Stage Concepts",
  "Exhibition Design",
  "Live Brand Activations",
  "Experiential Marketing",
  "3D Design",
  "AutoCAD",
  "Blender",
  "SketchUp",
  "3ds Max",
  "Cinema 4D",
  "Vectorworks",
  "Unreal Engine",
  "Spatial Design",
  "Booth Fabrication",
  "AV Production",
  "LED Wall Engineering",
  "Lighting Design",
  "Sound Design",
  "Show Calling",
  "Stage Tech & Rigging",
  "On-Ground Operations",
  "Artist & Talent Management",
  "Hospitality & Delegate Ops",
  "Vendor Procurement",
  "Print & Signage Production",
  "Technical Direction",

  // Creative, Design & Media
  "Figma",
  "UI/UX Design",
  "Graphic Design",
  "Brand Identity",
  "Creative Direction",
  "Art Direction",
  "Adobe Photoshop",
  "Adobe Illustrator",
  "Adobe InDesign",
  "After Effects",
  "Premiere Pro",
  "DaVinci Resolve",
  "Motion Graphics",
  "Video Production",
  "Photography",
  "Copywriting",
  "Storyboarding",

  // Tech, Software & AI
  "React",
  "Next.js",
  "TypeScript",
  "JavaScript",
  "Python",
  "Node.js",
  "HTML & CSS",
  "Tailwind CSS",
  "PostgreSQL",
  "MongoDB",
  "GraphQL",
  "REST API Design",
  "Full-Stack Development",
  "Frontend Development",
  "Backend Development",
  "Mobile App Development",
  "Flutter",
  "React Native",
  "AWS",
  "Docker",
  "Kubernetes",
  "CI/CD",
  "Git & GitHub",
  "AI / LLM Integration",
  "Prompt Engineering",
  "Machine Learning",
  "Data Analytics",
  "SQL",
  "Power BI",
  "Tableau",
  "QA & Test Automation",
  "Cybersecurity",
  "System Architecture",
  "AR / VR Development",
  "Unity 3D",

  // Business, Strategy, Marketing & Ops
  "Project Management",
  "Product Management",
  "Product Strategy",
  "Client Servicing",
  "Account Management",
  "Business Development",
  "B2B Sales",
  "Partnership Management",
  "Operations Management",
  "Budgeting & Costing",
  "Financial Modeling",
  "Contract Negotiation",
  "Team Leadership",
  "Agile / Scrum",
  "Digital Marketing",
  "Performance Marketing",
  "Social Media Strategy",
  "Content Strategy",
  "SEO / SEM",
  "PR & Communications",
  "Brand Strategy",
  "Supply Chain & Logistics",
  "Procurement & Sourcing",
  "HR & Talent Acquisition",
  "Customer Success",
];

function matchSkills(query: string, existingSkills: string[], industries: string[]): string[] {
  const existingSet = new Set(existingSkills.map((s) => s.trim().toLowerCase()));
  const pool = SKILL_CATALOG.filter((s) => !existingSet.has(s.toLowerCase()));
  const q = query.trim().toLowerCase();

  if (!q) {
    // Prioritize industry-relevant starters when empty & focused
    const indText = industries.join(" ").toLowerCase();
    const starters =
      indText.includes("tech") || indText.includes("software")
        ? ["React", "TypeScript", "Next.js", "Python", "Node.js", "Figma", "AI / LLM Integration"]
        : indText.includes("design") || indText.includes("media")
        ? ["Figma", "Adobe Photoshop", "After Effects", "Creative Direction", "Blender", "UI/UX Design"]
        : [
            "AutoCAD",
            "Blender",
            "Figma",
            "Project Management",
            "AV Production",
            "Client Servicing",
            "Vendor Procurement",
          ];
    const filteredStarters = starters.filter((s) => !existingSet.has(s.toLowerCase()));
    return (filteredStarters.length > 0 ? filteredStarters : pool).slice(0, 7);
  }

  const starts: string[] = [];
  const wordMatch: string[] = [];
  const contains: string[] = [];

  for (const skill of pool) {
    const lower = skill.toLowerCase();
    if (lower.startsWith(q)) {
      starts.push(skill);
    } else if (lower.split(/[\s/&-]+/).some((w) => w.startsWith(q))) {
      wordMatch.push(skill);
    } else if (lower.includes(q)) {
      contains.push(skill);
    }
  }
  return [...starts, ...wordMatch, ...contains].slice(0, 8);
}

export function SkillAutocomplete({
  value,
  onChange,
  onSelectSkill,
  existingSkills = [],
  industries = [],
  placeholder = "+ Add skill or tool (e.g. AutoCAD, Blender, Figma)",
  className = "",
}: {
  value: string;
  onChange: (nextValue: string) => void;
  onSelectSkill: (skillName: string) => void;
  existingSkills?: string[];
  industries?: string[];
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(
    () => matchSkills(value, existingSkills, industries),
    [value, existingSkills, industries]
  );

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function pickSkill(skill: string) {
    onSelectSkill(skill);
    setActiveIndex(-1);
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && suggestions.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && suggestions.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && activeIndex >= 0 && suggestions[activeIndex]) {
        pickSkill(suggestions[activeIndex]);
      } else if (value.trim()) {
        pickSkill(value.trim());
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <div ref={containerRef} className="relative flex-1">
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
        className={`w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-1.5 text-xs text-[var(--cera-text)] outline-none focus:border-[#FF6B00] ${className}`}
      />
      {open && suggestions.length > 0 && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-52 overflow-y-auto rounded-xl border border-[var(--cera-border)] bg-[var(--cera-surface)] p-1 shadow-xl backdrop-blur-md"
        >
          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--cera-text-muted)] flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#FF6B00]" />
            {value.trim() ? "Matching skills & tools" : "Suggested skills & tools"}
          </p>
          {suggestions.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={item}
                type="button"
                role="option"
                aria-selected={active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pickSkill(item);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                  active
                    ? "bg-[#FF6B00]/18 text-[var(--cera-orange-text)] font-semibold"
                    : "text-[var(--cera-text)] hover:bg-[#FF6B00]/10"
                }`}
              >
                <span className="truncate">{item}</span>
                <Plus className="w-3 h-3 text-[#FF6B00] shrink-0" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
