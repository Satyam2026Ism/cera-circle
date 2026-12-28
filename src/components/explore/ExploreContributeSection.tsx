"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Lock,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import {
  CeraAiGeneratedBadge,
  FileUploadButton,
  GlowCard,
  OrangeButton,
  OutlineButton,
  StatusBadge,
  SubScreenHeader,
} from "@/components/ui/Primitives";
import { ECO_ICON_MAP } from "./ExploreArtwork";
import { CeraSignatureEmblem } from "@/components/brand/CeraIcons";
import type { PreviewTarget } from "./ListingPreviewModal";
import {
  AVAILABILITY_OPTIONS,
  COMMERCIAL_MODELS,
  CONTRIBUTION_ENTRIES,
  EXPLORE_ECOSYSTEMS,
  IDEA_CATEGORIES,
  IDEA_DEAL_MODELS,
} from "@/lib/explore-catalog";
import type {
  ExploreListingRecord,
  ExploreMediaAsset,
  MePayload,
} from "@/types/cera";

const GEO_PRESETS = [
  "India (All)",
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Hyderabad",
  "UAE",
  "Singapore",
];

function buildDraftRecord(params: {
  id?: string;
  identityContextType: "personal" | "business";
  identityBusinessId: string | null;
  ecosystemId: string;
  contributionType: string;
  title: string;
  category: string;
  summary: string;
  commercialModel: string;
  pricingLabel: string;
  serviceArea: string;
  availability: string;
  visibility: "public" | "teaser" | "confidential" | "private";
  status: string;
  specsJson: ExploreListingRecord["specsJson"];
}): ExploreListingRecord {
  const now = new Date().toISOString();
  return {
    id: params.id || "preview_temp",
    contextType: params.identityContextType,
    ownerUserId: "self",
    businessId: params.identityBusinessId,
    ecosystemId: params.ecosystemId,
    contributionType: params.contributionType,
    title: params.title || "Untitled Listing Preview",
    category: params.category || "General",
    summary: params.summary,
    commercialModel: params.commercialModel,
    pricingLabel: params.pricingLabel,
    serviceArea: params.serviceArea,
    availability: params.availability,
    visibility: params.visibility,
    status: params.status,
    completenessPercent: 80,
    specsJson: params.specsJson,
    reviewNote: "",
    submittedAt: null,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function ExploreContributeSection({
  data,
  presetEcoId,
  editingListing,
  onClearEditing,
  onOpenPreview,
  onSaved,
  onToast,
}: {
  data: MePayload;
  presetEcoId?: string | null;
  editingListing?: ExploreListingRecord | null;
  onClearEditing: () => void;
  onOpenPreview: (target: PreviewTarget) => void;
  onSaved: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const initialEntry = useMemo(() => {
    if (editingListing) {
      return (
        CONTRIBUTION_ENTRIES.find(
          (c) =>
            c.label === editingListing.contributionType ||
            c.ecosystemId === editingListing.ecosystemId
        ) || CONTRIBUTION_ENTRIES[0]
      );
    }
    if (presetEcoId) {
      return (
        CONTRIBUTION_ENTRIES.find((c) => c.ecosystemId === presetEcoId) ||
        CONTRIBUTION_ENTRIES[0]
      );
    }
    return CONTRIBUTION_ENTRIES[0];
  }, [editingListing, presetEcoId]);

  // Step 0 = Screen 13 grid, Step 1 = Screen 14 identity, Step 2 = Screen 15 or Screen 18
  const [step, setStep] = useState<0 | 1 | 2>(
    editingListing ? 2 : presetEcoId ? 1 : 0
  );
  const [entryId, setEntryId] = useState<string>(initialEntry.id);
  const activeEntry =
    CONTRIBUTION_ENTRIES.find((c) => c.id === entryId) ||
    CONTRIBUTION_ENTRIES[0];

  const [identityType, setIdentityType] = useState<"personal" | "business">(
    editingListing?.contextType || data.activeContext.type
  );
  const eligibleBusinesses = data.businesses.filter(
    (b) =>
      b.myRole === "owner" ||
      b.myPermissions.includes("full_access") ||
      b.myPermissions.includes("admin") ||
      b.myPermissions.includes("offers")
  );
  const [selectedBizId, setSelectedBizId] = useState<string | null>(
    editingListing?.businessId ||
      data.activeContext.businessId ||
      eligibleBusinesses[0]?.id ||
      null
  );

  const [ecosystemId, setEcosystemId] = useState<string>(
    editingListing?.ecosystemId || initialEntry.ecosystemId
  );
  const [category, setCategory] = useState<string>(
    editingListing?.category || initialEntry.subCategories[0] || "Services"
  );
  const [title, setTitle] = useState<string>(editingListing?.title || "");
  const [summary, setSummary] = useState<string>(editingListing?.summary || "");
  const [commercialModel, setCommercialModel] = useState<string>(
    editingListing?.commercialModel || COMMERCIAL_MODELS[0]
  );
  const [pricingLabel, setPricingLabel] = useState<string>(
    editingListing?.pricingLabel || "On Request"
  );
  const [geoTags, setGeoTags] = useState<string[]>(
    editingListing?.serviceArea
      ? editingListing.serviceArea
          .split("•")
          .map((s) => s.trim())
          .filter(Boolean)
      : ["India (All)"]
  );
  const [geoInput, setGeoInput] = useState("");
  const [availability, setAvailability] = useState<string>(
    editingListing?.availability || AVAILABILITY_OPTIONS[0]
  );

  // Portfolio, Media, Credentials & Category Fields
  const initialSpecs = editingListing?.specsJson || {};
  const [media, setMedia] = useState<ExploreMediaAsset[]>(
    Array.isArray(initialSpecs.media) ? initialSpecs.media : []
  );
  const [portfolioLinks, setPortfolioLinks] = useState<string[]>(
    Array.isArray(initialSpecs.portfolioLinks) ? initialSpecs.portfolioLinks : []
  );
  const [linkInput, setLinkInput] = useState("");
  const [credentials, setCredentials] = useState<string[]>(
    Array.isArray(initialSpecs.credentials) ? initialSpecs.credentials : []
  );
  const [credInput, setCredInput] = useState("");
  const [tags, setTags] = useState<string[]>(
    Array.isArray(initialSpecs.tags) ? initialSpecs.tags : []
  );
  const [categoryFields, setCategoryFields] = useState<Record<string, string>>(
    (initialSpecs.categoryFields as Record<string, string>) || {}
  );

  // Idea-specific fields (Screen 18)
  const [teaserSummary, setTeaserSummary] = useState<string>(
    initialSpecs.teaserSummary || editingListing?.summary || ""
  );
  const [detailedDesc, setDetailedDesc] = useState<string>(
    initialSpecs.detailedDescription || ""
  );
  const [desiredDealModel, setDesiredDealModel] = useState<string>(
    initialSpecs.desiredDealModel || IDEA_DEAL_MODELS[0]
  );
  const [visibility, setVisibility] = useState<
    "public" | "teaser" | "confidential" | "private"
  >(
    (editingListing?.visibility as
      | "public"
      | "teaser"
      | "confidential"
      | "private") || (ecosystemId === "EX09" ? "confidential" : "public")
  );

  const [submitting, setSubmitting] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiPolished, setAiPolished] = useState(false);

  const activeBiz = data.businesses.find((b) => b.id === selectedBizId) || null;
  const activeEcoMeta =
    EXPLORE_ECOSYSTEMS.find((e) => e.id === ecosystemId) || EXPLORE_ECOSYSTEMS[0];

  function selectContribution(entryIdNext: string) {
    const next =
      CONTRIBUTION_ENTRIES.find((c) => c.id === entryIdNext) ||
      CONTRIBUTION_ENTRIES[0];
    setEntryId(next.id);
    setEcosystemId(next.ecosystemId);
    setCategory(next.subCategories[0] || "General");
    if (next.ecosystemId === "EX09") {
      setVisibility("confidential");
      setCommercialModel("License / Co-create");
    } else {
      setVisibility("public");
    }
  }

  function handleAutoFillFromMe() {
    if (identityType === "business" && activeBiz) {
      const bizPortfolio = data.businesses.find(
        (b) => b.id === activeBiz.id
      )?.portfolio;
      const urls = (bizPortfolio || [])
        .map((p) => p.mediaUrl)
        .filter((u): u is string => Boolean(u && u.startsWith("http")));
      const merged = Array.from(new Set([...portfolioLinks, ...urls])).slice(0, 6);
      setPortfolioLinks(merged);

      const bizCreds =
        data.businesses
          .find((b) => b.id === activeBiz.id)
          ?.credentials.map((c) => c.title) || [];
      setCredentials(Array.from(new Set([...credentials, ...bizCreds])));

      if (!summary.trim() && activeBiz.shortDescription) {
        setSummary(activeBiz.shortDescription);
      }
      if (activeBiz.location && !geoTags.includes(activeBiz.location)) {
        setGeoTags((prev) => Array.from(new Set([...prev, activeBiz.location])));
      }
      onToast("Auto-filled from active Business Identity in Me");
    } else {
      const urls = data.personal.portfolio
        .map((p) => p.mediaUrl)
        .filter((u): u is string => Boolean(u && u.startsWith("http")));
      setPortfolioLinks(Array.from(new Set([...portfolioLinks, ...urls])).slice(0, 6));
      const pCreds = data.personal.credentials.map((c) => c.title);
      setCredentials(Array.from(new Set([...credentials, ...pCreds])));
      if (!summary.trim() && data.personal.profile?.bio) {
        setSummary(data.personal.profile.bio);
      }
      if (
        data.personal.profile?.location &&
        !geoTags.includes(data.personal.profile.location)
      ) {
        setGeoTags((prev) =>
          Array.from(new Set([...prev, data.personal.profile!.location]))
        );
      }
      onToast("Auto-filled from your Personal Identity in Me");
    }
  }

  async function handleAskCeraGenerate() {
    if (data.aiProvider === "none") {
      setSummary(
        summary.trim() ||
          `${title.trim() || category} offering delivered across ${
            geoTags.join(", ") || "India"
          } with transparent scope, SLA milestones, and verified asset versions.`
      );
      if (pricingLabel === "On Request") {
        setPricingLabel("Custom Quote / Project Brief");
      }
      onToast("Generated structured template copy (manual fallback)");
      return;
    }

    setAiBusy(true);
    try {
      const res = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "listing_assist",
          ecosystemName: activeEcoMeta.name,
          contributionType: activeEntry.label,
          title: title.trim() || category,
          category,
          serviceArea: geoTags.join(" • ") || "India",
          hint: summary.trim() || teaserSummary.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Could not generate listing copy");
      }
      const r = json.result as {
        summary: string;
        pricingLabel: string;
        commercialModel: string;
        tags: string[];
      };
      if (r.summary) setSummary(r.summary);
      if (r.pricingLabel) setPricingLabel(r.pricingLabel);
      if (r.commercialModel) setCommercialModel(r.commercialModel);
      if (Array.isArray(r.tags) && r.tags.length > 0) {
        setTags(Array.from(new Set([...tags, ...r.tags])).slice(0, 6));
      }
      setAiPolished(true);
      onToast(`Listing polished via Gemini (${json.creditsUsed} credits used)`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "AI assist unavailable");
    } finally {
      setAiBusy(false);
    }
  }

  function buildSpecsPayload(): ExploreListingRecord["specsJson"] {
    return {
      subCategory: category,
      tags,
      portfolioLinks,
      credentials,
      media,
      ...(ecosystemId === "EX09"
        ? {
            teaserSummary: teaserSummary.trim(),
            detailedDescription: detailedDesc.trim(),
            desiredDealModel,
          }
        : {}),
      categoryFields,
    };
  }

  async function saveOrSubmit(submitForReview: boolean) {
    if (!title.trim()) {
      onToast("Please enter a title before saving");
      return;
    }
    setSubmitting(true);
    try {
      const effectiveSummary =
        ecosystemId === "EX09" ? teaserSummary.trim() || detailedDesc.trim() : summary.trim();
      const serviceAreaStr = geoTags.join(" • ") || "India";

      const res = await fetch("/api/v1/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingListing
            ? {
                action: "update_listing",
                id: editingListing.id,
                ecosystemId,
                contributionType: activeEntry.label,
                title: title.trim(),
                category,
                summary: effectiveSummary,
                commercialModel,
                pricingLabel,
                serviceArea: serviceAreaStr,
                availability,
                visibility,
                submitForReview,
                specsJson: buildSpecsPayload(),
              }
            : {
                action: "create_listing_draft",
                ecosystemId,
                contributionType: activeEntry.label,
                identityContextType: identityType,
                identityBusinessId:
                  identityType === "business" ? selectedBizId : null,
                title: title.trim(),
                category,
                summary: effectiveSummary,
                commercialModel,
                pricingLabel,
                serviceArea: serviceAreaStr,
                availability,
                visibility,
                submitForReview,
                specsJson: buildSpecsPayload(),
              }
        ),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "Could not save listing");
      }
      onClearEditing();
      await onSaved();
      onToast(
        submitForReview
          ? "Submitted to My Listings (Phase 1 Under Review)"
          : "Saved draft in My Listings"
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  }

  function handleOpenPreviewModal() {
    const previewRecord = buildDraftRecord({
      id: editingListing?.id,
      identityContextType: identityType,
      identityBusinessId: identityType === "business" ? selectedBizId : null,
      ecosystemId,
      contributionType: activeEntry.label,
      title: title.trim() || `${activeEntry.label} Preview`,
      category,
      summary:
        ecosystemId === "EX09" ? teaserSummary.trim() : summary.trim(),
      commercialModel,
      pricingLabel,
      serviceArea: geoTags.join(" • ") || "India",
      availability,
      visibility,
      status: editingListing?.status || "draft",
      specsJson: buildSpecsPayload(),
    });
    onOpenPreview({
      kind: "listing",
      listing: previewRecord,
      identityName:
        identityType === "business"
          ? activeBiz?.name || "Business Identity"
          : data.personal.profile?.fullName || data.user.name,
      identityVerified:
        identityType === "business"
          ? activeBiz?.verificationStatus === "verified"
          : data.personal.profile?.verificationStatus === "verified",
    });
  }

  // SCREEN 13: Contribute to Explore 9-tile Entry Grid
  if (step === 0) {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Contribute to Explore"
          subtitle="What would you like to contribute?"
        />

        <div className="grid grid-cols-2 gap-2.5">
          {CONTRIBUTION_ENTRIES.map((entry, idx) => {
            const Icon = ECO_ICON_MAP[entry.ecosystemId] || Sparkles;
            const selected = entryId === entry.id;
            const isFullSpan = idx === CONTRIBUTION_ENTRIES.length - 1;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => selectContribution(entry.id)}
                className={`rounded-2xl border p-3.5 text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  isFullSpan ? "col-span-2" : ""
                } ${
                  selected
                    ? "border-[#FF6B00] bg-[#FF6B00]/14 shadow-[0_0_20px_rgba(255,107,0,0.22)]"
                    : "border-[var(--cera-border)] bg-[var(--cera-surface)] hover:border-[#FF6B00]/50"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                      selected
                        ? "bg-[#FF6B00]/20 border-[#FF6B00] text-[var(--cera-orange-text)]"
                        : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-orange-text)]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{entry.label}</p>
                    <p className="text-[10px] text-[var(--cera-text-muted)] truncate">
                      {entry.subtitle}
                    </p>
                  </div>
                </div>
                <span className="text-sm text-[var(--cera-text-muted)] shrink-0">
                  ›
                </span>
              </button>
            );
          })}
        </div>

        <OrangeButton onClick={() => setStep(1)} className="w-full py-2.5">
          Continue →
        </OrangeButton>
      </div>
    );
  }

  // SCREEN 14: Step 1 — Identity & Listing Start
  if (step === 1) {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Identity & Listing"
          subtitle={`Contributing: ${activeEntry.label}`}
          onBack={() => setStep(0)}
        />

        {/* 3-Step Indicator matching Screen 14 */}
        <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
          {[
            { num: 1, label: "Identity & Listing", active: true },
            { num: 2, label: "Details & Content", active: false },
            { num: 3, label: "Review & Publish", active: false },
          ].map((s) => (
            <div key={s.num} className="flex flex-col items-center gap-1">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center font-bold border ${
                  s.active
                    ? "bg-[#FF6B00] border-[#FF8C24] text-white"
                    : "bg-[var(--cera-surface)] border-[var(--cera-border)] text-[var(--cera-text-muted)]"
                }`}
              >
                {s.num}
              </div>
              <span
                className={
                  s.active
                    ? "font-bold text-[var(--cera-text)]"
                    : "text-[var(--cera-text-muted)]"
                }
              >
                {s.label}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-bold">Choose Identity</p>
          <p className="text-[11px] text-[var(--cera-text-muted)]">
            Reuse your verified or active Me identity — no duplicate profiles.
          </p>

          {/* Personal Identity Card */}
          <button
            type="button"
            onClick={() => setIdentityType("personal")}
            className={`w-full rounded-2xl border p-3.5 text-left flex items-center justify-between gap-3 cursor-pointer transition-all ${
              identityType === "personal"
                ? "border-[#FF6B00] bg-[#FF6B00]/12"
                : "border-[var(--cera-border)] bg-[var(--cera-surface)]"
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--cera-nested-bg)] border border-[var(--cera-border)] flex items-center justify-center text-[var(--cera-orange-text)] shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold">
                  Personal Identity ({data.personal.profile?.fullName || data.user.name})
                </p>
                <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                  List as an individual — your talent, services, ideas, or experiences.
                </p>
              </div>
            </div>
            <span
              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                identityType === "personal"
                  ? "border-[#FF6B00]"
                  : "border-[var(--cera-border)]"
              }`}
            >
              {identityType === "personal" && (
                <span className="w-2 h-2 rounded-full bg-[#FF6B00]" />
              )}
            </span>
          </button>

          {/* Business Identity Card */}
          <div
            onClick={() => {
              if (eligibleBusinesses.length > 0) setIdentityType("business");
            }}
            className={`w-full rounded-2xl border p-3.5 text-left space-y-2.5 transition-all ${
              eligibleBusinesses.length > 0 ? "cursor-pointer" : "opacity-75"
            } ${
              identityType === "business"
                ? "border-[#FF6B00] bg-[#FF6B00]/12"
                : "border-[var(--cera-border)] bg-[var(--cera-surface)]"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[var(--cera-nested-bg)] border border-[var(--cera-border)] flex items-center justify-center text-[var(--cera-orange-text)] shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold">Business Identity</p>
                  <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                    List on behalf of an organization — products, solutions, spaces, or services.
                  </p>
                </div>
              </div>
              <span
                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                  identityType === "business"
                    ? "border-[#FF6B00]"
                    : "border-[var(--cera-border)]"
                }`}
              >
                {identityType === "business" && (
                  <span className="w-2 h-2 rounded-full bg-[#FF6B00]" />
                )}
              </span>
            </div>

            {eligibleBusinesses.length > 0 ? (
              <select
                value={selectedBizId || ""}
                onChange={(e) => {
                  setSelectedBizId(e.target.value);
                  setIdentityType("business");
                }}
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              >
                {eligibleBusinesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.industry})
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-[11px] text-[var(--cera-text-subtle)]">
                Create or join a Business in the Me tab with Offer/Admin permissions to list under an organization.
              </p>
            )}
          </div>
        </div>

        {/* Select Ecosystem & Category */}
        <GlowCard className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold">Select Ecosystem & Category</p>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FF6B00]/35 bg-[#FF6B00]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--cera-orange-text)]">
              <CeraSignatureEmblem size={14} />
              <span>Ecosystem</span>
            </div>
          </div>
          <select
            value={ecosystemId}
            onChange={(e) => {
              const found = CONTRIBUTION_ENTRIES.find(
                (c) => c.ecosystemId === e.target.value
              );
              if (found) selectContribution(found.id);
              else setEcosystemId(e.target.value);
            }}
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2.5 text-xs text-[var(--cera-text)] outline-none"
          >
            {EXPLORE_ECOSYSTEMS.map((eco) => (
              <option key={eco.id} value={eco.id}>
                Explore • {eco.name} ({eco.id})
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2.5 text-xs text-[var(--cera-text)] outline-none"
          >
            {activeEntry.subCategories.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </GlowCard>

        <OrangeButton onClick={() => setStep(2)} className="w-full py-2.5">
          Continue →
        </OrangeButton>
      </div>
    );
  }

  // SCREEN 18: Dedicated Submit Idea flow for EX09
  if (ecosystemId === "EX09") {
    const CONFIDENTIALITY_OPTIONS: Array<{
      id: "public" | "teaser" | "confidential" | "private";
      label: string;
      note: string;
      Icon: React.ComponentType<{ className?: string }>;
    }> = [
      {
        id: "public",
        label: "Public",
        note: "Rights-cleared public summary only after Phase 2 activation.",
        Icon: Globe,
      },
      {
        id: "teaser",
        label: "Teaser Only",
        note: "Short summary visible; detailed deck restricted to approved requests.",
        Icon: Eye,
      },
      {
        id: "confidential",
        label: "Confidential",
        note: "Visible to the Ideas & Innovation team and approved reviewers only.",
        Icon: Lock,
      },
      {
        id: "private",
        label: "Private",
        note: "Stored privately in your workspace for development before submission.",
        Icon: EyeOff,
      },
    ];
    const activeConf =
      CONFIDENTIALITY_OPTIONS.find((c) => c.id === visibility) ||
      CONFIDENTIALITY_OPTIONS[2];

    return (
      <div className="space-y-4">
        <SubScreenHeader
          title={editingListing ? "Edit Idea" : "Submit Idea"}
          subtitle="Share a new idea for Ideas & Innovation. Phase 1 supports private registration, disclosure preferences & review."
          onBack={() => {
            if (editingListing) onClearEditing();
            else setStep(1);
          }}
          rightSlot={<StatusBadge label="EX09 • IP" tone="orange" />}
        />

        <GlowCard glow className="p-4 space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-bold">Idea Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="E.g., AI-Powered Event Matchmaking"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-bold">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2.5 text-xs text-[var(--cera-text)] outline-none"
              >
                {IDEA_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">Desired Deal Model</label>
              <select
                value={desiredDealModel}
                onChange={(e) => setDesiredDealModel(e.target.value)}
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2.5 text-xs text-[var(--cera-text)] outline-none"
              >
                {IDEA_DEAL_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold">Teaser Summary *</label>
              <span className="text-[11px] text-[var(--cera-text-muted)] tabular-nums">
                {teaserSummary.length} / 160
              </span>
            </div>
            <textarea
              rows={2}
              maxLength={160}
              value={teaserSummary}
              onChange={(e) => setTeaserSummary(e.target.value)}
              placeholder="A short, one-two line summary of your idea (max 160 characters)."
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold">Detailed Description *</label>
            <textarea
              rows={3}
              value={detailedDesc}
              onChange={(e) => setDetailedDesc(e.target.value)}
              placeholder="Explain problem, solution architecture, target partners, or attach a private pitch PDF/PPT..."
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
            />
            <FileUploadButton
              label="Upload Pitch Deck / Spec (PDF, PPT, DOCX)"
              accept=".pdf,.ppt,.pptx,.doc,.docx,image/*"
              bucketType="private"
              category="explore-ideas"
              contextType={identityType}
              businessId={identityType === "business" ? selectedBizId : null}
              className="w-full"
              onUploaded={async (up) => {
                setMedia((prev) => [
                  ...prev,
                  {
                    id: `med_${Date.now()}`,
                    name: up.fileName,
                    storageKey: up.storageKey,
                    bucketType: "private",
                    publicUrl: up.publicUrl,
                    mimeType: up.mimeType,
                    kind: up.mimeType.startsWith("image/")
                      ? "image"
                      : "document",
                  },
                ]);
                onToast(`Uploaded ${up.fileName} securely to Private R2 Storage`);
              }}
            />
            {media.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {media.map((m) => (
                  <span
                    key={m.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-2.5 py-1 text-[11px]"
                  >
                    <FileText className="w-3 h-3 text-[var(--cera-orange-text)]" />
                    <span className="truncate max-w-[160px]">{m.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setMedia((prev) => prev.filter((x) => x.id !== m.id))
                      }
                      className="text-rose-400 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 4 Confidentiality Cards matching Screen 18 */}
          <div className="rounded-2xl border border-[#FF6B00]/45 bg-[var(--cera-nested-bg)] p-3.5 space-y-2.5">
            <p className="text-xs font-bold flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
              Confidentiality *
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {CONFIDENTIALITY_OPTIONS.map((opt) => {
                const Icon = opt.Icon;
                const active = visibility === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setVisibility(opt.id)}
                    className={`rounded-xl border px-1 py-2 flex flex-col items-center gap-1 text-center cursor-pointer transition-all min-w-0 ${
                      active
                        ? "border-[#FF6B00] bg-[#FF6B00]/18 text-[var(--cera-text)] shadow-[0_0_12px_rgba(255,107,0,0.25)]"
                        : "border-[var(--cera-border)] bg-[var(--cera-surface)] text-[var(--cera-text-muted)]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                    <span className="text-[10px] font-bold leading-tight">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[var(--cera-text-muted)]">
              <strong className="text-[var(--cera-text)]">
                {activeConf.label}:
              </strong>{" "}
              {activeConf.note}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <OutlineButton
              glow
              onClick={handleOpenPreviewModal}
              className="text-xs py-2.5 px-2"
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </OutlineButton>
            <OutlineButton
              glow
              disabled={submitting}
              onClick={() => saveOrSubmit(false)}
              className="text-xs py-2.5 px-2"
            >
              Save Draft
            </OutlineButton>
            <OrangeButton
              loading={submitting}
              onClick={() => saveOrSubmit(true)}
              className="text-xs py-2.5 px-2"
            >
              <Send className="w-3.5 h-3.5" /> Submit Idea
            </OrangeButton>
          </div>
        </GlowCard>
      </div>
    );
  }

  // SCREEN 15: Listing Details (EX01..EX08)
  return (
    <div className="space-y-4">
      <SubScreenHeader
        title={editingListing ? "Edit Listing Details" : "Listing Details"}
        subtitle="Create your listing to get discovered, receive enquiries and grow your business on CERA."
        onBack={() => {
          if (editingListing) onClearEditing();
          else setStep(1);
        }}
        rightSlot={<StatusBadge label={`${ecosystemId} • ${category}`} tone="orange" />}
      />

      {/* 4-Step Indicator matching Screen 15 */}
      <div className="grid grid-cols-4 gap-1.5 text-center text-[10px]">
        {["Details", "Portfolio", "Commercial", "Review"].map((lbl, i) => (
          <div
            key={lbl}
            className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-surface)] py-1.5 px-1 flex items-center justify-center gap-1"
          >
            <span className="w-4 h-4 rounded-full bg-[#FF6B00] text-white font-bold flex items-center justify-center text-[9px]">
              {i + 1}
            </span>
            <span className="font-semibold truncate">{lbl}</span>
          </div>
        ))}
      </div>

      <GlowCard glow className="p-4 space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-bold">
            Offering / Listing Title *
          </label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`e.g. ${
              ecosystemId === "EX03"
                ? "Horizon Convention Hall"
                : ecosystemId === "EX01"
                ? "Keynote Host & Panel Moderator"
                : "Full-Service Production & Design"
            }`}
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <label className="text-xs font-bold">Capabilities & Summary</label>
              {aiPolished && <CeraAiGeneratedBadge label="Drafted by CERA AI • Editable" />}
            </div>
            <button
              type="button"
              disabled={aiBusy}
              onClick={handleAskCeraGenerate}
              className="inline-flex items-center gap-1 rounded-full border border-[#FF6B00]/50 bg-[#FF6B00]/12 px-2.5 py-0.5 text-[10px] font-bold text-[var(--cera-orange-text)] cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3 h-3" />
              {aiBusy ? "Drafting..." : "Ask CERA"}
            </button>
          </div>
          <textarea
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Describe capabilities, scope, deliverables, or key differentiators..."
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
          />
        </div>

        {/* Category-Specific Fields from Explore Master §04 */}
        {activeEntry.categoryFields.length > 0 && (
          <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-2.5">
            <p className="text-[11px] font-bold text-[var(--cera-orange-text)]">
              {activeEntry.label} Specifications
            </p>
            {activeEntry.categoryFields.map((cf) => (
              <div key={cf.key} className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                  {cf.label}
                </label>
                <input
                  value={categoryFields[cf.key] || ""}
                  onChange={(e) =>
                    setCategoryFields((prev) => ({
                      ...prev,
                      [cf.key]: e.target.value,
                    }))
                  }
                  placeholder={cf.placeholder}
                  className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                />
              </div>
            ))}
          </div>
        )}

        {/* Images & Media * (R2 Upload) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold">Images & Media *</label>
            <span className="text-[10px] text-[var(--cera-text-muted)]">
              Stored in Cloudflare R2
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FileUploadButton
              label="Upload Media"
              accept="image/*,video/*"
              bucketType="public"
              category="explore-media"
              contextType={identityType}
              businessId={identityType === "business" ? selectedBizId : null}
              onUploaded={async (up) => {
                setMedia((prev) => [
                  ...prev,
                  {
                    id: `med_${Date.now()}`,
                    name: up.fileName,
                    storageKey: up.storageKey,
                    bucketType: "public",
                    publicUrl: up.publicUrl,
                    mimeType: up.mimeType,
                    kind: up.mimeType.startsWith("video/") ? "video" : "image",
                  },
                ]);
                onToast(`Added ${up.fileName}`);
              }}
            />
            {media.map((m) => (
              <div
                key={m.id}
                className="relative w-16 h-16 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] overflow-hidden flex items-center justify-center group"
              >
                {m.publicUrl && m.mimeType.startsWith("image/") ? (
                  <img
                    src={m.publicUrl}
                    alt={m.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[9px] px-1 text-center truncate">
                    {m.name}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setMedia((prev) => prev.filter((x) => x.id !== m.id))
                  }
                  className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/75 text-rose-400 cursor-pointer"
                  aria-label="Remove media"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Portfolio Links + $0 AutoFill */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold">Portfolio Links</label>
            <button
              type="button"
              onClick={handleAutoFillFromMe}
              className="inline-flex items-center gap-1 rounded-full border border-[#FF6B00]/50 bg-[#FF6B00]/12 px-2.5 py-0.5 text-[10px] font-bold text-[var(--cera-orange-text)] cursor-pointer"
            >
              <Sparkles className="w-3 h-3" /> AutoFill from Me
            </button>
          </div>
          <div className="flex gap-2">
            <input
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              placeholder="Paste portfolio link (https://...)"
              className="flex-1 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <OutlineButton
              onClick={() => {
                if (!linkInput.trim()) return;
                setPortfolioLinks((prev) => [...prev, linkInput.trim()]);
                setLinkInput("");
              }}
              className="px-3 py-1.5 text-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </OutlineButton>
          </div>
          {portfolioLinks.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {portfolioLinks.map((u) => (
                <span
                  key={u}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-2.5 py-0.5 text-[11px]"
                >
                  <span className="truncate max-w-[180px]">{u}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPortfolioLinks((prev) => prev.filter((x) => x !== u))
                    }
                    className="text-rose-400 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Pricing / Commercial Model * + Generate */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <label className="text-xs font-bold">
                Pricing / Commercial Model *
              </label>
              {aiPolished && <CeraAiGeneratedBadge label="Suggested by CERA AI" />}
            </div>
            <button
              type="button"
              disabled={aiBusy}
              onClick={handleAskCeraGenerate}
              className="inline-flex items-center gap-1 rounded-full border border-[#FF6B00]/50 bg-[#FF6B00]/12 px-2.5 py-0.5 text-[10px] font-bold text-[var(--cera-orange-text)] cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3 h-3" /> Generate
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={commercialModel}
              onChange={(e) => setCommercialModel(e.target.value)}
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            >
              {COMMERCIAL_MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <input
              value={pricingLabel}
              onChange={(e) => setPricingLabel(e.target.value)}
              placeholder="e.g. From ₹5 Lakhs onwards"
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
          </div>
        </div>

        {/* Geography / Service Area * */}
        <div className="space-y-2">
          <label className="text-xs font-bold">Geography / Service Area *</label>
          <div className="flex flex-wrap gap-1.5">
            {GEO_PRESETS.map((city) => {
              const active = geoTags.includes(city);
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() =>
                    setGeoTags((prev) =>
                      prev.includes(city)
                        ? prev.filter((x) => x !== city)
                        : [...prev, city]
                    )
                  }
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    active
                      ? "bg-[#FF6B00] border-[#FF8C24] text-white"
                      : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-text-muted)]"
                  }`}
                >
                  {city} {active ? "×" : "+"}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2">
            <input
              value={geoInput}
              onChange={(e) => setGeoInput(e.target.value)}
              placeholder="Add custom city or country..."
              className="flex-1 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-1.5 text-xs text-[var(--cera-text)] outline-none"
            />
            <OutlineButton
              onClick={() => {
                if (!geoInput.trim()) return;
                setGeoTags((prev) =>
                  Array.from(new Set([...prev, geoInput.trim()]))
                );
                setGeoInput("");
              }}
              className="px-3 py-1 text-xs"
            >
              + Add
            </OutlineButton>
          </div>
        </div>

        {/* Availability & Credentials */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold">Availability *</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            >
              {AVAILABILITY_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
              Credentials / Affiliations
            </label>
            <div className="flex gap-1.5">
              <input
                value={credInput}
                onChange={(e) => setCredInput(e.target.value)}
                placeholder="e.g. ISO 9001:2015"
                className="flex-1 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
              <OutlineButton
                onClick={() => {
                  if (!credInput.trim()) return;
                  setCredentials((prev) =>
                    Array.from(new Set([...prev, credInput.trim()]))
                  );
                  setCredInput("");
                }}
                className="px-2.5 py-1.5 text-xs"
              >
                + Add
              </OutlineButton>
            </div>
          </div>
        </div>

        {credentials.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {credentials.map((c) => (
              <span
                key={c}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-2.5 py-0.5 text-[11px]"
              >
                {c}
                <button
                  type="button"
                  onClick={() =>
                    setCredentials((prev) => prev.filter((x) => x !== c))
                  }
                  className="text-rose-400 cursor-pointer"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Bottom Actions matching Screen 15 */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--cera-border)]">
          <OutlineButton
            glow
            onClick={handleOpenPreviewModal}
            className="text-xs py-2.5 px-2"
          >
            <Eye className="w-3.5 h-3.5" /> Preview
          </OutlineButton>
          <OutlineButton
            glow
            disabled={submitting}
            onClick={() => saveOrSubmit(false)}
            className="text-xs py-2.5 px-2"
          >
            Save Draft
          </OutlineButton>
          <OrangeButton
            loading={submitting}
            onClick={() => saveOrSubmit(true)}
            className="text-xs py-2.5 px-2"
          >
            Submit →
          </OrangeButton>
        </div>
      </GlowCard>
    </div>
  );
}
