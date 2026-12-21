"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  GlowCard,
  OrangeButton,
  OutlineButton,
  ProgressBar,
  StatusBadge,
  SubScreenHeader,
} from "@/components/ui/Primitives";
import { ListingArtThumb } from "./ExploreArtwork";
import type { PreviewTarget } from "./ListingPreviewModal";
import type { ExploreListingRecord, MePayload } from "@/types/cera";
import { formatShortDate } from "@/lib/utils";

export function ExploreListingsSection({
  data,
  onAddListing,
  onEditListing,
  onOpenPreview,
  onRefresh,
  onToast,
}: {
  data: MePayload;
  onAddListing: () => void;
  onEditListing: (listing: ExploreListingRecord) => void;
  onOpenPreview: (target: PreviewTarget) => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const listings = data.workspace.listings;
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [scopeFilter, setScopeFilter] = useState<
    "all" | "submitted" | "drafts"
  >("all");
  const [selectedListingId, setSelectedListingId] = useState<string | null>(
    null
  );
  const [busy, setBusy] = useState(false);

  const selectedListing =
    listings.find((l) => l.id === selectedListingId) || null;

  const draftsCount = listings.filter((l) => l.status === "draft").length;
  const reviewCount = listings.filter(
    (l) => l.status === "submitted" || l.status === "under_review"
  ).length;
  const changesCount = listings.filter(
    (l) => l.status === "changes_required"
  ).length;
  const readyCount = listings.filter(
    (l) => l.status === "ready_for_activation"
  ).length;

  const filtered = listings.filter((l) => {
    if (statusFilter !== "all") {
      if (statusFilter === "under_review") {
        if (l.status !== "under_review" && l.status !== "submitted") return false;
      } else if (l.status !== statusFilter) {
        return false;
      }
    }
    if (scopeFilter === "drafts" && l.status !== "draft") return false;
    if (scopeFilter === "submitted" && l.status === "draft") return false;
    return true;
  });

  async function handleSubmitForReview(listing: ExploreListingRecord) {
    setBusy(true);
    try {
      const res = await fetch("/api/v1/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_listing",
          id: listing.id,
          submitForReview: true,
        }),
      });
      if (res.ok) {
        await onRefresh();
        onToast("Listing submitted for Phase 1 review");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteListing(listing: ExploreListingRecord) {
    setBusy(true);
    try {
      const res = await fetch("/api/v1/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_listing", id: listing.id }),
      });
      if (res.ok) {
        setSelectedListingId(null);
        await onRefresh();
        onToast("Listing removed");
      }
    } finally {
      setBusy(false);
    }
  }

  function identityLabelFor(lst: ExploreListingRecord) {
    if (lst.contextType === "business") {
      return (
        data.businesses.find((b) => b.id === lst.businessId)?.name ||
        "Business Identity"
      );
    }
    return data.personal.profile?.fullName || data.user.name;
  }

  // SCREEN 20: Review & Activation Status
  if (selectedListing) {
    const isDraft = selectedListing.status === "draft";
    const isSubmitted = Boolean(selectedListing.submittedAt) || !isDraft;
    const isUnderReview =
      selectedListing.status === "under_review" ||
      selectedListing.status === "changes_required" ||
      selectedListing.status === "ready_for_activation";
    const isReady = selectedListing.status === "ready_for_activation";
    const isChanges = selectedListing.status === "changes_required";

    const stages = [
      {
        label: "Draft",
        done: true,
        active: isDraft,
        date: formatShortDate(selectedListing.createdAt),
      },
      {
        label: "Submitted",
        done: isSubmitted,
        active: selectedListing.status === "submitted",
        date: selectedListing.submittedAt
          ? formatShortDate(selectedListing.submittedAt)
          : "Pending",
      },
      {
        label: isChanges ? "Changes" : "Under Review",
        done: isUnderReview,
        active:
          selectedListing.status === "under_review" || isChanges,
        date: selectedListing.reviewedAt
          ? formatShortDate(selectedListing.reviewedAt)
          : isUnderReview
          ? "In Queue"
          : "—",
      },
      {
        label: "Ready for Activation",
        done: isReady,
        active: isReady,
        date: isReady ? "Ready (Phase 2)" : "Phase 2",
      },
    ];

    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Listing Status"
          subtitle="Track your submission, review progress and activation status in real time."
          onBack={() => setSelectedListingId(null)}
        />

        {/* Top Summary Card */}
        <GlowCard
          onClick={() =>
            onOpenPreview({
              kind: "listing",
              listing: selectedListing,
              identityName: identityLabelFor(selectedListing),
            })
          }
          className="p-3.5 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <ListingArtThumb
              ecosystemId={selectedListing.ecosystemId}
              title={selectedListing.title}
              size="sm"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">
                {selectedListing.title}
              </p>
              <p className="text-xs text-[var(--cera-text-muted)] truncate">
                {selectedListing.ecosystemId} • {selectedListing.category} •{" "}
                {selectedListing.pricingLabel}
              </p>
            </div>
          </div>
          <span className="text-sm text-[var(--cera-text-muted)]">›</span>
        </GlowCard>

        {/* Activation Progress 4-Stage Timeline */}
        <GlowCard glow className="p-4 space-y-4">
          <p className="text-xs font-bold">Activation Progress</p>
          <div className="grid grid-cols-4 gap-1 text-center">
            {stages.map((st) => (
              <div key={st.label} className="flex flex-col items-center gap-1">
                <div
                  className={`w-7 h-7 rounded-full border flex items-center justify-center ${
                    st.active
                      ? "bg-[#FF6B00] border-[#FF8C24] text-white shadow-[0_0_12px_rgba(255,107,0,0.6)]"
                      : st.done
                      ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                      : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-text-muted)]"
                  }`}
                >
                  {st.done && !st.active ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-current" />
                  )}
                </div>
                <p className="text-[10px] font-bold leading-tight">
                  {st.label}
                </p>
                <p className="text-[9px] text-[var(--cera-text-muted)]">
                  {st.date}
                </p>
              </div>
            ))}
          </div>

          {/* Highlighted Status Card matching Screen 20 */}
          <div
            className={`rounded-xl border p-3.5 flex items-start gap-2.5 ${
              isReady
                ? "border-emerald-500/45 bg-emerald-500/12"
                : isChanges
                ? "border-rose-500/45 bg-rose-500/12"
                : "border-[#FF6B00]/45 bg-[#FF6B00]/12"
            }`}
          >
            {isReady ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : isChanges ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <Clock className="w-4 h-4 text-[var(--cera-orange-text)] shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <p className="text-xs font-bold capitalize">
                {selectedListing.status.replace(/_/g, " ")}
              </p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                {isReady
                  ? "Quality, compliance, and marketplace fit checked. Ready for Phase 2 public activation (Live mode opens in Phase 2)."
                  : isChanges
                  ? "Moderation feedback requested updates before activation."
                  : isDraft
                  ? "Saved privately as a draft. Complete details and submit for review when ready."
                  : "Our team is reviewing your listing for quality, compliance and marketplace fit."}
              </p>
            </div>
          </div>

          {/* Review Note Card */}
          <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                Review Note
              </span>
              <span className="text-[10px] text-[var(--cera-text-muted)]">
                {formatShortDate(selectedListing.updatedAt)}
              </span>
            </div>
            <p className="text-[11px] text-[var(--cera-text-muted)] leading-relaxed">
              {selectedListing.reviewNote ||
                "No reviewer comments yet. Edit or submit your listing to update completeness."}
            </p>
          </div>

          <ProgressBar
            value={selectedListing.completenessPercent}
            label="Completeness"
          />

          <div className="grid grid-cols-2 gap-2 pt-1">
            <OrangeButton
              onClick={() =>
                onOpenPreview({
                  kind: "listing",
                  listing: selectedListing,
                  identityName: identityLabelFor(selectedListing),
                })
              }
              className="text-xs py-2.5"
            >
              <Eye className="w-3.5 h-3.5" /> Preview Listing →
            </OrangeButton>
            <OutlineButton
              onClick={() => onEditListing(selectedListing)}
              className="text-xs py-2.5"
            >
              <Pencil className="w-3.5 h-3.5" /> Edit Listing
            </OutlineButton>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {(isDraft || isChanges) && (
              <OrangeButton
                loading={busy}
                onClick={() => handleSubmitForReview(selectedListing)}
                className="flex-1 text-xs py-2"
              >
                {isChanges ? "Resubmit for Review" : "Submit for Review"}
              </OrangeButton>
            )}
            <OutlineButton
              disabled={busy}
              onClick={() => handleDeleteListing(selectedListing)}
              className="text-xs py-2 text-rose-400"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </OutlineButton>
          </div>
        </GlowCard>
      </div>
    );
  }

  // SCREEN 17: My Listings Provider Dashboard
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold">My Listings</h2>
        <p className="text-xs text-[var(--cera-text-muted)]">
          Manage your contributed offerings in{" "}
          <strong>
            {data.activeContext.type === "business"
              ? "Active Business Workspace"
              : "Personal Workspace"}
          </strong>
          , track progress, and prepare for activation.
        </p>
      </div>

      <OrangeButton onClick={onAddListing} className="w-full py-2.5 text-xs">
        <Plus className="w-4 h-4" /> Add Listing
      </OrangeButton>

      {/* 4 Status Counter Tiles matching Screen 17 */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { id: "draft", label: "Drafts", count: draftsCount, tone: "text-[var(--cera-text)]" },
          { id: "under_review", label: "Under Review", count: reviewCount, tone: "text-amber-400" },
          { id: "changes_required", label: "Changes Required", count: changesCount, tone: "text-rose-400" },
          { id: "ready_for_activation", label: "Ready", count: readyCount, tone: "text-emerald-400" },
        ].map((st) => {
          const active = statusFilter === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() =>
                setStatusFilter(active ? "all" : st.id)
              }
              className={`rounded-2xl border px-1.5 py-2.5 text-center transition-all cursor-pointer min-w-0 ${
                active
                  ? "border-[#FF6B00] bg-[#FF6B00]/14"
                  : "border-[var(--cera-border)] bg-[var(--cera-surface)]"
              }`}
            >
              <p className={`text-lg font-extrabold tabular-nums ${st.tone}`}>
                {st.count}
              </p>
              <p className="text-[10px] text-[var(--cera-text-muted)] leading-tight mt-0.5">
                {st.label}
              </p>
            </button>
          );
        })}
      </div>

      {/* Filter Pills */}
      <div className="flex gap-1.5 flex-wrap">
        {[
          { id: "all", label: `All Listings (${listings.length})` },
          { id: "submitted", label: `Submitted (${listings.length - draftsCount})` },
          { id: "drafts", label: `Drafts (${draftsCount})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() =>
              setScopeFilter(tab.id as "all" | "submitted" | "drafts")
            }
            className={`rounded-full px-3 py-1 text-[11px] font-semibold border cursor-pointer ${
              scopeFilter === tab.id
                ? "bg-[var(--cera-surface-elevated)] border-[#FF6B00] text-[var(--cera-text)]"
                : "bg-[var(--cera-surface)] border-[var(--cera-border)] text-[var(--cera-text-muted)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <GlowCard className="p-6 text-center space-y-2.5">
          <p className="text-sm font-bold">
            {listings.length === 0
              ? "No listings in this workspace yet"
              : "No listings match the selected status filter"}
          </p>
          <p className="text-xs text-[var(--cera-text-muted)]">
            Contribute an offering or idea to track completeness, private previews and Phase 1 review progress.
          </p>
          {listings.length === 0 ? (
            <OrangeButton onClick={onAddListing} className="text-xs">
              + Add Your First Listing
            </OrangeButton>
          ) : (
            <OutlineButton
              onClick={() => {
                setStatusFilter("all");
                setScopeFilter("all");
              }}
              className="text-xs"
            >
              Show All Listings
            </OutlineButton>
          )}
        </GlowCard>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((l) => (
            <GlowCard
              key={l.id}
              onClick={() => setSelectedListingId(l.id)}
              className="p-3.5 space-y-2.5 hover:border-[#FF6B00]/60"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <ListingArtThumb
                    ecosystemId={l.ecosystemId}
                    title={l.title}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{l.title}</p>
                    <p className="text-[11px] text-[var(--cera-text-muted)] truncate">
                      {l.ecosystemId} • {l.category} • {l.serviceArea}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <StatusBadge
                    label={l.status.replace(/_/g, " ")}
                    tone={
                      l.status === "ready_for_activation"
                        ? "green"
                        : l.status === "changes_required"
                        ? "red"
                        : l.status === "draft"
                        ? "neutral"
                        : "amber"
                    }
                  />
                  <span className="text-sm text-[var(--cera-text-muted)]">
                    ›
                  </span>
                </div>
              </div>
              <ProgressBar value={l.completenessPercent} label="Completeness" />
            </GlowCard>
          ))}
        </div>
      )}
    </div>
  );
}
