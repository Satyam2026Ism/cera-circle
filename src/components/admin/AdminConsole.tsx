"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileBadge2,
  ShieldCheck,
  Ticket,
  XCircle,
} from "lucide-react";
import {
  GlowCard,
  OrangeButton,
  OutlineButton,
  StatusBadge,
  ToastBanner,
} from "@/components/ui/Primitives";
import { CeraWordmark } from "@/components/brand/CeraIcons";
import { formatShortDate } from "@/lib/utils";

interface AdminQueuePayload {
  listings?: Array<{
    id: string;
    contextType: string;
    ownerUserId: string;
    businessId: string | null;
    ecosystemId: string;
    title: string;
    category: string;
    pricingLabel: string;
    status: string;
    completenessPercent: number;
    reviewNote: string;
    updatedAt: string;
  }>;
  personalCredentials: Array<{
    id: string;
    userId: string;
    category: string;
    title: string;
    issuer: string;
    credentialNumber: string;
    documentName: string;
    status: string;
    reviewNote: string;
    createdAt: string;
  }>;
  profiles: Array<{
    userId: string;
    fullName: string;
    designation: string;
    location: string;
    verificationStatus: string;
  }>;
  businessCredentials: Array<{
    id: string;
    businessId: string;
    category: string;
    title: string;
    registrationCode: string;
    documentName: string;
    status: string;
    createdAt: string;
  }>;
  businesses: Array<{
    id: string;
    name: string;
    industry: string;
    verificationStatus: string;
  }>;
  tickets: Array<{
    id: string;
    userId: string;
    ticketType: string;
    subject: string;
    details: string;
    status: string;
    createdAt: string;
  }>;
}

export function AdminConsole() {
  const [queue, setQueue] = useState<AdminQueuePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const reloadQueue = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/admin/verification", {
        cache: "no-store",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Forbidden");
      }
      setQueue(await res.json());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/admin/verification", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "Forbidden");
        }
        return res.json() as Promise<AdminQueuePayload>;
      })
      .then((data) => {
        if (active) {
          setQueue(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function reviewPersonal(
    credentialId: string,
    status: "verified" | "rejected"
  ) {
    const res = await fetch("/api/v1/admin/verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "review_personal_credential",
        credentialId,
        status,
        reviewNote:
          status === "verified"
            ? "Verified by Admin Moderation Console"
            : "Document unclear — please re-upload",
      }),
    });
    if (res.ok) {
      await reloadQueue();
      setToast(`Personal credential marked ${status}`);
    }
  }

  async function reviewBusiness(
    credentialId: string,
    status: "verified" | "rejected"
  ) {
    const res = await fetch("/api/v1/admin/verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "review_business_credential",
        credentialId,
        status,
      }),
    });
    if (res.ok) {
      await reloadQueue();
      setToast(`Business credential marked ${status}`);
    }
  }

  async function resolveTicket(
    ticketId: string,
    status: "in_review" | "resolved"
  ) {
    const res = await fetch("/api/v1/admin/verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "resolve_ticket",
        ticketId,
        status,
      }),
    });
    if (res.ok) {
      await reloadQueue();
      setToast(`Ticket marked ${status}`);
    }
  }

  async function reviewListing(
    listingId: string,
    status: "under_review" | "changes_required" | "ready_for_activation"
  ) {
    const res = await fetch("/api/v1/admin/verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "review_explore_listing",
        listingId,
        status,
        reviewNote:
          status === "ready_for_activation"
            ? "Verified for quality, compliance and marketplace fit. Ready for Phase 2 public activation."
            : status === "changes_required"
            ? "Please add clearer scope, portfolio links, or commercial terms before activation."
            : "Returned to review queue.",
      }),
    });
    if (res.ok) {
      await reloadQueue();
      setToast(`Explore listing marked ${status.replace(/_/g, " ")}`);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--cera-bg)] text-[var(--cera-text)] px-4 py-6 sm:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--cera-border)] pb-4">
          <div className="flex items-center gap-3">
            <Link href="/me">
              <OutlineButton className="px-3 py-1.5 text-xs">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Me
              </OutlineButton>
            </Link>
            <div>
              <h1 className="text-lg font-bold flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[var(--cera-orange-text)]" />
                Admin Verification & Moderation Console
              </h1>
              <p className="text-xs text-[var(--cera-text-muted)]">
                Evidence-backed verification — no automatic badges.
              </p>
            </div>
          </div>
          <CeraWordmark compact />
        </div>

        {loading && (
          <GlowCard className="p-8 text-center text-xs text-[var(--cera-text-muted)]">
            Loading moderation queue...
          </GlowCard>
        )}

        {error && (
          <GlowCard className="p-6 text-center space-y-2 border-rose-500/40">
            <p className="text-sm font-bold text-rose-400">{error}</p>
            <p className="text-xs text-[var(--cera-text-muted)]">
              Add your email to <code>ADMIN_EMAILS</code> in{" "}
              <code>.env.local</code> to access admin review.
            </p>
          </GlowCard>
        )}

        {queue && (
          <>
            {/* Personal Credentials Queue */}
            <GlowCard glow className="p-4 space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <FileBadge2 className="w-4 h-4 text-[var(--cera-orange-text)]" />
                Personal Credentials Queue ({queue.personalCredentials.length})
              </h2>
              {queue.personalCredentials.length === 0 ? (
                <p className="text-xs text-[var(--cera-text-muted)]">
                  No personal credentials submitted yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {queue.personalCredentials.map((c) => {
                    const prof = queue.profiles.find(
                      (p) => p.userId === c.userId
                    );
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-xs font-bold">{c.title}</p>
                            <StatusBadge
                              label={c.status.replace(/_/g, " ")}
                              tone={
                                c.status === "verified"
                                  ? "green"
                                  : c.status === "rejected"
                                  ? "red"
                                  : "amber"
                              }
                            />
                          </div>
                          <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                            Applicant: {prof?.fullName || c.userId} •{" "}
                            {c.category.toUpperCase()} •{" "}
                            {c.issuer || "Self-submitted"}
                            {c.credentialNumber ? ` • #${c.credentialNumber}` : ""}
                            {c.documentName ? ` • File: ${c.documentName}` : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <OrangeButton
                            onClick={() => reviewPersonal(c.id, "verified")}
                            className="px-3 py-1.5 text-xs"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                          </OrangeButton>
                          <OutlineButton
                            onClick={() => reviewPersonal(c.id, "rejected")}
                            className="px-3 py-1.5 text-xs text-rose-400"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </OutlineButton>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </GlowCard>

            {/* Business Credentials Queue */}
            <GlowCard className="p-4 space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[var(--cera-orange-text)]" />
                Business Compliance Queue ({queue.businessCredentials.length})
              </h2>
              {queue.businessCredentials.length === 0 ? (
                <p className="text-xs text-[var(--cera-text-muted)]">
                  No business compliance documents submitted yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {queue.businessCredentials.map((c) => {
                    const biz = queue.businesses.find(
                      (b) => b.id === c.businessId
                    );
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-bold">{c.title}</p>
                            <StatusBadge
                              label={c.status.replace(/_/g, " ")}
                              tone={
                                c.status === "verified"
                                  ? "green"
                                  : c.status === "rejected"
                                  ? "red"
                                  : "amber"
                              }
                            />
                          </div>
                          <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                            Business: {biz?.name || c.businessId} •{" "}
                            {c.registrationCode || c.category}
                            {c.documentName ? ` • File: ${c.documentName}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <OrangeButton
                            onClick={() => reviewBusiness(c.id, "verified")}
                            className="px-3 py-1.5 text-xs"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                          </OrangeButton>
                          <OutlineButton
                            onClick={() => reviewBusiness(c.id, "rejected")}
                            className="px-3 py-1.5 text-xs text-rose-400"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </OutlineButton>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </GlowCard>

            {/* Support & Dispute Tickets */}
            <GlowCard className="p-4 space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Ticket className="w-4 h-4 text-[var(--cera-orange-text)]" />
                Support, Disputes & Deletion Requests ({queue.tickets.length})
              </h2>
              {queue.tickets.length === 0 ? (
                <p className="text-xs text-[var(--cera-text-muted)]">
                  No open support tickets.
                </p>
              ) : (
                <div className="space-y-2">
                  {queue.tickets.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold">{t.subject}</p>
                          <StatusBadge
                            label={t.status}
                            tone={t.status === "resolved" ? "green" : "amber"}
                          />
                        </div>
                        <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                          {t.ticketType.replace(/_/g, " ")} •{" "}
                          {formatShortDate(t.createdAt)} • {t.details}
                        </p>
                      </div>
                      {t.status !== "resolved" && (
                        <OutlineButton
                          onClick={() => resolveTicket(t.id, "resolved")}
                          className="px-3 py-1 text-xs shrink-0"
                        >
                          Mark Resolved
                        </OutlineButton>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </GlowCard>

            {/* Explore Listings Moderation Queue */}
            <GlowCard className="p-4 space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--cera-orange-text)]" />
                Explore Listings Review Queue ({queue.listings?.length || 0})
              </h2>
              {!queue.listings || queue.listings.length === 0 ? (
                <p className="text-xs text-[var(--cera-text-muted)]">
                  No Explore listings submitted yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {queue.listings.map((lst) => (
                    <div
                      key={lst.id}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs font-bold">{lst.title}</p>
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
                        <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                          {lst.ecosystemId} • {lst.category} • {lst.pricingLabel} •{" "}
                          {lst.completenessPercent}% complete ({lst.contextType})
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <OrangeButton
                          onClick={() =>
                            reviewListing(lst.id, "ready_for_activation")
                          }
                          className="px-3 py-1.5 text-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Ready for Activation
                        </OrangeButton>
                        <OutlineButton
                          onClick={() =>
                            reviewListing(lst.id, "changes_required")
                          }
                          className="px-3 py-1.5 text-xs text-rose-400"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Request Changes
                        </OutlineButton>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlowCard>
          </>
        )}
      </div>
      <ToastBanner message={toast} onClear={() => setToast(null)} />
    </div>
  );
}
