"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Briefcase,
  ChevronRight,
  FolderKanban,
  Layers,
  ListPlus,
  Play,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import {
  CeraAiGeneratedBadge,
  CheckCircleToggle,
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  StatusBadge,
  ToastBanner,
} from "@/components/ui/Primitives";
import { MePayload, WorkTaskRecord } from "@/types/cera";
import { WORK_DEMO_WORKSPACES } from "@/lib/constants";
import { TaskToolExecutorModal } from "@/components/integrations/TaskToolExecutorModal";
import { ProjectLifecycleSuite } from "@/components/work/ProjectLifecycleSuite";

export function WorkTab({
  data,
  onRefresh,
}: {
  data: MePayload;
  onRefresh: () => Promise<void>;
}) {
  const [view, setView] = useState<"overview" | "projects" | "demo_picker">("overview");
  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("view") === "projects") {
        setView("projects");
      }
    }
  }, []);
  const [selectedDemoId, setSelectedDemoId] = useState<string>("event_agency");
  const [taskModal, setTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskResult, setTaskResult] = useState("");
  const [taskProject, setTaskProject] = useState("Client Launch");
  const [taskDeadline, setTaskDeadline] = useState("Tomorrow");
  const [taskMethod, setTaskMethod] = useState<
    "do_myself" | "assign_team" | "use_tool" | "ask_cera" | "source_externally"
  >("do_myself");
  const [execTask, setExecTask] = useState<WorkTaskRecord | null>(null);
  const [aiPlanTask, setAiPlanTask] = useState<WorkTaskRecord | null>(null);
  const [aiPlanLoading, setAiPlanLoading] = useState(false);
  const [aiPlan, setAiPlan] = useState<{
    summary: string;
    checklist: string[];
    recommendedMode:
      | "do_myself"
      | "assign_team"
      | "use_tool"
      | "ask_cera"
      | "source_externally";
    recommendedToolHint: string;
    subtasks: Array<{
      title: string;
      expectedResult: string;
      executionMethod:
        | "do_myself"
        | "assign_team"
        | "use_tool"
        | "ask_cera"
        | "source_externally";
    }>;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [optimisticDone, setOptimisticDone] = useState<Record<string, boolean>>({});

  const demo =
    WORK_DEMO_WORKSPACES.find((w) => w.id === selectedDemoId) ||
    WORK_DEMO_WORKSPACES[0];

  const activeBiz = data.businesses.find(
    (b) => b.id === data.activeContext.businessId
  );

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/v1/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_task",
        title: taskTitle,
        expectedResult: taskResult,
        projectName: taskProject,
        deadline: taskDeadline,
        executionMethod: taskMethod,
      }),
    });
    if (res.ok) {
      setTaskModal(false);
      setTaskTitle("");
      setTaskResult("");
      await onRefresh();
      setToast("Task added with 1 accountable owner");
    }
  }

  async function switchMethod(
    taskId: string,
    method:
      | "do_myself"
      | "assign_team"
      | "use_tool"
      | "ask_cera"
      | "source_externally"
  ) {
    await fetch("/api/v1/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_task",
        id: taskId,
        executionMethod: method,
      }),
    });
    await onRefresh();
    setToast("Execution method switched (task ID & history preserved)");
  }

  async function toggleDone(taskId: string, isDone: boolean) {
    const nextDone = !isDone;
    setOptimisticDone((prev) => ({ ...prev, [taskId]: nextDone }));
    try {
      await fetch("/api/v1/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_task",
          id: taskId,
          status: isDone ? "today" : "completed",
        }),
      });
      await onRefresh();
    } finally {
      setOptimisticDone((prev) => {
        const copy = { ...prev };
        delete copy[taskId];
        return copy;
      });
    }
  }

  async function handleOpenAiPlan(task: WorkTaskRecord) {
    setAiPlanTask(task);
    setAiPlan(null);
    setAiPlanLoading(true);
    try {
      const res = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "plan_task", taskId: task.id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.result) {
        setToast(json.error || "Could not generate task plan");
        setAiPlanTask(null);
        return;
      }
      setAiPlan(json.result);
      await onRefresh();
    } finally {
      setAiPlanLoading(false);
    }
  }

  async function handleAddAiSubtasks() {
    if (!aiPlanTask || !aiPlan?.subtasks.length) return;
    const res = await fetch("/api/v1/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_tasks_batch",
        tasks: aiPlan.subtasks.map((s) => ({
          title: s.title,
          expectedResult: s.expectedResult,
          projectName: aiPlanTask.projectName,
          deadline: aiPlanTask.deadline || "Soon",
          executionMethod: s.executionMethod,
        })),
      }),
    });
    if (res.ok) {
      await onRefresh();
      setAiPlanTask(null);
      setToast(`Added ${aiPlan.subtasks.length} subtask(s) to ${aiPlanTask.projectName}`);
    }
  }

  if (view === "demo_picker") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Explore Work Demo</h1>
            <p className="text-xs text-[var(--cera-text-muted)]">
              Try a sample workspace and interact with it before creating your own.
            </p>
          </div>
          <OutlineButton
            onClick={() => setView("overview")}
            className="text-xs px-3 py-1.5"
          >
            Back
          </OutlineButton>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {WORK_DEMO_WORKSPACES.map((w) => (
            <GlowCard
              key={w.id}
              glow={selectedDemoId === w.id}
              onClick={() => {
                setSelectedDemoId(w.id);
                setView("overview");
              }}
              className="p-4 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-bold">{w.title}</p>
                <p className="text-xs text-[var(--cera-text-muted)] mt-0.5">
                  {w.subtitle}
                </p>
                <p className="text-[11px] text-[var(--cera-orange-text)] mt-1.5">
                  {w.projects} Projects • {w.tasks} Tasks • {w.members} Team
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--cera-orange-text)] shrink-0" />
            </GlowCard>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Work Overview Header (Matches Batch 08) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">Work Overview</h1>
          <p className="text-xs text-[var(--cera-text-muted)]">
            {activeBiz
              ? `${activeBiz.name} • Live Workspace`
              : `${demo.title} (Demo Preview + Your Tasks)`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OutlineButton
            glow
            onClick={() =>
              setView(view === "projects" ? "overview" : "projects")
            }
            className="px-3 py-1.5 text-xs"
          >
            <FolderKanban className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />{" "}
            {view === "projects"
              ? "Work Summary"
              : `Projects (${data.workspace.projects?.length || 0})`}
          </OutlineButton>
          <OutlineButton
            onClick={() => setView("demo_picker")}
            className="px-3 py-1.5 text-xs"
          >
            <Play className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" /> Demo
          </OutlineButton>
          <OrangeButton
            onClick={() => setTaskModal(true)}
            className="px-3.5 py-1.5 text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Create
          </OrangeButton>
        </div>
      </div>

      {view === "projects" && (
        <ProjectLifecycleSuite
          data={data}
          onRefresh={onRefresh}
          onOpenTaskTools={(t) => setExecTask(t)}
          onOpenTaskAi={(t) => handleOpenAiPlan(t)}
          onToast={(msg) => setToast(msg)}
        />
      )}

      {view === "overview" && (
        <>

      {/* Dashboard Widgets Grid (Batch 08) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <GlowCard glow className="p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" /> Attention
            </span>
          </div>
          <p className="text-2xl font-extrabold tabular-nums">
            {data.workspace.tasks.filter((t) => t.status !== "completed").length ||
              demo.attention.overdue + demo.attention.dueToday}
          </p>
          <p className="text-[10px] text-[var(--cera-text-muted)]">
            Action items tracked
          </p>
        </GlowCard>

        <GlowCard className="p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <FolderKanban className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" /> Projects
            </span>
          </div>
          <p className="text-2xl font-extrabold tabular-nums">
            {demo.projects}
          </p>
          <p className="text-[10px] text-emerald-400">
            {demo.onTrackPct}% On Track (Demo)
          </p>
        </GlowCard>

        <GlowCard className="p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" /> Team
            </span>
          </div>
          <p className="text-2xl font-extrabold tabular-nums">
            {activeBiz ? activeBiz.members.length : demo.members}
          </p>
          <p className="text-[10px] text-[var(--cera-text-muted)]">
            Active members
          </p>
        </GlowCard>

        <GlowCard className="p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" /> Finance
            </span>
          </div>
          <p className="text-xl font-extrabold tabular-nums">{demo.finance}</p>
          <p className="text-[10px] text-emerald-400">{demo.delta} sample trend</p>
        </GlowCard>
      </div>

      {/* My Real Persisted Tasks (CC-14 Task Manager with 5 execution methods!) */}
      <GlowCard className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold">My Tasks (5 Execution Modes)</p>
            <p className="text-[11px] text-[var(--cera-text-muted)]">
              Switch execution method anytime without losing task ID or history.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTaskModal(true)}
            className="text-xs font-semibold text-[var(--cera-orange-text)] cursor-pointer"
          >
            + Add Task
          </button>
        </div>

        {data.workspace.tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--cera-border)] p-5 text-center space-y-2">
            <Briefcase className="w-6 h-6 text-[var(--cera-orange-text)] mx-auto" />
            <p className="text-xs font-semibold">No live tasks in this context</p>
            <p className="text-[11px] text-[var(--cera-text-muted)]">
              Create a quick task without needing a full project, or start a
              guided brief in CERA.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {data.workspace.tasks.map((t) => {
              const done =
                t.id in optimisticDone
                  ? optimisticDone[t.id]
                  : t.status === "completed";
              const taskReceipts = data.integrations.executionLogs.filter(
                (l) => l.taskId === t.id
              );
              const isToolMode =
                t.executionMethod === "use_tool" ||
                t.executionMethod === "source_externally";
              return (
                <div
                  key={t.id}
                  className={`rounded-xl border p-3 space-y-2 transition-colors duration-200 ${
                    done
                      ? "border-emerald-500/35 bg-emerald-500/[0.04]"
                      : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleDone(t.id, done)}
                      className="group flex items-start gap-2.5 text-left cursor-pointer"
                      aria-label={done ? `Mark ${t.title} incomplete` : `Complete ${t.title}`}
                    >
                      <CheckCircleToggle checked={done} className="mt-0.5" />
                      <div>
                        <p
                          className={`text-xs font-bold ${
                            done
                              ? "line-through text-[var(--cera-text-subtle)]"
                              : "text-[var(--cera-text)]"
                          }`}
                        >
                          {t.title}
                        </p>
                        <p className="text-[11px] text-[var(--cera-text-muted)]">
                          {t.projectName}
                          {t.expectedResult ? ` • Done when: ${t.expectedResult}` : ""}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                      {t.approvalStatus === "pending_approval" && (
                        <StatusBadge label="Pending Approval" tone="amber" />
                      )}
                      {t.approvalStatus === "approved" && (
                        <StatusBadge label="Approved" tone="green" />
                      )}
                      <StatusBadge
                        label={t.deadline || t.status}
                        tone={done ? "green" : "orange"}
                      />
                    </div>
                  </div>

                  {/* Execution Receipt Badges */}
                  {taskReceipts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {taskReceipts.slice(0, 3).map((rec) => {
                        const r = rec.receipt as {
                          threadId?: string;
                          channelName?: string;
                          voucherRef?: string;
                          url?: string;
                          downloadPath?: string;
                          mode?: string;
                        };
                        const label =
                          rec.status !== "success"
                            ? `${rec.providerKey.toUpperCase()} Failed`
                            : r.threadId
                            ? `Gmail · #${r.threadId.slice(0, 8)}`
                            : r.channelName
                            ? `Slack · #${r.channelName}`
                            : r.voucherRef
                            ? `Tally · ${r.voucherRef}`
                            : r.url
                            ? "YouTube · Live"
                            : r.mode === "manual_fallback"
                            ? "Manual Proof"
                            : `${rec.providerKey.toUpperCase()} Done`;
                        return (
                          <button
                            key={rec.id}
                            type="button"
                            onClick={() => setExecTask(t)}
                            className="cursor-pointer"
                          >
                            <StatusBadge
                              label={label}
                              tone={rec.status === "success" ? "green" : "red"}
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--cera-border)]/50 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[var(--cera-text-muted)]">
                        Execution mode:
                      </span>
                      <select
                        value={t.executionMethod}
                        onChange={(e) =>
                          switchMethod(
                            t.id,
                            e.target.value as typeof taskMethod
                          )
                        }
                        className="rounded-lg border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-2 py-1 text-[11px] text-[var(--cera-orange-text)] outline-none"
                      >
                        <option value="do_myself">Do It Myself</option>
                        <option value="assign_team">Assign to Team</option>
                        <option value="use_tool">Use a Tool</option>
                        <option value="ask_cera">Ask CERA</option>
                        <option value="source_externally">Source Externally</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleOpenAiPlan(t)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 border transition-colors ${
                          t.executionMethod === "ask_cera"
                            ? "cera-btn-orange border-[#FF8C24] text-white"
                            : "border-[var(--cera-border)] bg-[var(--cera-surface)] text-[var(--cera-orange-text)] hover:border-[#FF6B00]/60"
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        Ask CERA AI
                      </button>
                      <button
                        type="button"
                        onClick={() => setExecTask(t)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 border transition-colors ${
                          isToolMode
                            ? "cera-btn-orange border-[#FF8C24] text-white"
                            : "border-[var(--cera-border)] bg-[var(--cera-surface)] text-[var(--cera-orange-text)] hover:border-[#FF6B00]/60"
                        }`}
                      >
                        <Play className="w-3 h-3" />
                        {isToolMode ? "Run Tool / Attach" : "Tools & Receipts"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GlowCard>

      {/* CTA to Business Workspace Setup in ME */}
      <GlowCard className="p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold">Configure Business Workspace</p>
          <p className="text-[11px] text-[var(--cera-text-muted)]">
            Set up your company identity, departments & team permissions in Me.
          </p>
        </div>
        <Link href="/me?section=business&screen=create">
          <OrangeButton className="px-4 py-2 text-xs">
            Create Workspace →
          </OrangeButton>
        </Link>
      </GlowCard>
      </>
      )}

      <ModalSheet
        open={taskModal}
        onClose={() => setTaskModal(false)}
        title="Create Accountable Task"
      >
        <form onSubmit={createTask} className="space-y-3">
          <input
            required
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="Task Title (e.g. Lock stage LED screen quote)"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
          />
          <input
            value={taskResult}
            onChange={(e) => setTaskResult(e.target.value)}
            placeholder="Expected Result (what 'done' looks like)"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={taskProject}
              onChange={(e) => setTaskProject(e.target.value)}
              placeholder="Project (optional)"
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <input
              value={taskDeadline}
              onChange={(e) => setTaskDeadline(e.target.value)}
              placeholder="Deadline (e.g. Friday 5 PM)"
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
          </div>
          <select
            value={taskMethod}
            onChange={(e) =>
              setTaskMethod(e.target.value as typeof taskMethod)
            }
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
          >
            <option value="do_myself">Do It Myself</option>
            <option value="assign_team">Assign to Team</option>
            <option value="use_tool">Use a Tool</option>
            <option value="ask_cera">Ask CERA</option>
            <option value="source_externally">Source Externally</option>
          </select>
          <OrangeButton type="submit" className="w-full">
            Save Task
          </OrangeButton>
        </form>
      </ModalSheet>

      <TaskToolExecutorModal
        open={Boolean(execTask)}
        task={
          execTask
            ? data.workspace.tasks.find((x) => x.id === execTask.id) || execTask
            : null
        }
        data={data}
        onClose={() => setExecTask(null)}
        onRefresh={onRefresh}
        onToast={(msg) => setToast(msg)}
      />

      <ModalSheet
        open={Boolean(aiPlanTask)}
        onClose={() => setAiPlanTask(null)}
        title={aiPlanTask ? `CERA AI Plan • ${aiPlanTask.title}` : "CERA AI Plan"}
        subtitle="Powered by Gemini • Creates suggested subtasks only when you confirm (6 credits)"
      >
        {aiPlanLoading ? (
          <div className="py-8 text-center text-xs text-[var(--cera-text-muted)]">
            Generating execution plan with Gemini...
          </div>
        ) : aiPlan ? (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <CeraAiGeneratedBadge label="Generated by CERA AI" />
            </div>
            <p className="text-[var(--cera-text)] leading-relaxed">{aiPlan.summary}</p>

            <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-1.5">
              <p className="font-bold text-[11px] text-[var(--cera-orange-text)]">
                Recommended Mode: {aiPlan.recommendedMode.replace(/_/g, " ")}
              </p>
              {aiPlan.recommendedToolHint && (
                <p className="text-[11px] text-[var(--cera-text-muted)]">
                  {aiPlan.recommendedToolHint}
                </p>
              )}
              <ul className="list-disc list-inside space-y-1 pt-1 text-[11px] text-[var(--cera-text)]">
                {aiPlan.checklist.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>

            {aiPlan.subtasks.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold">
                  Suggested Subtasks ({aiPlan.subtasks.length})
                </p>
                {aiPlan.subtasks.map((s, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{s.title}</p>
                      <p className="text-[10px] text-[var(--cera-text-muted)] truncate">
                        Done: {s.expectedResult}
                      </p>
                    </div>
                    <StatusBadge
                      label={s.executionMethod.replace(/_/g, " ")}
                      tone="orange"
                    />
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <OutlineButton
                    onClick={async () => {
                      if (!aiPlanTask) return;
                      await switchMethod(aiPlanTask.id, aiPlan.recommendedMode);
                      setAiPlanTask(null);
                    }}
                    className="flex-1 text-xs"
                  >
                    Use Recommended Mode
                  </OutlineButton>
                  <OrangeButton
                    onClick={handleAddAiSubtasks}
                    className="flex-1 text-xs"
                  >
                    <ListPlus className="w-3.5 h-3.5" /> Add Subtasks
                  </OrangeButton>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </ModalSheet>

      <ToastBanner message={toast} onClear={() => setToast(null)} />
    </div>
  );
}
