"use client";

import { useWorkspace } from "@/components/shell/WorkspaceContext";
import { CircleTab } from "@/components/tabs/CircleTab";

export default function HomePage() {
  const { data, refresh } = useWorkspace();
  return <CircleTab data={data} onRefresh={refresh} />;
}
