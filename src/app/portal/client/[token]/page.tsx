import React from "react";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, taskSubmissions, workProjects, workTasks } from "@/db";
import { PortalClientView } from "@/components/work/PortalClientView";

export default async function ClientPortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const [project] = await db
    .select()
    .from(workProjects)
    .where(eq(workProjects.clientPortalToken, token))
    .limit(1);

  if (!project) {
    notFound();
  }

  const [tasks, submissions] = await Promise.all([
    db.select().from(workTasks).where(eq(workTasks.projectId, project.id)),
    db
      .select()
      .from(taskSubmissions)
      .where(eq(taskSubmissions.projectId, project.id))
      .orderBy(desc(taskSubmissions.createdAt)),
  ]);

  const payload = JSON.parse(
    JSON.stringify({
      role: "client" as const,
      token,
      project: {
        id: project.id,
        name: project.name,
        clientName: project.clientName,
        timelineLabel: project.timelineLabel,
        location: project.location,
        healthStatus: project.healthStatus,
        progressPercent: project.progressPercent,
        liveUpdates: (project.liveOpsUpdatesJson || []).filter(
          (u) => u.visibleToClient
        ),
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
    })
  );

  return <PortalClientView payload={payload} />;
}
