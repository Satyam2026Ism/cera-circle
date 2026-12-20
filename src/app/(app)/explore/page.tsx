"use client";

import { useWorkspace } from "@/components/shell/WorkspaceContext";
import { ExploreTab } from "@/components/tabs/ExploreTab";

export default function ExplorePage() {
  const { data, refresh } = useWorkspace();
  return <ExploreTab data={data} onRefresh={refresh} />;
}
