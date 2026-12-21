"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { StatusBadge, ToastBanner } from "@/components/ui/Primitives";
import { ExploreDiscoverSection } from "@/components/explore/ExploreDiscoverSection";
import { ExploreContributeSection } from "@/components/explore/ExploreContributeSection";
import { ExploreListingsSection } from "@/components/explore/ExploreListingsSection";
import { ExploreInterestsSection } from "@/components/explore/ExploreInterestsSection";
import {
  ListingPreviewModal,
  type PreviewTarget,
} from "@/components/explore/ListingPreviewModal";
import type { ExploreDemoItem } from "@/lib/explore-catalog";
import type { ExploreListingRecord, MePayload } from "@/types/cera";

export function ExploreTab({
  data,
  onRefresh,
}: {
  data: MePayload;
  onRefresh: () => Promise<void>;
}) {
  const [subTab, setSubTab] = useState<
    "discover" | "contribute" | "listings" | "interests"
  >("discover");
  const [selectedEcoId, setSelectedEcoId] = useState<string | null>(null);
  const [demoHubOpen, setDemoHubOpen] = useState(false);
  const [marketingSpacesMode, setMarketingSpacesMode] = useState(false);
  const [search, setSearch] = useState("");
  const [presetContributeEco, setPresetContributeEco] = useState<string | null>(
    null
  );
  const [editingListing, setEditingListing] =
    useState<ExploreListingRecord | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(
    null
  );
  const [interestPrefill, setInterestPrefill] = useState<{
    category: string;
    location: string;
    summary: string;
    ecosystemId: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const savedItemRefs = useMemo(() => {
    const refs = new Set<string>();
    for (const item of data.workspace.interests) {
      if (item.itemType === "saved" && item.itemRefId) {
        refs.add(item.itemRefId);
      }
    }
    return refs;
  }, [data.workspace.interests]);

  async function handleToggleSaveDemo(item: ExploreDemoItem) {
    const res = await fetch("/api/v1/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_saved_interest",
        itemRefId: item.id,
        ecosystemId: item.ecosystemId,
        category: item.subCategory || item.ecosystemId,
        location: item.location,
        summary: item.title,
        metadataJson: {
          subtitle: item.subtitle,
          provider: item.provider,
          priceLabel: item.priceLabel,
        },
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as { saved?: boolean };
      await onRefresh();
      setToast(
        json.saved
          ? `Saved "${item.title}" to Interests`
          : `Removed "${item.title}" from Saved Items`
      );
    }
  }

  async function handleCreateWorkTaskFromDemo(item: ExploreDemoItem) {
    const res = await fetch("/api/v1/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_task",
        title: `Source: ${item.title}`,
        expectedResult: `Shortlist ${item.title} (${item.subtitle}) • ${item.priceLabel}`,
        deadline: "Upcoming",
        executionMethod: "source_externally",
        projectName: "Explore Sourcing",
      }),
    });
    if (res.ok) {
      await onRefresh();
      setToast("Created sourcing task inside Work tab");
    }
  }

  async function handleSubmitDraftFromPreview(lst: ExploreListingRecord) {
    const res = await fetch("/api/v1/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_listing",
        id: lst.id,
        submitForReview: true,
      }),
    });
    if (res.ok) {
      await onRefresh();
      setSubTab("listings");
      setToast("Submitted listing for Phase 1 review");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">Explore</h1>
          <p className="text-xs text-[var(--cera-text-muted)]">
            Discover, connect and create value across the CERA ecosystem.
          </p>
        </div>
        <StatusBadge
          label={
            subTab === "discover"
              ? "Demo Mode • Sample Data"
              : "Phase 1 • Prepare"
          }
          tone={subTab === "discover" ? "amber" : "orange"}
        />
      </div>

      {/* Contextual Search (Screens 01, 03-12) */}
      <div className="flex items-center gap-2 rounded-full border border-[var(--cera-border)] bg-[var(--cera-surface)] px-4 py-2 focus-within:border-[#FF6B00]/60">
        <Search className="w-4 h-4 text-[var(--cera-text-muted)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search people, services, products, ideas and more..."
          className="w-full bg-transparent text-xs sm:text-sm text-[var(--cera-text)] outline-none"
        />
      </div>

      {/* 4 Internal Sections: Discover | Contribute | My Listings | Interests */}
      <div className="grid grid-cols-4 rounded-full bg-[var(--cera-surface)] p-1 border border-[var(--cera-border)]">
        {(
          [
            { id: "discover", label: "Discover" },
            { id: "contribute", label: "Contribute" },
            { id: "listings", label: "My Listings" },
            { id: "interests", label: "Interests" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setSubTab(tab.id);
              if (tab.id !== "contribute") {
                setEditingListing(null);
                setPresetContributeEco(null);
              }
              if (tab.id !== "discover") {
                setSelectedEcoId(null);
                setDemoHubOpen(false);
              }
            }}
            className={`rounded-full py-1.5 text-[11px] font-semibold cursor-pointer transition-all ${
              subTab === tab.id
                ? "bg-[#FF6B00] text-white shadow-[0_0_12px_rgba(255,107,0,0.45)]"
                : "text-[var(--cera-text-muted)] hover:text-[var(--cera-text)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === "discover" && (
        <ExploreDiscoverSection
          data={data}
          search={search}
          selectedEcoId={selectedEcoId}
          demoHubOpen={demoHubOpen}
          marketingSpacesMode={marketingSpacesMode}
          savedItemRefs={savedItemRefs}
          onSelectEco={setSelectedEcoId}
          onSetDemoHubOpen={setDemoHubOpen}
          onSetMarketingSpacesMode={setMarketingSpacesMode}
          onGoToContribute={(ecoId) => {
            setEditingListing(null);
            setPresetContributeEco(ecoId || null);
            setSubTab("contribute");
          }}
          onGoToInterests={(prefill) => {
            if (prefill) setInterestPrefill(prefill);
            setSubTab("interests");
          }}
          onToggleSaveDemo={handleToggleSaveDemo}
          onOpenPreview={setPreviewTarget}
          onCreateWorkTaskFromDemo={handleCreateWorkTaskFromDemo}
          onRegisterRequirementFromDemo={(item) => {
            setInterestPrefill({
              ecosystemId: item.ecosystemId,
              category: item.subCategory || item.ecosystemId,
              location: item.location,
              summary: `Looking for ${item.title} (${item.subtitle}) around ${item.priceLabel}`,
            });
            setSubTab("interests");
          }}
          onToast={setToast}
        />
      )}

      {subTab === "contribute" && (
        <ExploreContributeSection
          key={editingListing?.id || presetContributeEco || "new"}
          data={data}
          presetEcoId={presetContributeEco}
          editingListing={editingListing}
          onClearEditing={() => {
            setEditingListing(null);
            setPresetContributeEco(null);
            setSubTab("listings");
          }}
          onOpenPreview={setPreviewTarget}
          onSaved={async () => {
            await onRefresh();
            setSubTab("listings");
          }}
          onToast={setToast}
        />
      )}

      {subTab === "listings" && (
        <ExploreListingsSection
          data={data}
          onAddListing={() => {
            setEditingListing(null);
            setPresetContributeEco(null);
            setSubTab("contribute");
          }}
          onEditListing={(lst) => {
            setEditingListing(lst);
            setPresetContributeEco(null);
            setSubTab("contribute");
          }}
          onOpenPreview={setPreviewTarget}
          onRefresh={onRefresh}
          onToast={setToast}
        />
      )}

      {subTab === "interests" && (
        <ExploreInterestsSection
          key={
            interestPrefill
              ? `${interestPrefill.ecosystemId}:${interestPrefill.summary}`
              : "interests"
          }
          data={data}
          prefill={interestPrefill}
          onClearPrefill={() => setInterestPrefill(null)}
          onRefresh={onRefresh}
          onToast={setToast}
        />
      )}

      <ListingPreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
        isSaved={
          previewTarget?.demoItem
            ? savedItemRefs.has(previewTarget.demoItem.id)
            : false
        }
        onToggleSaveDemo={handleToggleSaveDemo}
        onDemoAction={(item, actionLabel) => {
          setSelectedEcoId(item.ecosystemId);
          setSubTab("discover");
          setToast(
            `Tap "${actionLabel}" on ${item.title} in ${item.ecosystemId} to simulate`
          );
        }}
        onEditListing={(lst) => {
          if (lst.id === "preview_temp") return;
          setEditingListing(lst);
          setSubTab("contribute");
        }}
        onSubmitDraft={handleSubmitDraftFromPreview}
      />

      <ToastBanner message={toast} onClear={() => setToast(null)} />
    </div>
  );
}
