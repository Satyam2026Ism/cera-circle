import React from "react";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, workOrders, workProjects } from "@/db";
import { PortalClientView } from "@/components/work/PortalClientView";

export default async function VendorPortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const [project] = await db
    .select()
    .from(workProjects)
    .where(eq(workProjects.vendorPortalToken, token))
    .limit(1);

  if (!project) {
    notFound();
  }

  const orders = await db
    .select()
    .from(workOrders)
    .where(eq(workOrders.projectId, project.id));

  const payload = JSON.parse(
    JSON.stringify({
      role: "vendor" as const,
      token,
      project: {
        id: project.id,
        name: project.name,
        ownerName: project.ownerName,
        teamLabel: project.teamLabel,
        timelineLabel: project.timelineLabel,
        location: project.location,
      },
      workOrders: orders,
    })
  );

  return <PortalClientView payload={payload} />;
}
