"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  ClipboardCheck,
  ExternalLink,
  FileText,
  FolderKanban,
  Layers,
  Mic,
  Plus,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
} from "lucide-react";
import { CeraSignatureEmblem } from "@/components/brand/CeraIcons";
import { VoiceRecorderWidget } from "@/components/cera/VoiceRecorderWidget";
import { LocationAutocomplete } from "@/components/ui/LocationAutocomplete";
import {
  CeraAiGeneratedBadge,
  CheckCircleToggle,
  FileUploadButton,
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  ProgressBar,
  StatusBadge,
} from "@/components/ui/Primitives";
import type {
  MePayload,
  WorkOpportunityRecord,
  WorkProjectRecord,
  WorkTaskRecord,
} from "@/types/cera";

export function ProjectLifecycleSuite({
  data,
  onRefresh,
  onOpenTaskTools,
  onOpenTaskAi,
  onToast,
}: {
  data: MePayload;
  onRefresh: () => Promise<void>;
  onOpenTaskTools: (t: WorkTaskRecord) => void;
  onOpenTaskAi: (t: WorkTaskRecord) => void;
  onToast: (msg: string) => void;
}) {
  const [stageTab, setStageTab] = useState<
    "pipeline" | "plan" | "approvals" | "sourcing" | "portals" | "live_ops" | "closure"
  >("pipeline");

  const projects = data.workspace.projects || [];
  const opportunities = data.workspace.opportunities || [];
  const briefs = data.workspace.briefs || [];
  const rfqs = data.workspace.rfqs || [];

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    projects[0]?.id || null
  );
  const activeProject: WorkProjectRecord | undefined =
    projects.find((p) => p.id === selectedProjectId) || projects[0];

  const activeBiz = data.businesses.find((b) => b.id === data.activeContext.businessId);
  const projectTasks = activeProject
    ? data.workspace.tasks.filter((t) => t.projectId === activeProject.id)
    : [];

  // Modals & State
  const [oppModal, setOppModal] = useState(false);
  const [oppClient, setOppClient] = useState("");
  const [oppTitle, setOppTitle] = useState("");
  const [oppType, setOppType] = useState("Corporate Brand Event");
  const [oppDate, setOppDate] = useState("");
  const [oppLoc, setOppLoc] = useState("");
  const [oppSummary, setOppSummary] = useState("");

  const [intakeOpp, setIntakeOpp] = useState<WorkOpportunityRecord | null>(null);
  const [intakeTranscript, setIntakeTranscript] = useState("");
  const [intakeNotes, setIntakeNotes] = useState("");
  const [intakeAttachments, setIntakeAttachments] = useState<string[]>([]);
  const [voiceIntakeOpen, setVoiceIntakeOpen] = useState(false);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const selectedTask =
    projectTasks.find((t) => t.id === selectedTaskId) || projectTasks[0];

  const [subTitle, setSubTitle] = useState("");
  const [subComment, setSubComment] = useState("");
  const [subImageUrl, setSubImageUrl] = useState("/images/cera/hero-skyline.jpg");

  const [quoteModalRfqId, setQuoteModalRfqId] = useState<string | null>(null);
  const [qVendor, setQVendor] = useState("");
  const [qPrice, setQPrice] = useState("₹18,50,000");
  const [qNum, setQNum] = useState(1850000);
  const [qScope, setQScope] = useState("Full turnkey execution + standby tech");
  const [qTimeline, setQTimeline] = useState("5 Days Setup");
  const [qTerms, setQTerms] = useState("40% Adv / 60% Completion");

  const [rfqTitle, setRfqTitle] = useState("");
  const [rfqSpecs, setRfqSpecs] = useState("Stage Fabrication, P2-P4 LED Wall, Audio Control");
  const [incidentInput, setIncidentInput] = useState("");
  const [incidentAiResult, setIncidentAiResult] = useState<{
    recommendations?: Array<{ title: string; detail: string }>;
    clientUpdateMessage?: string;
    urgentTaskTitle?: string;
    scheduledTime?: string;
  } | null>(null);

  const [closureNotes, setClosureNotes] = useState("");
  const [optimisticDeliverable, setOptimisticDeliverable] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);

  async function seedIndianOilShowcase() {
    setBusy(true);
    try {
      const res = await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed_indianoil_demo" }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        if (json.projectId) setSelectedProjectId(json.projectId);
        await onRefresh();
        onToast(
          json.alreadySeeded
            ? "Sample Case Study already active in this workspace!"
            : "Loaded Sample Showcase (IndianOil Event Lifecycle)!"
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function createOpportunity(e: React.FormEvent) {
    e.preventDefault();
    if (!oppClient.trim() || !oppTitle.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_opportunity",
          clientName: oppClient,
          title: oppTitle,
          eventType: oppType,
          tentativeDate: oppDate,
          location: oppLoc,
          summary: oppSummary,
          deliverablesJson: ["Concept & Planning", "Execution & Delivery"],
        }),
      });
      if (res.ok) {
        setOppModal(false);
        setOppClient("");
        setOppTitle("");
        setOppSummary("");
        await onRefresh();
        onToast("New Opportunity tracked in pipeline");
      }
    } finally {
      setBusy(false);
    }
  }

  async function evaluateOpportunityAi(opp: WorkOpportunityRecord) {
    setBusy(true);
    try {
      const res = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "evaluate_opportunity",
          title: opp.title,
          clientName: opp.clientName,
          summary: `${opp.summary} (${opp.eventType}, ${opp.location}, ${opp.tentativeDate})`,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.result) {
        await fetch("/api/v1/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "update_opportunity",
            id: opp.id,
            aiEvaluationJson: json.result,
          }),
        });
        await onRefresh();
        onToast("CERA evaluated opportunity scope & next steps!");
      } else {
        onToast(json.error || "Could not evaluate right now");
      }
    } finally {
      setBusy(false);
    }
  }

  async function generateBriefFromIntake() {
    if (!intakeOpp) return;
    setBusy(true);
    try {
      const rawText = [intakeTranscript, intakeNotes, intakeOpp.summary]
        .filter(Boolean)
        .join("\n\n");
      let structured: Record<string, unknown> = {
        objective: intakeNotes || intakeOpp.summary || `Deliver ${intakeOpp.title}`,
        deliverables: intakeOpp.deliverablesJson?.length
          ? intakeOpp.deliverablesJson
          : ["Concept & Experience Design", "Production & AV", "On-Ground Execution"],
        audience: "Key stakeholders & attendees",
        venueNeeds: intakeOpp.location || "TBD",
        constraints: ["Adhere to brand guidelines", "Clear timeline checkpoints"],
        timeline: [
          { phase: "Plan & Design", window: "Week 1-2" },
          { phase: "Production & Setup", window: "Week 3" },
          { phase: "Execution", window: intakeOpp.tentativeDate || "Event Day" },
        ],
        clarifications: [
          { question: "Are breakout rooms or VIP hospitality needed?", answer: "" },
        ],
      };

      const aiRes = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "draft_brief_ai",
          title: intakeOpp.title,
          clientName: intakeOpp.clientName,
          transcript: rawText || intakeOpp.title,
          attachments: intakeAttachments,
        }),
      });
      const aiJson = await aiRes.json().catch(() => ({}));
      if (aiRes.ok && aiJson.result) {
        structured = aiJson.result;
      }

      await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_brief",
          opportunityId: intakeOpp.id,
          title: `${intakeOpp.title} — Brief (v1.0)`,
          clientName: intakeOpp.clientName,
          objective: String(structured.objective || intakeOpp.summary),
          deliverablesJson: Array.isArray(structured.deliverables)
            ? structured.deliverables
            : [],
          audience: String(structured.audience || ""),
          venueNeeds: String(structured.venueNeeds || intakeOpp.location),
          constraintsJson: Array.isArray(structured.constraints)
            ? structured.constraints
            : [],
          timelineJson: Array.isArray(structured.timeline) ? structured.timeline : [],
          clarificationsJson: Array.isArray(structured.clarifications)
            ? structured.clarifications
            : [],
          rawInputsJson: {
            callTranscript: intakeTranscript,
            notes: intakeNotes,
            attachments: intakeAttachments.map((n) => ({ name: n })),
          },
          status: "review",
        }),
      });
      setIntakeOpp(null);
      setIntakeTranscript("");
      setIntakeNotes("");
      setIntakeAttachments([]);
      await onRefresh();
      onToast("Project Brief (v1.0) generated by CERA Handler!");
    } finally {
      setBusy(false);
    }
  }

  async function convertBriefToProject(briefId: string) {
    const br = briefs.find((b) => b.id === briefId);
    if (!br) return;
    setBusy(true);
    try {
      await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve_brief", id: br.id }),
      });

      const members =
        activeBiz?.members.map((m) => ({
          name: m.displayName || m.invitedEmail,
          title: m.title,
          department: m.department,
        })) || [];

      let plan: {
        phases: WorkProjectRecord["phasesJson"];
        workstreams: WorkProjectRecord["workstreamsJson"];
        tasks: Array<{
          title: string;
          workstream: string;
          phaseName: string;
          expectedResult: string;
          deadline: string;
          executionMethod:
            | "do_myself"
            | "assign_team"
            | "use_tool"
            | "ask_cera"
            | "source_externally";
          assignedToName: string;
          fitScore: number;
          deliverables: string[];
        }>;
      } = {
        phases: [
          { code: "01", name: "Planning & Alignment", window: "Week 1", status: "Done", taskCount: 2, ownerCount: 2 },
          { code: "02", name: "Creative & Design", window: "Week 2", status: "On Track", taskCount: 3, ownerCount: 2 },
          { code: "03", name: "Production & Sourcing", window: "Week 3", status: "On Track", taskCount: 3, ownerCount: 3 },
          { code: "04", name: "Execution & Closure", window: "Event Window", status: "Upcoming", taskCount: 2, ownerCount: 3 },
        ],
        workstreams: [
          { name: "Creative", subtitle: "Concepts, visuals & experience flow", status: "On Track", progressPercent: 40 },
          { name: "Production", subtitle: "Stage, fabrication & AV tech", status: "In Progress", progressPercent: 25 },
          { name: "Operations", subtitle: "Venue, logistics & hospitality", status: "On Track", progressPercent: 30 },
          { name: "Procurement", subtitle: "Vendor quotes & work orders", status: "In Progress", progressPercent: 20 },
        ],
        tasks: [
          {
            title: "Finalize Stage Concept & Key Visual",
            workstream: "Creative",
            phaseName: "02 Creative & Design",
            expectedResult: "Approved stage deck",
            deadline: "Next Week",
            executionMethod: "ask_cera",
            assignedToName: data.user.name,
            fitScore: 96,
            deliverables: ["Concept Board A", "3D Visual Views", "Client Sign-off"],
          },
          {
            title: "Shortlist AV, LED & Fabrication Vendors",
            workstream: "Procurement",
            phaseName: "03 Production & Sourcing",
            expectedResult: "Comparable Explore vendor quotes + WO",
            deadline: "Next Week",
            executionMethod: "source_externally",
            assignedToName: data.user.name,
            fitScore: 93,
            deliverables: ["Sourcing Brief", "3 Vendor Quotes", "Issued Work Order"],
          },
        ],
      };

      const aiRes = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "plan_project_ai",
          projectName: br.title.replace(" — Brief (v1.0)", ""),
          clientName: br.clientName,
          objective: br.objective,
          deliverables: br.deliverablesJson,
          teamMembers: members,
        }),
      });
      const aiJson = await aiRes.json().catch(() => ({}));
      if (aiRes.ok && aiJson.result?.tasks?.length) {
        plan = aiJson.result;
      }

      const projRes = await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_project",
          briefId: br.id,
          name: br.title.replace(" — Brief (v1.0)", ""),
          clientName: br.clientName,
          ownerName: data.user.name,
          teamLabel: activeBiz?.name || "Personal Team",
          location: br.venueNeeds,
          phasesJson: plan.phases,
          workstreamsJson: plan.workstreams,
          tasks: plan.tasks,
        }),
      });
      const pJson = await projRes.json().catch(() => ({}));
      if (pJson.id) setSelectedProjectId(pJson.id);
      await onRefresh();
      setStageTab("plan");
      onToast("Project launched with Workstreams & AI Fit Allocation!");
    } finally {
      setBusy(false);
    }
  }

  async function toggleTaskDeliverable(task: WorkTaskRecord, delId: string) {
    const currentItem = (task.deliverablesJson || []).find((d) => d.id === delId);
    const nextDone = !(delId in optimisticDeliverable ? optimisticDeliverable[delId] : Boolean(currentItem?.done));
    setOptimisticDeliverable((prev) => ({ ...prev, [delId]: nextDone }));
    try {
      const updated = (task.deliverablesJson || []).map((d) =>
        d.id === delId ? { ...d, done: nextDone } : d
      );
      await fetch("/api/v1/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_task",
          id: task.id,
          deliverablesJson: updated,
        }),
      });
      await onRefresh();
    } finally {
      setOptimisticDeliverable((prev) => {
        const copy = { ...prev };
        delete copy[delId];
        return copy;
      });
    }
  }

  async function submitConceptStage(
    stage: "submission" | "internal_review" | "sent_to_client" | "client_approved"
  ) {
    if (!activeProject || !selectedTask) return;
    setBusy(true);
    try {
      await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_submission",
          projectId: activeProject.id,
          taskId: selectedTask.id,
          stage,
          title: subTitle.trim() || `${selectedTask.title} — Concept Update`,
          comment: subComment.trim() || `Stage updated to ${stage.replace(/_/g, " ")}`,
          conceptBoardsJson: subImageUrl
            ? [
                {
                  id: `brd_${Date.now()}`,
                  label: subTitle.trim() || "Concept Board",
                  imageUrl: subImageUrl,
                  caption: subComment.trim() || "Uploaded deliverable",
                },
              ]
            : [],
        }),
      });
      setSubTitle("");
      setSubComment("");
      await onRefresh();
      onToast(`Submission stage updated: ${stage.replace(/_/g, " ")}`);
    } finally {
      setBusy(false);
    }
  }

  async function askIncidentAssist() {
    if (!activeProject || !incidentInput.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "incident_assist_ai",
          projectName: activeProject.name,
          clientName: activeProject.clientName,
          incidentNote: incidentInput.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.result) {
        setIncidentAiResult(json.result);
      } else {
        onToast(json.error || "Could not reach CERA Incident Assist");
      }
    } finally {
      setBusy(false);
    }
  }

  async function publishIncidentAndClientUpdate() {
    if (!activeProject || !incidentAiResult) return;
    setBusy(true);
    try {
      await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_live_ops_update",
          projectId: activeProject.id,
          message:
            incidentAiResult.clientUpdateMessage ||
            `Live schedule coordinated for ${incidentInput}`,
          visibleToClient: true,
          kind: "incident",
          urgentTaskTitle: incidentAiResult.urgentTaskTitle,
          scheduledTime: incidentAiResult.scheduledTime || "Now",
        }),
      });
      setIncidentInput("");
      setIncidentAiResult(null);
      await onRefresh();
      onToast("Sent live update to Client Portal & created Urgent Ops task!");
    } finally {
      setBusy(false);
    }
  }

  async function generateClosureAndSave() {
    if (!activeProject) return;
    setBusy(true);
    try {
      const existing = activeProject.closure;
      let nextData = {
        outcomesJson: existing?.outcomesJson || ["Delivered project scope on schedule"],
        wentWellJson: existing?.wentWellJson || ["Seamless cross-team collaboration"],
        lessonsLearnedJson: existing?.lessonsLearnedJson || ["Pre-lock AV dry run timing"],
        recommendationsJson: existing?.recommendationsJson || ["Save reusable playbook in CERA"],
        workflowUpdatesJson: existing?.workflowUpdatesJson || [
          "Standardized client sign-off gate before event build",
        ],
        nextActionsJson:
          existing?.nextActionsJson || [
            { label: "Publish Highlight to Circle", status: "next" as const },
          ],
      };

      if (closureNotes.trim()) {
        const res = await fetch("/api/v1/cera/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "closure_insights_ai",
            projectName: activeProject.name,
            clientName: activeProject.clientName,
            outcomesSummary: closureNotes.trim(),
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.result) {
          const r = json.result;
          nextData = {
            outcomesJson: Array.isArray(r.outcomes) ? r.outcomes : nextData.outcomesJson,
            wentWellJson: Array.isArray(r.wentWell) ? r.wentWell : nextData.wentWellJson,
            lessonsLearnedJson: Array.isArray(r.lessonsLearned)
              ? r.lessonsLearned
              : nextData.lessonsLearnedJson,
            recommendationsJson: Array.isArray(r.recommendations)
              ? r.recommendations
              : nextData.recommendationsJson,
            workflowUpdatesJson: Array.isArray(r.workflowUpdates)
              ? r.workflowUpdates
              : nextData.workflowUpdatesJson,
            nextActionsJson: Array.isArray(r.nextActions)
              ? r.nextActions
              : nextData.nextActionsJson,
          };
        }
      }

      await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_closure",
          projectId: activeProject.id,
          clientSignOffStatus: "signed_off",
          teamFeedbackQuote:
            existing?.teamFeedbackQuote || "Strong multi-department coordination on CERA Circle.",
          ...nextData,
        }),
      });
      await onRefresh();
      onToast("Project closed & CERA Master Insights saved to Workspace Memory!");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Sample Case Study & Project Switcher Bar */}
      <GlowCard glow className="p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <CeraSignatureEmblem size={30} glow />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-xs font-bold truncate">
                {activeProject ? activeProject.name : "End-to-End Execution Pipeline"}
              </p>
              {activeProject?.isSampleDemo && (
                <StatusBadge label="Sample Case Study" tone="amber" />
              )}
            </div>
            <p className="text-[11px] text-[var(--cera-text-muted)] truncate">
              Opportunity → Intake Brief → Plan &amp; Fit → Approvals → Explore Sourcing → Portals → Live Ops → Closure
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {projects.length > 1 && (
            <select
              value={activeProject?.id || ""}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-surface)] px-3 py-1 text-[11px] font-semibold outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <OutlineButton
            glow
            disabled={busy}
            onClick={seedIndianOilShowcase}
            className="px-3 py-1.5 text-[11px]"
          >
            <Sparkles className="w-3 h-3 text-[#FF8C24]" />
            Load Demo Case Study
          </OutlineButton>
        </div>
      </GlowCard>

      {/* V01-V10 Lifecycle Navigation Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: "pipeline", label: `1. Leads & Briefs (${opportunities.length})` },
            { id: "plan", label: "2. Plan & Allocation" },
            { id: "approvals", label: "3. Task & Approvals" },
            { id: "sourcing", label: `4. Explore Sourcing (${rfqs.length})` },
            { id: "portals", label: "5. Client & Vendor" },
            { id: "live_ops", label: "6. Live Ops" },
            { id: "closure", label: "7. Closure & Insights" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStageTab(tab.id)}
            className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-all ${
              stageTab === tab.id
                ? "cera-pill-active-white"
                : "border-[var(--cera-border)] bg-[var(--cera-surface)] text-[var(--cera-text-muted)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. LEADS / OPPORTUNITIES -> CERA HANDLER INTAKE -> BRIEFS (V01-V02) */}
      {stageTab === "pipeline" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold">Opportunities &amp; Project Briefs</p>
            <OrangeButton onClick={() => setOppModal(true)} className="px-3 py-1.5 text-xs">
              <Plus className="w-3.5 h-3.5" /> New Opportunity
            </OrangeButton>
          </div>

          {opportunities.length === 0 && briefs.length === 0 ? (
            <GlowCard className="p-6 text-center space-y-2.5">
              <Briefcase className="w-7 h-7 text-[var(--cera-orange-text)] mx-auto" />
              <p className="text-sm font-bold">No Opportunities Yet</p>
              <p className="text-xs text-[var(--cera-text-muted)] max-w-md mx-auto">
                Add a real client opportunity or click <strong>Load Demo Case Study</strong> above to walk through the complete Creative Era × IndianOil workflow.
              </p>
            </GlowCard>
          ) : (
            <div className="space-y-2.5">
              {opportunities.map((opp) => (
                <GlowCard key={opp.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold">{opp.title}</p>
                        <StatusBadge label={opp.clientName} tone="orange" />
                        <StatusBadge label={opp.status} tone="neutral" />
                      </div>
                      <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                        {opp.eventType} • {opp.location || "Location TBD"} • {opp.tentativeDate || "Date TBD"}
                      </p>
                    </div>
                  </div>

                  {opp.summary && (
                    <p className="text-xs text-[var(--cera-text-muted)]">{opp.summary}</p>
                  )}

                  {opp.aiEvaluationJson && (
                    <div className="rounded-xl border border-[#FF6B00]/35 bg-[#FF6B00]/8 p-3 space-y-1 text-[11px]">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <p className="font-bold text-[var(--cera-orange-text)]">
                          CERA Opportunity Evaluation
                        </p>
                        <CeraAiGeneratedBadge label="Generated by CERA AI" />
                      </div>
                      <p>{opp.aiEvaluationJson.recommendation}</p>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {opp.aiEvaluationJson.probableScope.map((s) => (
                          <StatusBadge key={s} label={s} tone="neutral" />
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2 flex-wrap">
                    <OutlineButton
                      glow
                      disabled={busy}
                      onClick={() => evaluateOpportunityAi(opp)}
                      className="text-xs px-3 py-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#FF8C24]" /> Ask CERA Evaluation
                    </OutlineButton>
                    <OrangeButton
                      onClick={() => setIntakeOpp(opp)}
                      className="text-xs px-3 py-1.5"
                    >
                      Move to Requirement Intake →
                    </OrangeButton>
                  </div>
                </GlowCard>
              ))}

              {briefs.map((br) => (
                <GlowCard key={br.id} glow className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <FileText className="w-4 h-4 text-[var(--cera-orange-text)]" />
                        <p className="text-xs font-bold">{br.title}</p>
                        <StatusBadge
                          label={br.status === "approved" ? "Approved Brief" : "Ready for Review"}
                          tone={br.status === "approved" ? "green" : "amber"}
                        />
                        <CeraAiGeneratedBadge label="Structured by CERA AI" />
                      </div>
                      <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                        {br.clientName} • {br.venueNeeds}
                      </p>
                    </div>
                    <OrangeButton
                      disabled={busy}
                      onClick={() => convertBriefToProject(br.id)}
                      className="text-xs px-3.5 py-1.5"
                    >
                      + Create Project &amp; AI Plan →
                    </OrangeButton>
                  </div>
                  <p className="text-xs text-[var(--cera-text-muted)]">{br.objective}</p>
                  {br.deliverablesJson.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {br.deliverablesJson.map((d) => (
                        <StatusBadge key={d} label={d} tone="neutral" />
                      ))}
                    </div>
                  )}
                </GlowCard>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. PROJECT PLAN, WORKSTREAMS & CERA FIT ALLOCATION (V03-V04) */}
      {stageTab === "plan" && (
        <div className="space-y-3">
          {!activeProject ? (
            <GlowCard className="p-6 text-center space-y-2">
              <FolderKanban className="w-7 h-7 text-[var(--cera-orange-text)] mx-auto" />
              <p className="text-sm font-bold">Select or Create a Project First</p>
              <p className="text-xs text-[var(--cera-text-muted)]">
                Approve a brief in tab 1 or load the Sample Case Study to view phases, workstreams, and AI Fit % team allocation.
              </p>
            </GlowCard>
          ) : (
            <>
              <GlowCard glow className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <p className="text-sm font-bold">{activeProject.name}</p>
                    <p className="text-[11px] text-[var(--cera-text-muted)]">
                      Client: {activeProject.clientName} • Owner: {activeProject.ownerName} • {activeProject.timelineLabel}
                    </p>
                  </div>
                  <StatusBadge
                    label={`Project Health: ${activeProject.healthStatus.replace(/_/g, " ")}`}
                    tone="green"
                  />
                </div>
                <ProgressBar
                  value={activeProject.progressPercent}
                  label="Overall Delivery Progress"
                />
              </GlowCard>

              {/* Workstreams Progress (V04) */}
              <GlowCard className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-xs font-bold flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                    Department Workstreams ({activeProject.workstreamsJson.length})
                  </p>
                  <CeraAiGeneratedBadge label="Generated by CERA AI" />
                </div>
                <div className="space-y-2.5">
                  {activeProject.workstreamsJson.map((ws) => (
                    <div
                      key={ws.name}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold">{ws.name}</p>
                          <p className="text-[10px] text-[var(--cera-text-muted)]">{ws.subtitle}</p>
                        </div>
                        <StatusBadge label={ws.status} tone={ws.status === "On Track" ? "green" : "amber"} />
                      </div>
                      <ProgressBar value={ws.progressPercent} />
                    </div>
                  ))}
                </div>
              </GlowCard>

              {/* AI Fit Allocation Task Board (V04) */}
              <GlowCard className="p-4 space-y-2.5">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  Team Allocation &amp; Fit Scores ({projectTasks.length} Project Tasks)
                </p>
                <div className="space-y-2">
                  {projectTasks.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => {
                        setSelectedTaskId(t.id);
                        setStageTab("approvals");
                      }}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] hover:border-[#FF6B00]/60 p-3 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs font-bold truncate">{t.title}</p>
                          <StatusBadge label={t.workstream} tone="orange" />
                        </div>
                        <p className="text-[10px] text-[var(--cera-text-muted)] mt-0.5">
                          Owner: {t.assignedToName || data.user.name} • {t.deadline} • Mode: {t.executionMethod.replace(/_/g, " ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {t.fitScore > 0 && (
                          <StatusBadge label={`Fit ${t.fitScore}%`} tone="green" />
                        )}
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--cera-text-muted)]" />
                      </div>
                    </div>
                  ))}
                </div>
              </GlowCard>
            </>
          )}
        </div>
      )}

      {/* 3. TASK DETAIL, DELIVERABLES CHECKLIST & SUBMISSION PIPELINE (V05) */}
      {stageTab === "approvals" && (
        <div className="space-y-3">
          {!selectedTask || !activeProject ? (
            <GlowCard className="p-6 text-center text-xs text-[var(--cera-text-muted)]">
              Create or load a project with tasks to manage Deliverables &amp; Client Approval pipelines.
            </GlowCard>
          ) : (
            <>
              <GlowCard glow className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <StatusBadge label={selectedTask.workstream} tone="orange" />
                    <h3 className="text-sm font-bold mt-1">{selectedTask.title}</h3>
                    <p className="text-xs text-[var(--cera-text-muted)]">
                      {selectedTask.description || selectedTask.expectedResult}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <OutlineButton
                      glow
                      onClick={() => onOpenTaskAi(selectedTask)}
                      className="text-[11px] px-2.5 py-1"
                    >
                      <Sparkles className="w-3 h-3" /> Ask CERA Help
                    </OutlineButton>
                    <OutlineButton
                      glow
                      onClick={() => onOpenTaskTools(selectedTask)}
                      className="text-[11px] px-2.5 py-1"
                    >
                      Connected Tools
                    </OutlineButton>
                  </div>
                </div>

                {/* Submission Stepper (V05) */}
                <div className="grid grid-cols-4 gap-1.5 text-center text-[10px]">
                  {[
                    { id: "work_in_progress", label: "1. In Progress" },
                    { id: "internal_review", label: "2. Internal Review" },
                    { id: "sent_to_client", label: "3. Client Review" },
                    { id: "approved", label: "4. Approved" },
                  ].map((st) => {
                    const active = selectedTask.submissionStage === st.id;
                    return (
                      <div
                        key={st.id}
                        className={`rounded-xl border py-1.5 px-1 font-semibold ${
                          active
                            ? "border-[#FF6B00] bg-[#FF6B00]/16 text-[var(--cera-orange-text)]"
                            : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)] text-[var(--cera-text-muted)]"
                        }`}
                      >
                        {st.label}
                      </div>
                    );
                  })}
                </div>

                {/* Deliverables Checklist */}
                {(selectedTask.deliverablesJson || []).length > 0 && (
                  <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-1.5">
                    <p className="text-[11px] font-bold">
                      Deliverables Checklist (
                      {selectedTask.deliverablesJson.filter((d) => d.done).length}/
                      {selectedTask.deliverablesJson.length})
                    </p>
                    {selectedTask.deliverablesJson.map((d) => {
                      const isChecked =
                        d.id in optimisticDeliverable ? optimisticDeliverable[d.id] : d.done;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => toggleTaskDeliverable(selectedTask, d.id)}
                          className="group w-full flex items-center gap-2.5 text-left text-xs py-1.5 cursor-pointer"
                        >
                          <CheckCircleToggle checked={isChecked} />
                          <span
                            className={`transition-colors ${
                              isChecked
                                ? "line-through text-[var(--cera-text-muted)]"
                                : "text-[var(--cera-text)] group-hover:text-[var(--cera-orange-text)]"
                            }`}
                          >
                            {d.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Upload Concept Board / Advance Approval */}
                <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-2">
                  <p className="text-[11px] font-bold">Submit Concept Board / Update Approval Stage</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      value={subTitle}
                      onChange={(e) => setSubTitle(e.target.value)}
                      placeholder="Concept / Deliverable Title (e.g. Concept D)"
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-1.5 text-xs outline-none"
                    />
                    <FileUploadButton
                      label="Attach Concept Image / Deck (R2)"
                      accept="image/*,.pdf"
                      bucketType="public"
                      category="concept-boards"
                      contextType={data.activeContext.type}
                      businessId={data.activeContext.businessId}
                      onUploaded={(up) => {
                        if (up.publicUrl) setSubImageUrl(up.publicUrl);
                        onToast(`Uploaded ${up.fileName}`);
                      }}
                    />
                  </div>
                  <input
                    value={subComment}
                    onChange={(e) => setSubComment(e.target.value)}
                    placeholder="Submission note for Internal Reviewer or Client..."
                    className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-1.5 text-xs outline-none"
                  />
                  <div className="flex gap-2 flex-wrap">
                    <OutlineButton
                      disabled={busy}
                      onClick={() => submitConceptStage("internal_review")}
                      className="text-[11px] px-3 py-1.5"
                    >
                      Submit Internal Review
                    </OutlineButton>
                    <OrangeButton
                      loading={busy}
                      onClick={() => submitConceptStage("sent_to_client")}
                      className="text-[11px] px-3 py-1.5"
                    >
                      <Send className="w-3 h-3" /> Send for Client Approval →
                    </OrangeButton>
                  </div>
                </div>
              </GlowCard>

              {/* Submission History & Uploaded Concept Boards */}
              {activeProject.submissions.length > 0 && (
                <GlowCard className="p-4 space-y-2.5">
                  <p className="text-xs font-bold">
                    Uploaded Concept Boards &amp; Audit Trail ({activeProject.submissions.length})
                  </p>
                  {activeProject.submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold">{sub.title}</p>
                        <StatusBadge
                          label={sub.stage.replace(/_/g, " ")}
                          tone={sub.stage === "client_approved" ? "green" : "amber"}
                        />
                      </div>
                      <p className="text-[11px] text-[var(--cera-text-muted)]">{sub.comment}</p>
                      {sub.conceptBoardsJson.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 pt-1">
                          {sub.conceptBoardsJson.map((cb) => (
                            <div
                              key={cb.id}
                              className="rounded-lg overflow-hidden border border-[var(--cera-border)] bg-black/30"
                            >
                              <img
                                src={cb.imageUrl}
                                alt={cb.label}
                                className="w-full h-16 object-cover"
                              />
                              <p className="text-[10px] font-semibold p-1.5 truncate">{cb.label}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </GlowCard>
              )}
            </>
          )}
        </div>
      )}

      {/* 4. EXPLORE VENDOR SOURCING, QUOTES COMPARISON & WORK ORDER (V06) */}
      {stageTab === "sourcing" && (
        <div className="space-y-3">
          <GlowCard className="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  External Vendor Sourcing (Bridged with Explore)
                </p>
                <p className="text-[11px] text-[var(--cera-text-muted)]">
                  Create sourcing RFQs, shortlist verified vendors on Explore, compare quotes side-by-side, and issue Work Orders.
                </p>
              </div>
              <Link href="/explore">
                <OutlineButton glow className="text-[11px] px-3 py-1.5">
                  Browse Explore Vendors ↗
                </OutlineButton>
              </Link>
            </div>
            <div className="flex gap-2 flex-wrap">
              <input
                value={rfqTitle}
                onChange={(e) => setRfqTitle(e.target.value)}
                placeholder="Sourcing brief title (e.g. LED Wall & Stage Fabrication)"
                className="flex-1 min-w-[200px] rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
              />
              <input
                value={rfqSpecs}
                onChange={(e) => setRfqSpecs(e.target.value)}
                placeholder="Requirements (comma separated)"
                className="flex-1 min-w-[180px] rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
              />
              <OrangeButton
                disabled={busy}
                onClick={async () => {
                  if (!rfqTitle.trim()) return;
                  await fetch("/api/v1/projects", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "create_rfq",
                      projectId: activeProject?.id || null,
                      title: rfqTitle.trim(),
                      clientLabel: activeProject?.clientName || "Project Sourcing",
                      requirementsJson: rfqSpecs.split(",").map((s) => s.trim()).filter(Boolean),
                      venue: activeProject?.location || "India",
                      eventDates: activeProject?.timelineLabel || "Upcoming",
                    }),
                  });
                  setRfqTitle("");
                  await onRefresh();
                  onToast("Sourcing RFQ created!");
                }}
                className="text-xs px-3.5 py-2"
              >
                + Create RFQ
              </OrangeButton>
            </div>
          </GlowCard>

          {rfqs.map((rfq) => (
            <GlowCard key={rfq.id} glow className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold">{rfq.title}</p>
                    <StatusBadge
                      label={rfq.status}
                      tone={rfq.status === "awarded" ? "green" : "amber"}
                    />
                  </div>
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    {rfq.clientLabel} • {rfq.venue} • {rfq.eventDates}
                  </p>
                </div>
                <OutlineButton
                  glow
                  onClick={() => setQuoteModalRfqId(rfq.id)}
                  className="text-xs px-3 py-1.5"
                >
                  + Add Vendor Quote
                </OutlineButton>
              </div>

              {rfq.quotations.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {rfq.quotations.map((q) => (
                    <div
                      key={q.id}
                      className={`rounded-xl border p-3 space-y-1.5 text-xs ${
                        q.isSelected
                          ? "border-emerald-500/60 bg-emerald-500/10"
                          : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <p className="font-bold truncate">{q.vendorName}</p>
                        {q.isSelected && <StatusBadge label="Selected" tone="green" />}
                      </div>
                      <p className="text-base font-extrabold text-[var(--cera-orange-text)]">
                        {q.totalQuoteLabel}
                      </p>
                      <p className="text-[11px] text-[var(--cera-text-muted)]">
                        Scope: {q.scopeCoverage}
                      </p>
                      <p className="text-[11px] text-[var(--cera-text-muted)]">
                        Timeline: {q.deliveryTimeline} • {q.commercialTerms}
                      </p>
                      {!q.isSelected && (
                        <OrangeButton
                          disabled={busy}
                          onClick={async () => {
                            await fetch("/api/v1/projects", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "issue_work_order",
                                rfqId: rfq.id,
                                projectId: rfq.projectId || activeProject?.id || null,
                                quotationId: q.id,
                                vendorName: q.vendorName,
                                scopeSummary: q.scopeCoverage,
                                amountLabel: q.totalQuoteLabel,
                                deliveryDeadline: q.deliveryTimeline,
                              }),
                            });
                            await onRefresh();
                            onToast(`Issued Work Order to ${q.vendorName}`);
                          }}
                          className="w-full py-1.5 text-[11px] mt-1"
                        >
                          Issue Work Order →
                        </OrangeButton>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {rfq.workOrders.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[var(--cera-border)]">
                  <p className="text-[11px] font-bold text-emerald-400">
                    Issued Work Orders ({rfq.workOrders.length})
                  </p>
                  {rfq.workOrders.map((wo) => (
                    <div
                      key={wo.id}
                      className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-bold">
                          {wo.orderNumber} — {wo.vendorName}
                        </p>
                        <p className="text-[11px] text-[var(--cera-text-muted)]">
                          {wo.scopeSummary} • {wo.amountLabel} ({wo.status.replace(/_/g, " ")})
                        </p>
                      </div>
                      <StatusBadge label={wo.deliveryDeadline} tone="green" />
                    </div>
                  ))}
                </div>
              )}
            </GlowCard>
          ))}
        </div>
      )}

      {/* 5. CLIENT & VENDOR ROLE-BASED PORTALS (V07) */}
      {stageTab === "portals" && (
        <div className="space-y-3">
          {!activeProject ? (
            <GlowCard className="p-6 text-center text-xs text-[var(--cera-text-muted)]">
              Create or load a project to generate isolated Client &amp; Vendor Portal links.
            </GlowCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <GlowCard glow className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">Client Collaboration Portal</p>
                  <StatusBadge label="Client Approver Only" tone="orange" />
                </div>
                <p className="text-xs text-[var(--cera-text-muted)]">
                  Client sees deliverables, concept approvals &amp; live updates for{" "}
                  <strong>{activeProject.clientName}</strong> — internal margins and vendor quotes are never exposed.
                </p>
                <div className="flex gap-2">
                  <Link
                    href={`/portal/client/${activeProject.clientPortalToken}`}
                    target="_blank"
                    className="flex-1"
                  >
                    <OrangeButton className="w-full text-xs py-2">
                      Open Client View <ExternalLink className="w-3.5 h-3.5" />
                    </OrangeButton>
                  </Link>
                  <OutlineButton
                    onClick={() => {
                      const url = `${window.location.origin}/portal/client/${activeProject.clientPortalToken}`;
                      navigator.clipboard?.writeText(url);
                      onToast("Copied Client Portal link");
                    }}
                    className="text-xs px-3 py-2"
                  >
                    Copy Link
                  </OutlineButton>
                </div>
              </GlowCard>

              <GlowCard className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">Vendor Execution Portal</p>
                  <StatusBadge label="Vendor Partner View" tone="green" />
                </div>
                <p className="text-xs text-[var(--cera-text-muted)]">
                  Vendor sees ONLY assigned Work Orders, specs, delivery timeline, and proof upload dropzone.
                </p>
                <div className="flex gap-2">
                  <Link
                    href={`/portal/vendor/${activeProject.vendorPortalToken}`}
                    target="_blank"
                    className="flex-1"
                  >
                    <OutlineButton glow className="w-full text-xs py-2">
                      Open Vendor View <ExternalLink className="w-3.5 h-3.5" />
                    </OutlineButton>
                  </Link>
                  <OutlineButton
                    onClick={() => {
                      const url = `${window.location.origin}/portal/vendor/${activeProject.vendorPortalToken}`;
                      navigator.clipboard?.writeText(url);
                      onToast("Copied Vendor Portal link");
                    }}
                    className="text-xs px-3 py-2"
                  >
                    Copy Link
                  </OutlineButton>
                </div>
              </GlowCard>
            </div>
          )}
        </div>
      )}

      {/* 6. LIVE EVENT OPERATIONS & CERA INCIDENT ASSIST (V08) */}
      {stageTab === "live_ops" && (
        <div className="space-y-3">
          {!activeProject ? (
            <GlowCard className="p-6 text-center text-xs text-[var(--cera-text-muted)]">
              Create or load a project to run Live On-Ground Execution &amp; CERA Incident Assist.
            </GlowCard>
          ) : (
            <>
              <GlowCard glow className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <StatusBadge label="Live On-Ground Operations" tone="green" />
                    <h3 className="text-sm font-bold mt-1">{activeProject.name}</h3>
                  </div>
                  <StatusBadge
                    label={`${projectTasks.filter((t) => t.isUrgent && t.status !== "completed").length} Urgent`}
                    tone="red"
                  />
                </div>

                {/* CERA Incident Assist (V08) */}
                <div className="rounded-xl border border-[#FF6B00]/45 bg-[#FF6B00]/10 p-3 space-y-2">
                  <p className="text-xs font-bold flex items-center gap-1.5 text-[var(--cera-orange-text)]">
                    <AlertTriangle className="w-3.5 h-3.5" /> CERA Live Incident Assist
                  </p>
                  <div className="flex gap-2">
                    <input
                      value={incidentInput}
                      onChange={(e) => setIncidentInput(e.target.value)}
                      placeholder="e.g. Audio vendor setup delayed by 45 mins, need stage adjustment..."
                      className="flex-1 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
                    />
                    <OrangeButton
                      loading={busy}
                      onClick={askIncidentAssist}
                      className="px-3.5 py-2 text-xs"
                    >
                      Get Plan
                    </OrangeButton>
                  </div>
                  {incidentAiResult && (
                    <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-surface)] p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-bold text-[var(--cera-orange-text)]">
                          Incident Recovery Plan
                        </span>
                        <CeraAiGeneratedBadge label="Generated by CERA AI" />
                      </div>
                      {(incidentAiResult.recommendations || []).map((rec, i) => (
                        <p key={i}>
                          <strong>{i + 1}. {rec.title}:</strong> {rec.detail}
                        </p>
                      ))}
                      {incidentAiResult.clientUpdateMessage && (
                        <p className="text-[11px] text-emerald-300">
                          Draft Client Update: &quot;{incidentAiResult.clientUpdateMessage}&quot;
                        </p>
                      )}
                      <OrangeButton
                        loading={busy}
                        onClick={publishIncidentAndClientUpdate}
                        className="w-full py-2 text-xs"
                      >
                        Send Client Update &amp; Create Urgent Ops Task →
                      </OrangeButton>
                    </div>
                  )}
                </div>

                {/* Timed Checklist */}
                <div className="space-y-1.5">
                  <p className="text-xs font-bold">On-Ground Execution Checklist</p>
                  {projectTasks.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{t.title}</p>
                        <p className="text-[10px] text-[var(--cera-text-muted)]">
                          {t.scheduledTime || t.deadline} • {t.assignedToName}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {t.isUrgent && <StatusBadge label="Urgent" tone="red" />}
                        <StatusBadge
                          label={t.status === "completed" ? "Done" : "In Progress"}
                          tone={t.status === "completed" ? "green" : "amber"}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Client Update Feed */}
                {activeProject.liveOpsUpdatesJson.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[var(--cera-border)]">
                    <p className="text-[11px] font-bold text-emerald-400">
                      Live Updates Shared with Client
                    </p>
                    {activeProject.liveOpsUpdatesJson.map((u) => (
                      <div
                        key={u.id}
                        className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-2.5 text-xs"
                      >
                        <p>{u.message}</p>
                        <p className="text-[10px] text-[var(--cera-text-muted)] mt-0.5">
                          {u.timestamp}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </GlowCard>
            </>
          )}
        </div>
      )}

      {/* 7. CLOSURE, POST-EVENT REVIEW & CERA MASTER INSIGHTS (V10) */}
      {stageTab === "closure" && (
        <div className="space-y-3">
          {!activeProject ? (
            <GlowCard className="p-6 text-center text-xs text-[var(--cera-text-muted)]">
              Create or load a project to run Project Closure &amp; CERA Master Insights.
            </GlowCard>
          ) : (
            <GlowCard glow className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[var(--cera-orange-text)]" />
                    Project Closure &amp; CERA Master Insights
                  </p>
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    Close deliverables &amp; store reusable lessons directly into Business CERA Memory.
                  </p>
                </div>
                <StatusBadge
                  label={
                    activeProject.closure?.clientSignOffStatus === "signed_off"
                      ? "Project Complete ✓"
                      : "Pending Closure"
                  }
                  tone={
                    activeProject.closure?.clientSignOffStatus === "signed_off"
                      ? "green"
                      : "amber"
                  }
                />
              </div>

              {activeProject.closure && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-1.5">
                    <p className="font-bold text-emerald-400">
                      <ClipboardCheck className="w-3.5 h-3.5 inline mr-1" />
                      Outcomes &amp; What Went Well
                    </p>
                    {activeProject.closure.outcomesJson.map((o, i) => (
                      <p key={i} className="text-[11px] text-[var(--cera-text-muted)]">
                        • {o}
                      </p>
                    ))}
                    {activeProject.closure.wentWellJson.map((w, i) => (
                      <p key={i} className="text-[11px] text-emerald-300">
                        ✓ {w}
                      </p>
                    ))}
                  </div>

                  <div className="rounded-xl border border-[#FF6B00]/35 bg-[#FF6B00]/8 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="font-bold text-[var(--cera-orange-text)]">
                        CERA Master Recommendations &amp; Workflow Updates
                      </p>
                      <CeraAiGeneratedBadge label="Generated by CERA AI" />
                    </div>
                    {activeProject.closure.recommendationsJson.map((r, i) => (
                      <p key={i} className="text-[11px]">
                        • {r}
                      </p>
                    ))}
                    {activeProject.closure.workflowUpdatesJson.map((u, i) => (
                      <p key={i} className="text-[11px] text-amber-300">
                        ★ {u}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              <textarea
                rows={2}
                value={closureNotes}
                onChange={(e) => setClosureNotes(e.target.value)}
                placeholder="Optional outcomes / lessons notes for CERA AI Insights synthesis..."
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
              />

              <OrangeButton
                loading={busy}
                onClick={generateClosureAndSave}
                className="w-full py-2.5 text-xs"
              >
                <ShieldCheck className="w-4 h-4" /> Complete Closure &amp; Save to CERA Memory ✓
              </OrangeButton>
            </GlowCard>
          )}
        </div>
      )}

      {/* Modal: New Opportunity */}
      <ModalSheet
        open={oppModal}
        onClose={() => setOppModal(false)}
        title="Track New Opportunity (V01)"
      >
        <form onSubmit={createOpportunity} className="space-y-3">
          <input
            required
            value={oppClient}
            onChange={(e) => setOppClient(e.target.value)}
            placeholder="Client Name (e.g. IndianOil, Tata Motors)"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs outline-none"
          />
          <input
            required
            value={oppTitle}
            onChange={(e) => setOppTitle(e.target.value)}
            placeholder="Opportunity Title (e.g. Annual Leadership Conclave)"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={oppType}
              onChange={(e) => setOppType(e.target.value)}
              placeholder="Event / Project Type"
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
            />
            <input
              value={oppDate}
              onChange={(e) => setOppDate(e.target.value)}
              placeholder="Tentative Dates"
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
            />
          </div>
          <LocationAutocomplete
            value={oppLoc}
            onChange={setOppLoc}
            placeholder="City / Location"
            className="px-3.5"
          />
          <textarea
            rows={3}
            value={oppSummary}
            onChange={(e) => setOppSummary(e.target.value)}
            placeholder="Initial lead summary & key client goals..."
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs outline-none"
          />
          <OrangeButton type="submit" loading={busy} className="w-full">
            Save Opportunity →
          </OrangeButton>
        </form>
      </ModalSheet>

      {/* Modal: Requirement Intake with CERA Handler (V02) */}
      <ModalSheet
        open={Boolean(intakeOpp)}
        onClose={() => setIntakeOpp(null)}
        title={`Requirement Intake • ${intakeOpp?.clientName || ""}`}
        subtitle="Capture client calls, voice transcript, notes, and files for CERA Handler"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold">Call Recording / Live Voice Transcript</p>
            <OutlineButton
              onClick={() => setVoiceIntakeOpen((v) => !v)}
              className="text-[11px] px-2.5 py-1"
            >
              <Mic className="w-3 h-3" /> {voiceIntakeOpen ? "Hide Voice" : "Record Call / Voice"}
            </OutlineButton>
          </div>
          {voiceIntakeOpen && (
            <VoiceRecorderWidget
              title="Requirement Call Capture"
              subtitle="Speak or play back client requirements cleanly."
              onTranscriptChange={(txt) => setIntakeTranscript(txt)}
            />
          )}
          <textarea
            rows={3}
            value={intakeTranscript}
            onChange={(e) => setIntakeTranscript(e.target.value)}
            placeholder="Paste call transcript highlights or discussion notes..."
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
          />
          <textarea
            rows={2}
            value={intakeNotes}
            onChange={(e) => setIntakeNotes(e.target.value)}
            placeholder="Constraints, pax estimate, venue preferences..."
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
          />
          <FileUploadButton
            label="Attach Reference Brief / PDF / Images (R2)"
            accept="image/*,.pdf,.zip,.doc,.docx"
            bucketType="private"
            category="requirement-intake"
            contextType={data.activeContext.type}
            businessId={data.activeContext.businessId}
            onUploaded={(up) => setIntakeAttachments((p) => [...p, up.fileName])}
          />
          {intakeAttachments.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {intakeAttachments.map((a, i) => (
                <StatusBadge key={i} label={a} tone="orange" />
              ))}
            </div>
          )}
          <OrangeButton
            loading={busy}
            onClick={generateBriefFromIntake}
            className="w-full py-2.5 text-xs"
          >
            <Sparkles className="w-3.5 h-3.5" /> Generate Structured Brief (v1.0) →
          </OrangeButton>
        </div>
      </ModalSheet>

      {/* Modal: Add Vendor Quote */}
      <ModalSheet
        open={Boolean(quoteModalRfqId)}
        onClose={() => setQuoteModalRfqId(null)}
        title="Log Vendor Quotation for Comparison"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!quoteModalRfqId || !qVendor.trim()) return;
            await fetch("/api/v1/projects", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "add_quotation",
                rfqId: quoteModalRfqId,
                vendorName: qVendor,
                totalQuoteLabel: qPrice,
                totalQuoteNumeric: qNum,
                scopeCoverage: qScope,
                deliveryTimeline: qTimeline,
                commercialTerms: qTerms,
              }),
            });
            setQuoteModalRfqId(null);
            setQVendor("");
            await onRefresh();
            onToast("Vendor quote added to comparison");
          }}
          className="space-y-3"
        >
          <input
            required
            value={qVendor}
            onChange={(e) => setQVendor(e.target.value)}
            placeholder="Vendor Company Name"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={qPrice}
              onChange={(e) => setQPrice(e.target.value)}
              placeholder="Display Quote (e.g. ₹18,50,000)"
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
            />
            <input
              type="number"
              value={qNum}
              onChange={(e) => setQNum(Number(e.target.value) || 0)}
              placeholder="Numeric Amount"
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
            />
          </div>
          <input
            value={qScope}
            onChange={(e) => setQScope(e.target.value)}
            placeholder="Scope Coverage"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
          />
          <input
            value={qTimeline}
            onChange={(e) => setQTimeline(e.target.value)}
            placeholder="Delivery Timeline"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
          />
          <input
            value={qTerms}
            onChange={(e) => setQTerms(e.target.value)}
            placeholder="Commercial Terms"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs outline-none"
          />
          <OrangeButton type="submit" className="w-full">
            Add to Quotation Matrix
          </OrangeButton>
        </form>
      </ModalSheet>
    </div>
  );
}
