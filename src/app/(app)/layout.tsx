import type { ReactNode } from "react";
import { requireAuthenticatedMePayload } from "@/lib/server-page";
import { WorkspaceProvider } from "@/components/shell/WorkspaceContext";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const data = await requireAuthenticatedMePayload();
  return <WorkspaceProvider initialData={data}>{children}</WorkspaceProvider>;
}
