"use client";

import React, { useState } from "react";
import {
  Bookmark,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Layers,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import {
  ModalSheet,
  OrangeButton,
  OutlineButton,
  ShareChannelBar,
  StatusBadge,
} from "@/components/ui/Primitives";
import { ListingArtThumb } from "./ExploreArtwork";
import type { ExploreDemoItem } from "@/lib/explore-catalog";
import type { ExploreListingRecord } from "@/types/cera";

export interface PreviewTarget {
  kind: "demo" | "listing";
  demoItem?: ExploreDemoItem;
  listing?: ExploreListingRecord;
  identityName?: string;
  identityVerified?: boolean;
}

export function ListingPreviewModal({
  target,
  onClose,
  isSaved = false,
  onToggleSaveDemo,
  onDemoAction,
  onEditListing,
  onSubmitDraft,
}: {
  target: PreviewTarget | null;
  onClose: () => void;
  isSaved?: boolean;
  onToggleSaveDemo?: (item: ExploreDemoItem) => void;
  onDemoAction?: (item: ExploreDemoItem, actionLabel: string) => void;
  onEditListing?: (listing: ExploreListingRecord) => void;
  onSubmitDraft?: (listing: ExploreListingRecord) => void;
}) {
  const [slideIdx, setSlideIdx] = useState(0);

  if (!target) return null;

  if (target.kind === "demo" && target.demoItem) {
    const item = target.demoItem;
    const shareUrl =
      typeof window !== "undefined" ? `${window.location.origin}/explore` : "https://cera-circle.vercel.app/explore";

    return (
      <ModalSheet
        open
        onClose={onClose}
        title="Listing Preview"
        subtitle="Demo Mode — Sample Data Only (no live enquiries or bookings)"
      >
        <div className="space-y-4">
          {/* Hero visual banner (Screen 16 aesthetic) */}
          <div className="relative overflow-hidden rounded-2xl border border-[var(--cera-border)] bg-gradient-to-br from-[#231523] via-[#131722] to-[#0B0C10] p-4 flex items-center justify-between gap-3">
            <ListingArtThumb
              ecosystemId={item.ecosystemId}
              itemId={item.id}
              title={item.title}
              artTone={item.artTone}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                {item.verifiedSample && (
                  <StatusBadge label="Sample Verified" tone="amber" />
                )}
                {item.badge && <StatusBadge label={item.badge} tone="orange" />}
              </div>
              <h4 className="text-base font-extrabold text-white mt-1 truncate">
                {item.title}
              </h4>
              <p className="text-xs text-zinc-300">{item.subtitle}</p>
              <div className="flex items-center gap-3 mt-1.5 text-[11px] text-zinc-400 flex-wrap">
                <span>{item.provider}</span>
                {item.rating && (
                  <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                    <Star className="w-3 h-3 fill-current" /> {item.rating}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {item.location}
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-[var(--cera-text-muted)] leading-relaxed">
            {item.previewSummary || item.subtitle}
          </p>

          {item.previewBullets && item.previewBullets.length > 0 && (
            <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-1.5">
              <p className="text-[11px] font-bold text-[var(--cera-text)]">
                Highlights & Sample Preview
              </p>
              {item.previewBullets.map((b) => (
                <p
                  key={b}
                  className="text-[11px] text-[var(--cera-text-muted)] flex items-start gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--cera-orange-text)] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </p>
              ))}
            </div>
          )}

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5">
            {item.tags.map((t) => (
              <span
                key={t}
                className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-2.5 py-0.5 text-[11px]"
              >
                {t}
              </span>
            ))}
          </div>

          {/* 4-cell Specs Grid matching Screen 16 */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5">
              <p className="text-[10px] text-[var(--cera-text-muted)] flex items-center gap-1">
                <Layers className="w-3 h-3 text-[var(--cera-orange-text)]" />
                Commercial Model
              </p>
              <p className="font-semibold mt-0.5">
                {item.commercialModel || "Standard Terms"}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5">
              <p className="text-[10px] text-[var(--cera-text-muted)]">Pricing</p>
              <p className="font-semibold mt-0.5 text-[var(--cera-orange-text)]">
                {item.priceLabel}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5">
              <p className="text-[10px] text-[var(--cera-text-muted)] flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[var(--cera-orange-text)]" />
                Service Area
              </p>
              <p className="font-semibold mt-0.5">
                {item.serviceArea || item.location}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5">
              <p className="text-[10px] text-[var(--cera-text-muted)] flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[var(--cera-orange-text)]" />
                Availability
              </p>
              <p className="font-semibold mt-0.5 text-emerald-400">
                {item.availabilityLabel || "Sample Available"}
              </p>
            </div>
            {item.dimensions && (
              <div className="col-span-2 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5">
                <p className="text-[10px] text-[var(--cera-text-muted)]">
                  Dimensions / Specs
                </p>
                <p className="font-semibold mt-0.5">{item.dimensions}</p>
              </div>
            )}
          </div>

          {/* Action Buttons matching Screen 16: Save | Secondary | Primary */}
          <div className="flex items-center gap-2 pt-1">
            {onToggleSaveDemo && (
              <OutlineButton
                glow
                onClick={() => onToggleSaveDemo(item)}
                className="px-3.5 py-2 text-xs"
              >
                <Bookmark
                  className={`w-3.5 h-3.5 ${
                    isSaved ? "fill-[#FF6B00] text-[#FF6B00]" : ""
                  }`}
                />
                {isSaved ? "Saved" : "Save"}
              </OutlineButton>
            )}
            <OrangeButton
              onClick={() => {
                onClose();
                onDemoAction?.(item, item.ctaLabel);
              }}
              className="flex-1 py-2 text-xs"
            >
              {item.ctaLabel} →
            </OrangeButton>
          </div>

          <div className="pt-2 border-t border-[var(--cera-border)]">
            <p className="text-[10px] text-[var(--cera-text-muted)] mb-1.5 font-semibold">
              Share sample preview
            </p>
            <ShareChannelBar
              title={`${item.title} on CERA Circle Explore`}
              message={`Check out ${item.title} (${item.subtitle}) on CERA Circle Explore:`}
              url={shareUrl}
            />
          </div>
        </div>
      </ModalSheet>
    );
  }

  // Contributor Private Listing Preview (Screen 16 for real DB listings!)
  const lst = target.listing!;
  const specs = lst.specsJson || {};
  const media = Array.isArray(specs.media) ? specs.media : [];
  const portfolioLinks = Array.isArray(specs.portfolioLinks)
    ? specs.portfolioLinks
    : [];
  const credentials = Array.isArray(specs.credentials) ? specs.credentials : [];
  const tags = Array.isArray(specs.tags) ? specs.tags : [];
  const customEntries = Object.entries(specs.categoryFields || {}).filter(
    ([, val]) => Boolean(String(val || "").trim())
  );

  const safeSlide =
    media.length > 0 ? Math.min(slideIdx, media.length - 1) : 0;
  const activeMedia = media[safeSlide];

  return (
    <ModalSheet
      open
      onClose={onClose}
      title="Listing Preview"
      subtitle="Private Customer-Facing Preview — Phase 1 Prepare (Not Live Publicly)"
    >
      <div className="space-y-4">
        {/* Media Carousel / Placeholder */}
        <div className="relative overflow-hidden rounded-2xl border border-[var(--cera-border)] bg-gradient-to-br from-[#231523] via-[#111520] to-[#08090C]">
          {activeMedia?.publicUrl &&
          activeMedia.mimeType.startsWith("image/") ? (
            <div className="relative h-44 w-full">
              <img
                src={activeMedia.publicUrl}
                alt={activeMedia.name}
                className="h-full w-full object-cover"
              />
              {media.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSlideIdx((p) => (p - 1 + media.length) % media.length)
                    }
                    className="absolute left-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-black/70 text-white cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((p) => (p + 1) % media.length)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-black/70 text-white cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="relative h-36 overflow-hidden flex flex-col items-center justify-center gap-1.5 text-center px-4">
              <img
                src={
                  lst.visibility === "confidential" ||
                  lst.visibility === "private"
                    ? "/images/cera/portfolio-wave.jpg"
                    : "/images/cera/hero-skyline.jpg"
                }
                alt={lst.title}
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090B11] via-[#090B11]/65 to-transparent" />
              <div className="relative z-10 flex flex-col items-center gap-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FF6B00]/55 bg-black/60 backdrop-blur px-2.5 py-1 text-[10px] font-bold text-[#FF8C24]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Private Phase 1 Showcase</span>
                </div>
                <p className="text-xs font-bold text-white drop-shadow">
                  {activeMedia
                    ? activeMedia.name
                    : `${lst.ecosystemId} • ${lst.category}`}
                </p>
                <p className="text-[10px] text-zinc-200 max-w-xs drop-shadow">
                  {lst.visibility === "confidential"
                    ? "Confidential IP — Detailed files gated behind reviewer approval"
                    : "Upload showcase photos/reels in Listing Details"}
                </p>
              </div>
            </div>
          )}
          <span className="absolute top-2.5 right-2.5 rounded-full bg-black/75 border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white">
            {media.length > 0 ? `${safeSlide + 1} / ${media.length}` : "Preview"}
          </span>
        </div>

        {/* Identity Block */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-base font-extrabold">{lst.title}</h4>
              {target.identityVerified && (
                <StatusBadge label="Verified Identity" tone="green" />
              )}
            </div>
            <p className="text-xs text-[var(--cera-text-muted)] mt-0.5">
              {target.identityName ||
                (lst.contextType === "business"
                  ? "Business Identity"
                  : "Personal Identity")}{" "}
              • {lst.category}
            </p>
          </div>
          <StatusBadge
            label={lst.status.replace(/_/g, " ")}
            tone={
              lst.status === "ready_for_activation"
                ? "green"
                : lst.status === "changes_required"
                ? "red"
                : "amber"
            }
          />
        </div>

        {lst.ecosystemId === "EX09" && (
          <div className="rounded-xl border border-[#FF6B00]/40 bg-[#FF6B00]/10 p-2.5 flex items-center gap-2 text-xs">
            <Lock className="w-4 h-4 text-[var(--cera-orange-text)] shrink-0" />
            <span>
              Disclosure Preference:{" "}
              <strong className="capitalize">{lst.visibility}</strong>
              {specs.desiredDealModel ? ` • ${specs.desiredDealModel}` : ""}
            </span>
          </div>
        )}

        <p className="text-xs text-[var(--cera-text-muted)] leading-relaxed whitespace-pre-wrap">
          {specs.teaserSummary || lst.summary || "No summary added yet."}
        </p>

        {lst.visibility === "confidential" || lst.visibility === "private" ? (
          <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
            Detailed concept description & attached files remain restricted under{" "}
            <strong className="capitalize">{lst.visibility}</strong> protection.
          </p>
        ) : (
          specs.detailedDescription && (
            <p className="text-xs text-[var(--cera-text)] bg-[var(--cera-nested-bg)] border border-[var(--cera-border)] rounded-xl p-3 whitespace-pre-wrap">
              {specs.detailedDescription}
            </p>
          )
        )}

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <span
                key={t}
                className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-2.5 py-0.5 text-[11px]"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        {/* Commercial & Geography Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5">
            <p className="text-[10px] text-[var(--cera-text-muted)]">
              Commercial Model
            </p>
            <p className="font-semibold mt-0.5">{lst.commercialModel}</p>
          </div>
          <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5">
            <p className="text-[10px] text-[var(--cera-text-muted)]">Pricing</p>
            <p className="font-semibold mt-0.5 text-[var(--cera-orange-text)]">
              {lst.pricingLabel}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5">
            <p className="text-[10px] text-[var(--cera-text-muted)]">
              Service Area
            </p>
            <p className="font-semibold mt-0.5">{lst.serviceArea}</p>
          </div>
          <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5">
            <p className="text-[10px] text-[var(--cera-text-muted)]">
              Availability
            </p>
            <p className="font-semibold mt-0.5">{lst.availability}</p>
          </div>
        </div>

        {customEntries.length > 0 && (
          <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--cera-text-muted)]">
              Category Specifications
            </p>
            {customEntries.map(([k, val]) => (
              <p key={k} className="text-xs">
                <span className="capitalize text-[var(--cera-text-muted)]">
                  {k}:{" "}
                </span>
                <span className="font-medium">{String(val)}</span>
              </p>
            ))}
          </div>
        )}

        {credentials.length > 0 && (
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--cera-text-muted)] flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
              Credentials & Affiliations
            </p>
            <div className="flex flex-wrap gap-1.5">
              {credentials.map((c) => (
                <StatusBadge key={c} label={c} tone="neutral" />
              ))}
            </div>
          </div>
        )}

        {portfolioLinks.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--cera-text-muted)]">
              Portfolio Links ({portfolioLinks.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {portfolioLinks.map((url) => (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-1 text-[11px] text-[var(--cera-orange-text)] hover:underline"
                >
                  <ExternalLink className="w-3 h-3" /> {url}
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 pt-2 border-t border-[var(--cera-border)]">
          {onEditListing && (
            <OutlineButton
              glow
              onClick={() => {
                onClose();
                onEditListing(lst);
              }}
              className="flex-1 text-xs py-2"
            >
              Edit Listing
            </OutlineButton>
          )}
          {lst.status === "draft" && onSubmitDraft ? (
            <OrangeButton
              onClick={() => {
                onClose();
                onSubmitDraft(lst);
              }}
              className="flex-1 text-xs py-2"
            >
              Submit for Review →
            </OrangeButton>
          ) : (
            <OrangeButton onClick={onClose} className="flex-1 text-xs py-2">
              Close Preview
            </OrangeButton>
          )}
        </div>
      </div>
    </ModalSheet>
  );
}
