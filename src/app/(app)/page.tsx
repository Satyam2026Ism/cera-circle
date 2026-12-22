"use client";

import { useWorkspace } from "@/components/shell/WorkspaceContext";
import { WorkTab } from "@/components/tabs/WorkTab";

export default function HomePage() {
  const { data, refresh } = useWorkspace();
  return <WorkTab data={data} onRefresh={refresh} />;
}
