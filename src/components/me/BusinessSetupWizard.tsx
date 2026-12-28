"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Database,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Mic,
  Plus,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import { CeraSignatureEmblem } from "@/components/brand/CeraIcons";
import { VoiceRecorderWidget } from "@/components/cera/VoiceRecorderWidget";
import { LocationAutocomplete } from "@/components/ui/LocationAutocomplete";
import {
  CeraAiGeneratedBadge,
  FileUploadButton,
  GlowCard,
  OrangeButton,
  OutlineButton,
  ProgressBar,
  StatusBadge,
  SubScreenHeader,
} from "@/components/ui/Primitives";
import type { BusinessSetupSynthesis } from "@/lib/ai/gemini";

const WIZARD_INDUSTRIES = [
  {
    id: "Events & Experiences",
    label: "Events & Experiences",
    image: "/images/cera/hero-skyline.jpg",
    subtitle: "Live events, activations, venues & production",
  },
  {
    id: "Technology",
    label: "Technology",
    image: "/images/cera/portfolio-wave.jpg",
    subtitle: "Software, SaaS, AI & product teams",
  },
  {
    id: "Real Estate",
    label: "Real Estate",
    image: "/images/cera/hero-skyline.jpg",
    subtitle: "Developers, commercial spaces & prop-tech",
  },
  {
    id: "Fashion",
    label: "Fashion",
    image: "/images/cera/portfolio-wave.jpg",
    subtitle: "Design studios, D2C labels & apparel",
  },
  {
    id: "Business & Everyday Work",
    label: "Universal Business",
    image: "/images/cera/portfolio-wave.jpg",
    subtitle: "Agencies, consulting, retail or multi-service ops",
  },
] as const;

type InputModeId = "voice" | "chat" | "docs" | "website" | "images" | "import" | "manual";

const INTAKE_MODES: Array<{
  id: InputModeId;
  title: string;
  subtitle: string;
  badge?: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "voice", title: "Talk to CERA", subtitle: "Explain your business by voice", badge: "Recommended", Icon: Mic },
  { id: "chat", title: "Chat with CERA", subtitle: "Have a detailed conversation (English/Hindi/Hinglish)", Icon: MessageSquare },
  { id: "docs", title: "Upload Documents", subtitle: "Share company profile, decks, SOPs (R2)", Icon: FileText },
  { id: "website", title: "Share Website", subtitle: "Provide your company or brand website", Icon: Globe },
  { id: "images", title: "Share Images", subtitle: "Share setup photos, work or team references", Icon: ImageIcon },
  { id: "import", title: "Import Data", subtitle: "Paste or upload CSV/JSON team & service list", Icon: Database },
  { id: "manual", title: "Manual Setup", subtitle: "Prefer classic form entry? Switch to manual", Icon: Settings },
];

export function BusinessSetupWizard({
  userName,
  onSwitchManual,
  onCancel,
  onCreated,
  onToast,
}: {
  userName: string;
  onSwitchManual: () => void;
  onCancel: () => void;
  onCreated: (businessId: string) => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [industry, setIndustry] = useState("Events & Experiences");
  const [businessName, setBusinessName] = useState("");
  const [location, setLocation] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [companyType, setCompanyType] = useState<"startup" | "sme" | "enterprise" | "other">("startup");

  const [inputMode, setInputMode] = useState<InputModeId>("chat");
  const [notes, setNotes] = useState("");
  const [uploadedDocs, setUploadedDocs] = useState<
    Array<{
      name: string;
      size?: string;
      url?: string;
      storageKey?: string;
      mimeType?: string;
      bucketType?: "private" | "public";
    }>
  >([]);
  const [clarifyAnswers, setClarifyAnswers] = useState<Record<number, string>>({});

  const [synthesizing, setSynthesizing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMetaNote, setAiMetaNote] = useState<string | null>(null);
  const [aiGeneratedDna, setAiGeneratedDna] = useState(false);
  const [saving, setSaving] = useState(false);

  const [dna, setDna] = useState<BusinessSetupSynthesis>({
    businessFocus: "",
    positioning: "Experience-Led Growth Partner",
    shortDescription: "",
    operatingStyle: "Project-based, multi-team collaborative execution",
    serviceCategories: ["Event Management", "Brand Experiences"],
    productLines: [],
    understandingBullets: [],
    clarificationQuestions: [
      "What are your main service categories?",
      "How does a new client requirement reach your team?",
      "What are your key project stages?",
      "Which tools do you already use (Slack, Gmail, Tally, CRM)?",
    ],
    proposedDepartments: [
      {
        name: "Creative",
        description: "Concepts, Design, Content, Experiences & Innovation",
        roles: [
          { title: "Creative Head", responsibilities: "Creative vision & campaign direction", skills: ["Direction", "Strategy"] },
          { title: "Experience Designer", responsibilities: "Visitor journeys & activation layouts", skills: ["3D Design", "Spatial"] },
        ],
      },
      {
        name: "Production",
        description: "Fabrication, Setups, Tech, AV, Installations & Build",
        roles: [
          { title: "Production Lead", responsibilities: "Vendor execution, stage truss & technical specs", skills: ["AV", "Fabrication"] },
        ],
      },
      {
        name: "Operations",
        description: "Planning, Venue, Logistics, Vendor & On-Ground Ops",
        roles: [
          { title: "Operations Manager", responsibilities: "Timeline readiness & client sign-offs", skills: ["Operations", "Logistics"] },
        ],
      },
    ],
  });

  const [activeDeptTab, setActiveDeptTab] = useState(0);
  const [newDeptName, setNewDeptName] = useState("");
  const [newRoleTitle, setNewRoleTitle] = useState("");
  const [newRoleResp, setNewRoleResp] = useState("");

  async function runAiBusinessAnalysis() {
    if (!businessName.trim()) {
      onToast("Please enter your Business Name first");
      setStep(1);
      return;
    }
    const combinedNotes = [
      notes.trim(),
      Object.entries(clarifyAnswers)
        .filter(([, v]) => v.trim())
        .map(([idx, v]) => `Q${Number(idx) + 1}: ${dna.clarificationQuestions[Number(idx)] || ""} -> ${v}`)
        .join("\n"),
    ]
      .filter(Boolean)
      .join("\n\n");

    if (!combinedNotes && !websiteUrl.trim() && uploadedDocs.length === 0) {
      // Seed clean template structure without wasting AI call if empty
      setDna((prev) => ({
        ...prev,
        businessFocus: `${industry} — Client Execution & Growth`,
        shortDescription: `${businessName.trim()} operates in ${industry}, managing projects, teams, and vendor execution cleanly on CERA Circle.`,
      }));
      setStep(4);
      return;
    }

    setAiError(null);
    setAiMetaNote(null);
    setSynthesizing(true);
    try {
      const res = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "business_setup_synthesize",
          businessName: businessName.trim(),
          industry,
          inputMode,
          notes: combinedNotes || `${businessName} operates in ${industry}.`,
          websiteUrl: websiteUrl.trim(),
          fileNames: uploadedDocs.map((d) => d.name),
          files: uploadedDocs
            .filter((d) => Boolean(d.storageKey))
            .map((d) => ({
              name: d.name,
              storageKey: d.storageKey!,
              mimeType: d.mimeType || "application/octet-stream",
              bucketType: d.bucketType || ("private" as const),
            })),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.result) {
        const s = json.result as BusinessSetupSynthesis;
        setDna({
          businessFocus: s.businessFocus || `${businessName.trim()} — ${industry}`,
          positioning: s.positioning || "Execution-Led Organisation",
          shortDescription: s.shortDescription || notes.slice(0, 260),
          operatingStyle: s.operatingStyle || "Collaborative Project Delivery",
          serviceCategories:
            s.serviceCategories?.length ? s.serviceCategories : [industry],
          productLines: s.productLines || [],
          understandingBullets: s.understandingBullets || [],
          clarificationQuestions:
            s.clarificationQuestions?.length
              ? s.clarificationQuestions
              : dna.clarificationQuestions,
          proposedDepartments:
            s.proposedDepartments?.length
              ? s.proposedDepartments
              : dna.proposedDepartments,
        });
        setAiGeneratedDna(true);
        setStep(4);
        const extras: string[] = [];
        if (json.websiteFetched) extras.push("website crawled");
        if (json.filesAnalyzed > 0) extras.push(`${json.filesAnalyzed} file(s) read`);
        if (extras.length > 0) {
          setAiMetaNote(`Gemini AI analyzed: ${extras.join(" + ")}`);
        } else {
          setAiMetaNote("Gemini AI analyzed your business notes");
        }
        onToast(
          extras.length > 0
            ? `CERA read your ${extras.join(" & ")} and built Business DNA!`
            : "CERA structured your Business DNA & Departments!"
        );
      } else {
        const msg = json.error || "AI response failed — using editable template below.";
        setAiError(msg);
        setDna((prev) => ({
          ...prev,
          businessFocus: prev.businessFocus || `${businessName.trim()} — ${industry}`,
        }));
        onToast(msg);
        setAiGeneratedDna(true);
        setStep(4);
      }
    } finally {
      setSynthesizing(false);
    }
  }

  async function finalizeCreateBusiness() {
    if (!businessName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/v1/me/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: businessName.trim(),
          industry,
          companyType,
          location: location.trim(),
          website: websiteUrl.trim(),
          shortDescription: dna.shortDescription.trim() || `${businessName} (${industry})`,
          serviceCategories: dna.serviceCategories,
          productLines: dna.productLines,
          highlights: [
            { title: dna.positioning || "Business Focus", subtitle: dna.operatingStyle, icon: "award" },
            { title: `${dna.proposedDepartments.length} Departments`, subtitle: "Ready for work execution", icon: "shield" },
          ],
          departments: dna.proposedDepartments.map((dept) => ({
            name: dept.name,
            description: dept.description,
            bannerUrl: "/images/cera/hero-skyline.jpg",
            roles: dept.roles,
          })),
          dnaSummary: `${dna.businessFocus} • ${dna.positioning} • ${dna.operatingStyle}`,
          isDraft: false,
          switchActive: true,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast(json.error || "Could not create business");
        return;
      }
      onToast(`${businessName.trim()} created with ${dna.proposedDepartments.length} departments!`);
      await onCreated(json.id);
    } finally {
      setSaving(false);
    }
  }

  const activeDept = dna.proposedDepartments[activeDeptTab] || dna.proposedDepartments[0];

  return (
    <div className="space-y-4">
      <SubScreenHeader
        title="Business Setup with CERA"
        subtitle={`Guided setup for ${userName} • Step ${step} of 6`}
        onBack={step === 1 ? onCancel : () => setStep((step - 1) as typeof step)}
        rightSlot={
          <OutlineButton onClick={onSwitchManual} className="text-[11px] px-3 py-1">
            Do It Manually
          </OutlineButton>
        }
      />

      <ProgressBar
        value={Math.round((step / 6) * 100)}
        label="Business Setup Journey (V01–V06)"
      />

      {/* V01-V02: Choose Industry + Business Name */}
      {step === 1 && (
        <div className="space-y-4">
          <GlowCard glow className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <CeraSignatureEmblem size={42} glow />
              <div>
                <p className="text-sm font-extrabold">
                  Start Your Business on CERA Circle
                </p>
                <p className="text-xs text-[var(--cera-text-muted)]">
                  Plan • Organise • Execute • Grow — CERA builds your operating ecosystem with you.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {WIZARD_INDUSTRIES.map((ind, idx) => {
                const selected = industry === ind.id;
                return (
                  <button
                    key={ind.id}
                    type="button"
                    onClick={() => setIndustry(ind.id)}
                    className={`relative overflow-hidden rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                      idx === WIZARD_INDUSTRIES.length - 1 ? "col-span-2" : ""
                    } ${
                      selected
                        ? "border-[#FF6B00] shadow-[0_0_20px_rgba(255,107,0,0.3)]"
                        : "border-[var(--cera-border)] bg-[var(--cera-surface)]"
                    }`}
                  >
                    <img
                      src={ind.image}
                      alt={ind.label}
                      className="absolute inset-0 w-full h-full object-cover opacity-25"
                    />
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold">{ind.label}</p>
                        <p className="text-[10px] text-[var(--cera-text-muted)] mt-0.5">
                          {ind.subtitle}
                        </p>
                      </div>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-[#FF6B00] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="block space-y-1">
                <span className="text-xs font-bold">Business Name *</span>
                <input
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Creative Era Events & Experiences"
                  className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <LocationAutocomplete
                  value={location}
                  onChange={setLocation}
                  placeholder="Primary City / HQ (e.g. New Delhi, India)"
                />
                <div className="grid grid-cols-4 gap-1">
                  {(["startup", "sme", "enterprise", "other"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setCompanyType(t)}
                      className={`rounded-lg py-1.5 text-[10px] font-semibold capitalize border cursor-pointer ${
                        companyType === t
                          ? "bg-[#FF6B00] border-[#FF8C24] text-white"
                          : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-text-muted)]"
                      }`}
                    >
                      {t === "sme" ? "SME" : t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <OrangeButton
              onClick={() => {
                if (!businessName.trim()) {
                  onToast("Enter your Business Name to continue");
                  return;
                }
                setStep(2);
              }}
              className="w-full py-2.5 text-xs"
            >
              Meet Your CERA Master <ArrowRight className="w-4 h-4" />
            </OrangeButton>
          </GlowCard>
        </div>
      )}

      {/* V02 Screen 3: Choose How to Explain Your Business (7 Modes) */}
      {step === 2 && (
        <GlowCard glow className="p-4 space-y-3">
          <div className="flex items-center gap-3">
            <CeraSignatureEmblem size={44} glow />
            <div>
              <p className="text-sm font-bold">
                How Would You Like to Explain {businessName}?
              </p>
              <p className="text-xs text-[var(--cera-text-muted)]">
                Talk, chat, upload documents/images, share website, or import CSV.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {INTAKE_MODES.map((m) => {
              const Icon = m.Icon;
              const selected = inputMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    if (m.id === "manual") {
                      onSwitchManual();
                      return;
                    }
                    setInputMode(m.id);
                    setStep(3);
                  }}
                  className={`w-full rounded-xl border p-3 flex items-center justify-between gap-3 text-left cursor-pointer transition-all ${
                    selected
                      ? "border-[#FF6B00] bg-[#FF6B00]/12"
                      : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)] hover:border-[#FF6B00]/50"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/35 flex items-center justify-center text-[var(--cera-orange-text)] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold">{m.title}</p>
                        {m.badge && <StatusBadge label={m.badge} tone="orange" />}
                      </div>
                      <p className="text-[11px] text-[var(--cera-text-muted)] truncate">
                        {m.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[var(--cera-text-muted)] shrink-0" />
                </button>
              );
            })}
          </div>
        </GlowCard>
      )}

      {/* V03: Multimodal Business Conversation & Intake */}
      {step === 3 && (
        <div className="space-y-3">
          {inputMode === "voice" && (
            <VoiceRecorderWidget
              title="Talking to CERA"
              subtitle="Tell CERA about your business, vision, teams, or how you work."
              onTranscriptChange={(txt) => setNotes(txt)}
            />
          )}

          <GlowCard glow className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-xs font-bold">
                Business Context, Documents &amp; Website
              </p>
              <div className="flex gap-1.5 flex-wrap">
                {(["voice", "chat", "docs", "website"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setInputMode(tab)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize border cursor-pointer ${
                      inputMode === tab
                        ? "bg-[#FF6B00] border-[#FF8C24] text-white"
                        : "border-[var(--cera-border)] text-[var(--cera-text-muted)]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tell CERA about your company, services, teams (Creative, Production, Operations...), key deliverables, or paste CSV data (English / Hindi / Hinglish)..."
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-xs text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="Company Website (https://...)"
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
              <div className="flex items-center gap-2">
                <FileUploadButton
                  label="Attach PDF / Images / CSV"
                  accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.csv"
                  bucketType="private"
                  category="business-setup-docs"
                  contextType="personal"
                  onUploaded={(up) => {
                    setUploadedDocs((prev) => [
                      ...prev,
                      {
                        name: up.fileName,
                        url: up.publicUrl || undefined,
                        storageKey: up.storageKey,
                        mimeType: up.mimeType,
                        bucketType: "private",
                      },
                    ]);
                    onToast(`Uploaded ${up.fileName}`);
                  }}
                />
              </div>
            </div>

            {uploadedDocs.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {uploadedDocs.map((doc, i) => (
                  <StatusBadge key={i} label={doc.name} tone="orange" />
                ))}
              </div>
            )}

            <OrangeButton
              loading={synthesizing}
              onClick={runAiBusinessAnalysis}
              className="w-full py-2.5 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {synthesizing ? "CERA Understanding Your Business..." : "Understand & Build Business DNA →"}
            </OrangeButton>
          </GlowCard>
        </div>
      )}

      {/* V04: CERA Clarifies & Current Understanding */}
      {step === 4 && (
        <div className="space-y-3">
          <GlowCard glow className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[var(--cera-orange-text)]" />
                <p className="text-sm font-bold">{businessName}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <StatusBadge label="Current Understanding" tone="green" />
                {aiGeneratedDna && (
                  <CeraAiGeneratedBadge label="Generated by CERA AI • Editable" />
                )}
                {aiMetaNote && <StatusBadge label={aiMetaNote} tone="amber" />}
              </div>
            </div>

            {aiError && (
              <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">
                {aiError}
              </p>
            )}

            <div className="space-y-2 text-xs">
              <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-1.5">
                <p className="text-[11px] font-bold text-[var(--cera-orange-text)]">
                  Business Focus
                </p>
                <input
                  value={dna.businessFocus}
                  onChange={(e) => setDna({ ...dna, businessFocus: e.target.value })}
                  className="w-full bg-transparent font-semibold text-[var(--cera-text)] outline-none border-b border-[var(--cera-border)] pb-1"
                />
                <p className="text-[11px] font-bold text-[var(--cera-orange-text)] pt-1">
                  Operating Style
                </p>
                <input
                  value={dna.operatingStyle}
                  onChange={(e) => setDna({ ...dna, operatingStyle: e.target.value })}
                  className="w-full bg-transparent text-[var(--cera-text)] outline-none"
                />
                {dna.understandingBullets.length > 0 && (
                  <div className="pt-2 border-t border-[var(--cera-border)]/50 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--cera-text-muted)]">
                      Key Insights Extracted
                    </p>
                    {dna.understandingBullets.slice(0, 4).map((b, i) => (
                      <p key={i} className="text-[11px] text-[var(--cera-text-muted)]">
                        • {b}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-2">
                <p className="text-[11px] font-bold">
                  CERA Clarifies (Optional — Add detail for stronger DNA)
                </p>
                {dna.clarificationQuestions.slice(0, 4).map((q, idx) => (
                  <div key={idx} className="space-y-1">
                    <p className="text-[11px] text-[var(--cera-text-muted)]">
                      {idx + 1}. {q}
                    </p>
                    <input
                      value={clarifyAnswers[idx] || ""}
                      onChange={(e) =>
                        setClarifyAnswers((prev) => ({ ...prev, [idx]: e.target.value }))
                      }
                      placeholder="Optional reply..."
                      className="w-full rounded-lg border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-2.5 py-1.5 text-[11px] text-[var(--cera-text)] outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <OutlineButton glow onClick={runAiBusinessAnalysis} className="py-2 text-xs">
                Refine with Answers
              </OutlineButton>
              <OrangeButton onClick={() => setStep(5)} className="py-2 text-xs">
                Confirm &amp; Build DNA →
              </OrangeButton>
            </div>
          </GlowCard>
        </div>
      )}

      {/* V05: Business DNA & Profile Preview */}
      {step === 5 && (
        <GlowCard glow className="overflow-hidden">
          <div className="h-28 relative overflow-hidden">
            <img
              src="/images/cera/hero-skyline.jpg"
              alt={businessName}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0F16] via-[#0D0F16]/45 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
              <div>
                <StatusBadge label="Business Profile Preview • Draft" tone="amber" />
                <h3 className="text-base font-extrabold text-white mt-1">
                  {businessName}
                </h3>
              </div>
              <CeraSignatureEmblem size={32} glow />
            </div>
          </div>

          <div className="p-4 space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[var(--cera-orange-text)]">
                Positioning
              </span>
              <input
                value={dna.positioning}
                onChange={(e) => setDna({ ...dna, positioning: e.target.value })}
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs font-semibold outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[var(--cera-orange-text)]">
                About Us &amp; Service Catalogue
              </span>
              <textarea
                rows={3}
                value={dna.shortDescription}
                onChange={(e) => setDna({ ...dna, shortDescription: e.target.value })}
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
              />
            </label>

            <div className="flex flex-wrap gap-1.5">
              {dna.serviceCategories.map((cat) => (
                <StatusBadge key={cat} label={cat} tone="orange" />
              ))}
            </div>

            <OrangeButton onClick={() => setStep(6)} className="w-full py-2.5 text-xs">
              Approve DNA &amp; Review Departments →
            </OrangeButton>
          </div>
        </GlowCard>
      )}

      {/* V06: Proposed Departments & Roles */}
      {step === 6 && (
        <div className="space-y-3">
          <GlowCard glow className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <p className="text-sm font-bold flex items-center gap-2 flex-wrap">
                  Proposed Departments &amp; Roles
                  {aiGeneratedDna && <CeraAiGeneratedBadge label="Generated by CERA AI" />}
                </p>
                <p className="text-[11px] text-[var(--cera-text-muted)]">
                  Edit departments or roles before creating your live organization ecosystem.
                </p>
              </div>
              <StatusBadge label={`${dna.proposedDepartments.length} Teams`} tone="green" />
            </div>

            {/* Department Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {dna.proposedDepartments.map((dept, i) => (
                <button
                  key={dept.name + i}
                  type="button"
                  onClick={() => setActiveDeptTab(i)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                    activeDeptTab === i
                      ? "cera-pill-active-white"
                      : "border-[var(--cera-border)] bg-[var(--cera-surface)] text-[var(--cera-text-muted)]"
                  }`}
                >
                  <Layers className="w-3 h-3 inline mr-1" />
                  {dept.name} ({dept.roles.length})
                </button>
              ))}
            </div>

            {/* Active Department Roles List */}
            {activeDept && (
              <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold">{activeDept.name} Department</p>
                    <p className="text-[11px] text-[var(--cera-text-muted)]">
                      {activeDept.description}
                    </p>
                  </div>
                  {dna.proposedDepartments.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDna((prev) => ({
                          ...prev,
                          proposedDepartments: prev.proposedDepartments.filter((_, idx) => idx !== activeDeptTab),
                        }));
                        setActiveDeptTab(0);
                      }}
                      className="text-rose-400 p-1 cursor-pointer"
                      aria-label="Remove department"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {activeDept.roles.map((r, rIdx) => (
                  <div
                    key={r.title + rIdx}
                    className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-surface)] p-2.5 flex items-start justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-bold">{r.title}</p>
                      <p className="text-[11px] text-[var(--cera-text-muted)]">
                        {r.responsibilities}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDna((prev) => ({
                          ...prev,
                          proposedDepartments: prev.proposedDepartments.map((d, dIdx) =>
                            dIdx === activeDeptTab
                              ? { ...d, roles: d.roles.filter((_, idx) => idx !== rIdx) }
                              : d
                          ),
                        }))
                      }
                      className="text-rose-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {/* Add Role Inline */}
                <div className="flex gap-1.5 pt-1">
                  <input
                    value={newRoleTitle}
                    onChange={(e) => setNewRoleTitle(e.target.value)}
                    placeholder="New role title..."
                    className="flex-1 rounded-lg border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-2.5 py-1.5 text-xs outline-none"
                  />
                  <input
                    value={newRoleResp}
                    onChange={(e) => setNewRoleResp(e.target.value)}
                    placeholder="Key responsibility..."
                    className="flex-1 rounded-lg border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-2.5 py-1.5 text-xs outline-none"
                  />
                  <OutlineButton
                    onClick={() => {
                      if (!newRoleTitle.trim()) return;
                      setDna((prev) => ({
                        ...prev,
                        proposedDepartments: prev.proposedDepartments.map((d, dIdx) =>
                          dIdx === activeDeptTab
                            ? {
                                ...d,
                                roles: [
                                  ...d.roles,
                                  {
                                    title: newRoleTitle.trim(),
                                    responsibilities: newRoleResp.trim() || "Department execution",
                                    skills: [],
                                  },
                                ],
                              }
                            : d
                        ),
                      }));
                      setNewRoleTitle("");
                      setNewRoleResp("");
                    }}
                    className="px-2.5 py-1 text-xs"
                  >
                    + Role
                  </OutlineButton>
                </div>
              </div>
            )}

            {/* Add Department Inline */}
            <div className="flex gap-2">
              <input
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                placeholder="+ Add Department (e.g. Client Servicing, Finance)"
                className="flex-1 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
              />
              <OutlineButton
                onClick={() => {
                  if (!newDeptName.trim()) return;
                  setDna((prev) => ({
                    ...prev,
                    proposedDepartments: [
                      ...prev.proposedDepartments,
                      {
                        name: newDeptName.trim(),
                        description: "Department responsibilities",
                        roles: [{ title: `${newDeptName.trim()} Lead`, responsibilities: "Own deliverables & SLA", skills: [] }],
                      },
                    ],
                  }));
                  setActiveDeptTab(dna.proposedDepartments.length);
                  setNewDeptName("");
                }}
                className="px-3 py-2 text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </OutlineButton>
            </div>

            <OrangeButton
              loading={saving}
              onClick={finalizeCreateBusiness}
              className="w-full py-2.5 text-xs"
            >
              <CheckCircle2 className="w-4 h-4" /> Approve &amp; Add to Ecosystem →
            </OrangeButton>
          </GlowCard>
        </div>
      )}
    </div>
  );
}
