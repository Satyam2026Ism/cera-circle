"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { CeraWordmark } from "@/components/brand/CeraIcons";
import {
  GlowCard,
  OrangeButton,
  OutlineButton,
  ProgressBar,
  StatusBadge,
  ToastBanner,
} from "@/components/ui/Primitives";

export interface PortalPayload {
  role: "client" | "vendor";
  token: string;
  project: {
    id: string;
    name: string;
    clientName?: string;
    ownerName?: string;
    teamLabel?: string;
    timelineLabel: string;
    location: string;
    healthStatus?: string;
    progressPercent?: number;
    liveUpdates?: Array<{
      id: string;
      message: string;
      timestamp: string;
      kind: string;
    }>;
  };
  deliverables?: Array<{
    id: string;
    title: string;
    workstream: string;
    submissionStage: string;
    approvalStatus: string;
    deadline: string;
  }>;
  submissions?: Array<{
    id: string;
    taskId: string;
    authorName: string;
    authorRole: string;
    stage: string;
    title: string;
    comment: string;
    conceptBoardsJson: Array<{
      id: string;
      label: string;
      imageUrl: string;
      caption: string;
    }>;
    createdAt: string;
  }>;
  workOrders?: Array<{
    id: string;
    orderNumber: string;
    vendorName: string;
    scopeSummary: string;
    amountLabel: string;
    deliveryDeadline: string;
    status: string;
    vendorProgressNotes: string;
    vendorUploadsJson: Array<{
      id: string;
      name: string;
      url: string;
      uploadedAt: string;
    }>;
  }>;
}

export function PortalClientView({ payload }: { payload: PortalPayload }) {
  const router = useRouter();
  const [approverName, setApproverName] = useState(
    payload.project.clientName ? `${payload.project.clientName} Approver` : "Client Reviewer"
  );
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});
  const [progressNote, setProgressNote] = useState("");
  const [deliverableUrl, setDeliverableUrl] = useState("");
  const [deliverableName, setDeliverableName] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  async function submitClientDecision(
    taskId: string,
    decision: "client_approved" | "changes_requested"
  ) {
    const comment = (commentMap[taskId] || "").trim() || (
      decision === "client_approved" ? "Approved cleanly — proceed to production." : "Please revise concept details."
    );
    setBusy(true);
    try {
      const res = await fetch("/api/v1/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "client_decision",
          token: payload.token,
          taskId,
          authorName: approverName.trim() || "Client Approver",
          decision,
          comment,
        }),
      });
      if (res.ok) {
        setToast(
          decision === "client_approved"
            ? "Deliverable approved & logged!"
            : "Change request sent to Coordinator"
        );
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function submitVendorUpdate(workOrderId: string) {
    if (!progressNote.trim()) {
      setToast("Enter a progress note for the Coordinator");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/v1/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "vendor_update",
          token: payload.token,
          workOrderId,
          progressNote: progressNote.trim(),
          fileName: deliverableName.trim() || undefined,
          fileUrl: deliverableUrl.trim() || undefined,
        }),
      });
      if (res.ok) {
        setProgressNote("");
        setDeliverableName("");
        setDeliverableUrl("");
        setToast("Progress & deliverables shared with Project Coordinator!");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--cera-bg)] text-[var(--cera-text)] px-4 py-6">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="hover:opacity-90">
            <CeraWordmark />
          </Link>
          <StatusBadge
            label={
              payload.role === "client"
                ? "Client View (Authorised)"
                : "Vendor Execution View (Authorised)"
            }
            tone={payload.role === "client" ? "orange" : "green"}
          />
        </div>

        {/* Project Summary Header */}
        <GlowCard glow className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cera-orange-text)]">
                {payload.role === "client"
                  ? `Client Workspace • ${payload.project.clientName || "Client"}`
                  : `Coordinator: ${payload.project.teamLabel || "Agency Partner"}`}
              </p>
              <h1 className="text-lg font-extrabold mt-0.5">{payload.project.name}</h1>
              <p className="text-xs text-[var(--cera-text-muted)] flex items-center gap-3 mt-1 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#FF6B00]" />{" "}
                  {payload.project.location || "India"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#FF6B00]" />{" "}
                  {payload.project.timelineLabel || "Active"}
                </span>
              </p>
            </div>
            <StatusBadge
              label="Role-Isolated Portal"
              tone="neutral"
            />
          </div>

          {typeof payload.project.progressPercent === "number" && (
            <ProgressBar
              value={payload.project.progressPercent}
              label="Overall Project Progress"
            />
          )}
        </GlowCard>

        {/* CLIENT VIEW (Approvals, Concept Boards & Client-Visible Live Updates) */}
        {payload.role === "client" && (
          <>
            {(payload.project.liveUpdates || []).length > 0 && (
              <GlowCard className="p-4 space-y-2">
                <p className="text-xs font-bold text-emerald-400">
                  Live Project Status Updates
                </p>
                {payload.project.liveUpdates?.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-3 text-xs"
                  >
                    <p>{u.message}</p>
                    <p className="text-[10px] text-[var(--cera-text-muted)] mt-0.5">
                      {u.timestamp}
                    </p>
                  </div>
                ))}
              </GlowCard>
            )}

            <GlowCard className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-[var(--cera-orange-text)]" />
                  Deliverables &amp; Approvals ({payload.deliverables?.length || 0})
                </p>
                <input
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                  placeholder="Your Name / Designation"
                  className="rounded-lg border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-2.5 py-1 text-[11px] outline-none"
                />
              </div>

              {(payload.deliverables || []).map((del) => {
                const matchingSubs = (payload.submissions || []).filter(
                  (s) => s.taskId === del.id
                );
                return (
                  <div
                    key={del.id}
                    className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs font-bold">{del.title}</p>
                          <StatusBadge label={del.workstream} tone="neutral" />
                        </div>
                        <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                          Due: {del.deadline}
                        </p>
                      </div>
                      <StatusBadge
                        label={del.submissionStage.replace(/_/g, " ")}
                        tone={
                          del.approvalStatus === "approved"
                            ? "green"
                            : del.submissionStage === "changes_requested"
                            ? "red"
                            : "amber"
                        }
                      />
                    </div>

                    {matchingSubs.map((sub) => (
                      <div
                        key={sub.id}
                        className="rounded-lg border border-[var(--cera-border)]/60 bg-[var(--cera-surface)] p-2.5 space-y-2"
                      >
                        <p className="text-[11px] font-semibold">{sub.title}</p>
                        <p className="text-[11px] text-[var(--cera-text-muted)]">
                          {sub.comment}
                        </p>
                        {sub.conceptBoardsJson.length > 0 && (
                          <div className="grid grid-cols-3 gap-2">
                            {sub.conceptBoardsJson.map((cb) => (
                              <div
                                key={cb.id}
                                className="rounded-lg overflow-hidden border border-[var(--cera-border)]"
                              >
                                <img
                                  src={cb.imageUrl}
                                  alt={cb.label}
                                  className="w-full h-16 object-cover"
                                />
                                <p className="text-[10px] p-1 truncate font-medium">
                                  {cb.label}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}

                    <div className="flex gap-2 flex-wrap pt-1">
                      <input
                        value={commentMap[del.id] || ""}
                        onChange={(e) =>
                          setCommentMap((prev) => ({
                            ...prev,
                            [del.id]: e.target.value,
                          }))
                        }
                        placeholder="Add review feedback or sign-off note..."
                        className="flex-1 min-w-[180px] rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-1.5 text-xs outline-none"
                      />
                      <OutlineButton
                        disabled={busy}
                        onClick={() => submitClientDecision(del.id, "changes_requested")}
                        className="text-[11px] px-3 py-1.5"
                      >
                        Request Changes
                      </OutlineButton>
                      <OrangeButton
                        loading={busy}
                        onClick={() => submitClientDecision(del.id, "client_approved")}
                        className="text-[11px] px-3 py-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </OrangeButton>
                    </div>
                  </div>
                );
              })}
            </GlowCard>

            <div className="rounded-2xl border border-[var(--cera-border)] bg-[var(--cera-surface)] p-3.5 flex items-center gap-2.5 text-[11px] text-[var(--cera-text-muted)]">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Your Access: View project overview, review &amp; approve deliverables, and post feedback. Internal agency budgets and vendor quotes remain private.
              </span>
            </div>
          </>
        )}

        {/* VENDOR PORTAL VIEW (Assigned Work Orders & Progress Upload) */}
        {payload.role === "vendor" && (
          <>
            {(payload.workOrders || []).length === 0 ? (
              <GlowCard className="p-6 text-center text-xs text-[var(--cera-text-muted)]">
                No Work Orders issued for this project yet.
              </GlowCard>
            ) : (
              (payload.workOrders || []).map((wo) => (
                <GlowCard key={wo.id} glow className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-[#FF8C24]" />
                        <p className="text-sm font-bold">
                          Work Order {wo.orderNumber}
                        </p>
                        <StatusBadge
                          label={wo.status.replace(/_/g, " ")}
                          tone="green"
                        />
                      </div>
                      <p className="text-xs text-[var(--cera-text-muted)] mt-0.5">
                        Assigned Partner: <strong>{wo.vendorName}</strong> • Target:{" "}
                        {wo.deliveryDeadline}
                      </p>
                    </div>
                    <p className="text-sm font-extrabold text-[var(--cera-orange-text)]">
                      {wo.amountLabel}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 text-xs space-y-1">
                    <p className="font-bold">Specifications &amp; Scope</p>
                    <p className="text-[var(--cera-text-muted)]">{wo.scopeSummary}</p>
                    {wo.vendorProgressNotes && (
                      <p className="pt-1 text-emerald-300 text-[11px]">
                        <MessageSquare className="w-3 h-3 inline mr-1" />
                        Latest Progress: {wo.vendorProgressNotes}
                      </p>
                    )}
                  </div>

                  {wo.vendorUploadsJson.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold">Uploaded Proofs &amp; Files</p>
                      {wo.vendorUploadsJson.map((up) => (
                        <a
                          key={up.id}
                          href={up.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block rounded-lg border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-1.5 text-xs text-[var(--cera-orange-text)] hover:underline"
                        >
                          {up.name} • {up.uploadedAt}
                        </a>
                      ))}
                    </div>
                  )}

                  <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-2">
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5 text-[#FF8C24]" /> Update Work Progress
                    </p>
                    <textarea
                      rows={2}
                      value={progressNote}
                      onChange={(e) => setProgressNote(e.target.value)}
                      placeholder="Share fabrication/setup progress, ETA or inspection updates..."
                      className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        value={deliverableName}
                        onChange={(e) => setDeliverableName(e.target.value)}
                        placeholder="Optional proof label (e.g. Stage Photo Zip)"
                        className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-1.5 text-xs outline-none"
                      />
                      <input
                        type="url"
                        value={deliverableUrl}
                        onChange={(e) => setDeliverableUrl(e.target.value)}
                        placeholder="Optional shared link (https://...)"
                        className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-1.5 text-xs outline-none"
                      />
                    </div>
                    <OrangeButton
                      loading={busy}
                      onClick={() => submitVendorUpdate(wo.id)}
                      className="w-full py-2 text-xs"
                    >
                      <Send className="w-3.5 h-3.5" /> Submit Progress Update →
                    </OrangeButton>
                  </div>
                </GlowCard>
              ))
            )}
          </>
        )}
      </div>
      <ToastBanner message={toast} onClear={() => setToast(null)} />
    </div>
  );
}
