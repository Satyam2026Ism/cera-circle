"use client";

import { useWorkspace } from "@/components/shell/WorkspaceContext";
import { CeraTab } from "@/components/tabs/CeraTab";

export default function CeraPage() {
  const { data, refresh } = useWorkspace();
  return <CeraTab data={data} onRefresh={refresh} />;
}
