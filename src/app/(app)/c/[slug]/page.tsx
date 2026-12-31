import React from "react";
import { notFound } from "next/navigation";
import { requireAuthenticatedMePayload } from "@/lib/server-page";
import { loadCommunitySpacePayload } from "@/lib/community-space-loader";
import { CommunitySpaceClient } from "@/components/community/CommunitySpaceClient";

export const dynamic = "force-dynamic";

export default async function CommunitySpacePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ invite?: string; token?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const me = await requireAuthenticatedMePayload();

  const space = await loadCommunitySpacePayload({
    slug,
    userId: me.user.id,
    inviteCode: sp.invite || null,
  });

  if (!space) {
    notFound();
  }

  return (
    <CommunitySpaceClient
      initialSpace={space}
      me={me}
      inviteCodeParam={sp.invite || null}
      emailTokenParam={sp.token || null}
    />
  );
}
