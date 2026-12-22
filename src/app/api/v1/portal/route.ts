import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, taskSubmissions, workOrders, workProjects, workTasks } from "@/db";
import { newId } from "@/lib/utils";

const PortalActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("client_decision"),
    token: z.string().min(6),
    taskId: z.string().min(1),
    authorName: z.string().min(1).max(120),
    decision: z.enum(["client_approved", "changes_requested"]),
    comment: z.string().min(1).max(1000),
  }),
  z.object({
    action: z.literal("vendor_update"),
    token: z.string().min(6),
    workOrderId: z.string().min(1),
    progressNote: z.string().min(2).max(800),
    fileName: z.string().max(200).optional(),
    fileUrl: z.string().max(1000).optional(),
  }),
]);

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = PortalActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid portal action", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const d = parsed.data;

  if (d.action === "client_decision") {
    const [project] = await db
      .select()
      .from(workProjects)
      .where(eq(workProjects.clientPortalToken, d.token))
      .limit(1);
    if (!project) {
      return NextResponse.json({ error: "Invalid portal token" }, { status: 404 });
    }

    const [task] = await db
      .select()
      .from(workTasks)
      .where(and(eq(workTasks.id, d.taskId), eq(workTasks.projectId, project.id)))
      .limit(1);
    if (!task) {
      return NextResponse.json({ error: "Deliverable not found" }, { status: 404 });
    }

    await db.insert(taskSubmissions).values({
      id: newId("sub"),
      projectId: project.id,
      taskId: task.id,
      authorName: d.authorName.trim(),
      authorRole: "client",
      stage: d.decision,
      title:
        d.decision === "client_approved"
          ? `Approved by ${project.clientName || "Client"}`
          : `Change Request from ${project.clientName || "Client"}`,
      comment: d.comment.trim(),
    });

    await db
      .update(workTasks)
      .set({
        submissionStage: d.decision === "client_approved" ? "approved" : "changes_requested",
        approvalStatus: d.decision === "client_approved" ? "approved" : "rejected",
      })
      .where(eq(workTasks.id, task.id));

    return NextResponse.json({ ok: true });
  }

  const [project] = await db
    .select()
    .from(workProjects)
    .where(eq(workProjects.vendorPortalToken, d.token))
    .limit(1);
  if (!project) {
    return NextResponse.json({ error: "Invalid vendor token" }, { status: 404 });
  }

  const [wo] = await db
    .select()
    .from(workOrders)
    .where(and(eq(workOrders.id, d.workOrderId), eq(workOrders.projectId, project.id)))
    .limit(1);
  if (!wo) {
    return NextResponse.json({ error: "Work Order not found" }, { status: 404 });
  }

  const existingUploads = wo.vendorUploadsJson || [];
  const nextUploads =
    d.fileName && d.fileUrl
      ? [
          {
            id: `vup_${Date.now()}`,
            name: d.fileName,
            url: d.fileUrl,
            uploadedAt: new Date().toLocaleDateString("en-IN"),
          },
          ...existingUploads,
        ]
      : existingUploads;

  await db
    .update(workOrders)
    .set({
      vendorProgressNotes: d.progressNote.trim(),
      vendorUploadsJson: nextUploads,
      status: d.fileName ? "deliverables_uploaded" : "in_progress",
    })
    .where(eq(workOrders.id, wo.id));

  return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")?.trim();
  const role = req.nextUrl.searchParams.get("role")?.trim();
  if (!token || (role !== "client" && role !== "vendor")) {
    return NextResponse.json({ error: "Missing token or role" }, { status: 400 });
  }

  const [project] = await db
    .select()
    .from(workProjects)
    .where(
      role === "client"
        ? eq(workProjects.clientPortalToken, token)
        : eq(workProjects.vendorPortalToken, token)
    )
    .limit(1);

  if (!project) {
    return NextResponse.json({ error: "Portal not found" }, { status: 404 });
  }

  if (role === "client") {
    const [tasks, submissions] = await Promise.all([
      db.select().from(workTasks).where(eq(workTasks.projectId, project.id)),
      db
        .select()
        .from(taskSubmissions)
        .where(eq(taskSubmissions.projectId, project.id))
        .orderBy(desc(taskSubmissions.createdAt)),
    ]);

    return NextResponse.json({
      role: "client",
      project: {
        id: project.id,
        name: project.name,
        clientName: project.clientName,
        timelineLabel: project.timelineLabel,
        location: project.location,
        healthStatus: project.healthStatus,
        progressPercent: project.progressPercent,
        liveUpdates: (project.liveOpsUpdatesJson || []).filter((u) => u.visibleToClient),
      },
      deliverables: tasks.map((t) => ({
        id: t.id,
        title: t.title,
        workstream: t.workstream,
        submissionStage: t.submissionStage,
        approvalStatus: t.approvalStatus,
        deadline: t.deadline,
      })),
      submissions,
    });
  }

  const orders = await db
    .select()
    .from(workOrders)
    .where(eq(workOrders.projectId, project.id));

  return NextResponse.json({
    role: "vendor",
    project: {
      id: project.id,
      name: project.name,
      ownerName: project.ownerName,
      teamLabel: project.teamLabel,
      timelineLabel: project.timelineLabel,
      location: project.location,
    },
    workOrders: orders,
  });
}
