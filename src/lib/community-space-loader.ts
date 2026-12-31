import { and, desc, eq, inArray, or } from "drizzle-orm";
import {
  arenaChallenges,
  arenaEntries,
  circleComments,
  circleGroupInvites,
  circleGroupMembers,
  circleGroupResources,
  circleGroups,
  circleMeetupRsvps,
  circleMeetups,
  circleMessages,
  circlePolls,
  circlePosts,
  circleSosReplies,
  circleSosRequests,
  db,
  user,
  userProfiles,
  vendorQuotations,
  workProjects,
  workTasks,
} from "@/db";
import type { CircleGroupMemberItem, CommunitySpacePayload } from "@/types/cera";

export async function loadCommunitySpacePayload(params: {
  slug: string;
  userId: string;
  inviteCode?: string | null;
}): Promise<CommunitySpacePayload | null> {
  const { slug, userId, inviteCode } = params;

  const [group] = await db
    .select()
    .from(circleGroups)
    .where(eq(circleGroups.slug, slug))
    .limit(1);

  if (!group) return null;

  const memberRows = await db
    .select()
    .from(circleGroupMembers)
    .where(eq(circleGroupMembers.groupId, group.id));

  const myMem = memberRows.find((m) => m.userId === userId);
  const isOwner = group.hostUserId === userId || myMem?.role === "owner";
  const canManage = isOwner || (myMem?.role === "host" && myMem?.status === "joined");
  const isJoined = isOwner || myMem?.status === "joined";
  const inviteValid = Boolean(
    inviteCode && group.inviteCode && inviteCode.trim() === group.inviteCode.trim()
  );
  const canViewContent = group.visibility === "public" || isJoined;

  const pendingCount = memberRows.filter((m) => m.status === "pending").length;

  const [resourceRows, messageRows] = await Promise.all([
    canViewContent
      ? db
          .select()
          .from(circleGroupResources)
          .where(eq(circleGroupResources.groupId, group.id))
          .orderBy(desc(circleGroupResources.createdAt))
      : Promise.resolve([]),
    db
      .select()
      .from(circleMessages)
      .where(or(eq(circleMessages.senderUserId, userId), eq(circleMessages.recipientUserId, userId)))
      .orderBy(desc(circleMessages.createdAt))
      .limit(80),
  ]);

  const groupRec = {
    id: group.id,
    name: group.name,
    slug: group.slug,
    industry: group.industry,
    city: group.city,
    visibility: group.visibility,
    description: group.description,
    hostName: group.hostName,
    hostUserId: group.hostUserId,
    hostAvatarUrl: group.hostAvatarUrl,
    coverUrl: group.coverUrl,
    memberCount: group.memberCount,
    ritualsJson: group.ritualsJson,
    rules: group.rules,
    subGroupsJson: group.subGroupsJson,
    approvalRequired: group.approvalRequired,
    discussionsEnabled: group.discussionsEnabled,
    resourcesEnabled: group.resourcesEnabled,
    accentColor: group.accentColor || "#FF6A00",
    inviteCode: canManage ? group.inviteCode || "" : "",
    inviteAutoApprove: group.inviteAutoApprove ?? true,
    isAiDrafted: group.isAiDrafted,
    isSampleDemo: group.isSampleDemo,
    myStatus: isOwner ? ("joined" as const) : myMem ? (myMem.status as "joined" | "pending") : null,
    myRole: isOwner ? "owner" : myMem ? myMem.role : null,
    pendingCount: canManage ? pendingCount : 0,
    resources: resourceRows.map((r) => ({
      id: r.id,
      groupId: r.groupId,
      fileName: r.fileName,
      fileType: r.fileType,
      fileSize: r.fileSize,
      downloadUrl: r.downloadUrl,
      subGroup: r.subGroup,
      membersOnly: r.membersOnly,
      uploadedByName: r.uploadedByName,
      createdAt: r.createdAt.toISOString(),
    })),
    createdAt: group.createdAt.toISOString(),
  };

  // Build DM thread summary
  const threadMap = new Map<
    string,
    {
      peerUserId: string;
      peerName: string;
      peerAvatarUrl: string;
      lastMessage: string;
      lastMessageAt: string;
      unreadCount: number;
    }
  >();
  let unreadMessagesCount = 0;
  for (const m of messageRows) {
    const isIncoming = m.recipientUserId === userId;
    const peerUserId = isIncoming ? m.senderUserId : m.recipientUserId;
    const isUnread = isIncoming && !m.readAt;
    if (isUnread) unreadMessagesCount += 1;
    const existing = threadMap.get(peerUserId);
    if (!existing) {
      threadMap.set(peerUserId, {
        peerUserId,
        peerName: isIncoming ? m.senderName : m.recipientName,
        peerAvatarUrl: isIncoming ? m.senderAvatarUrl : "",
        lastMessage: m.content,
        lastMessageAt: m.createdAt.toISOString(),
        unreadCount: isUnread ? 1 : 0,
      });
    } else if (isUnread) {
      existing.unreadCount += 1;
    }
  }

  // Strictly block private community contents for non-members
  if (!canViewContent) {
    return {
      group: groupRec,
      canViewContent: false,
      canManage: false,
      isOwner: false,
      inviteValid,
      posts: [],
      sosRequests: [],
      arenaChallenges: [],
      meetups: [],
      polls: [],
      members: [],
      pendingRequests: [],
      invites: [],
      unreadMessagesCount,
      messageThreads: Array.from(threadMap.values()),
    };
  }

  const memberUserIds = Array.from(new Set([group.hostUserId, ...memberRows.map((m) => m.userId)]));

  const [
    postRows,
    sosRows,
    challengeRows,
    meetupRows,
    pollRows,
    inviteRows,
    userRows,
    profileRows,
  ] = await Promise.all([
    db
      .select()
      .from(circlePosts)
      .where(eq(circlePosts.circleGroupId, group.id))
      .orderBy(desc(circlePosts.createdAt)),
    db
      .select()
      .from(circleSosRequests)
      .where(eq(circleSosRequests.circleGroupId, group.id))
      .orderBy(desc(circleSosRequests.createdAt)),
    db
      .select()
      .from(arenaChallenges)
      .where(eq(arenaChallenges.circleGroupId, group.id))
      .orderBy(desc(arenaChallenges.createdAt)),
    db
      .select()
      .from(circleMeetups)
      .where(eq(circleMeetups.circleGroupId, group.id))
      .orderBy(desc(circleMeetups.createdAt)),
    db
      .select()
      .from(circlePolls)
      .where(eq(circlePolls.circleGroupId, group.id))
      .orderBy(desc(circlePolls.createdAt)),
    canManage
      ? db
          .select()
          .from(circleGroupInvites)
          .where(and(eq(circleGroupInvites.groupId, group.id), eq(circleGroupInvites.status, "pending")))
          .orderBy(desc(circleGroupInvites.createdAt))
      : Promise.resolve([]),
    memberUserIds.length > 0
      ? db
          .select({ id: user.id, name: user.name, email: user.email, image: user.image })
          .from(user)
          .where(inArray(user.id, memberUserIds))
      : Promise.resolve([]),
    memberUserIds.length > 0
      ? db.select().from(userProfiles).where(inArray(userProfiles.userId, memberUserIds))
      : Promise.resolve([]),
  ]);

  const postIds = postRows.map((p) => p.id);
  const sosIds = sosRows.map((s) => s.id);
  const chalIds = challengeRows.map((c) => c.id);
  const meetupIds = meetupRows.map((m) => m.id);
  const linkedProjIds = challengeRows
    .map((c) => c.linkedProjectId)
    .filter((id): id is string => Boolean(id));
  const linkedRfqIds = challengeRows
    .map((c) => c.linkedRfqId)
    .filter((id): id is string => Boolean(id));

  const [commentRows, sosReplyRows, entryRows, rsvpRows, projRows, taskRows, quoteRows] =
    await Promise.all([
      postIds.length > 0
        ? db.select().from(circleComments).where(inArray(circleComments.postId, postIds))
        : Promise.resolve([]),
      sosIds.length > 0
        ? db.select().from(circleSosReplies).where(inArray(circleSosReplies.sosId, sosIds))
        : Promise.resolve([]),
      chalIds.length > 0
        ? db
            .select()
            .from(arenaEntries)
            .where(inArray(arenaEntries.challengeId, chalIds))
            .orderBy(desc(arenaEntries.score), desc(arenaEntries.createdAt))
        : Promise.resolve([]),
      meetupIds.length > 0
        ? db.select().from(circleMeetupRsvps).where(inArray(circleMeetupRsvps.meetupId, meetupIds))
        : Promise.resolve([]),
      linkedProjIds.length > 0
        ? db.select().from(workProjects).where(inArray(workProjects.id, linkedProjIds))
        : Promise.resolve([]),
      linkedProjIds.length > 0
        ? db.select().from(workTasks).where(inArray(workTasks.projectId, linkedProjIds))
        : Promise.resolve([]),
      linkedRfqIds.length > 0
        ? db
            .select()
            .from(vendorQuotations)
            .where(inArray(vendorQuotations.rfqId, linkedRfqIds))
            .orderBy(vendorQuotations.totalQuoteNumeric)
        : Promise.resolve([]),
    ]);

  const toMemberItem = (m: (typeof memberRows)[number]): CircleGroupMemberItem => {
    const u = userRows.find((ur) => ur.id === m.userId);
    const p = profileRows.find((pr) => pr.userId === m.userId);
    return {
      id: m.id,
      groupId: m.groupId,
      userId: m.userId,
      name: p?.fullName || u?.name || "CERA Member",
      email: canManage ? u?.email || "" : "",
      designation: p?.designation || (m.role === "owner" ? "Community Owner" : "Member"),
      location: p?.location || group.city,
      avatarUrl: p?.avatarUrl || u?.image || "",
      role: m.userId === group.hostUserId ? "owner" : m.role,
      status: m.status,
      joinedAt: m.joinedAt.toISOString(),
    };
  };

  const members = memberRows.filter((m) => m.status === "joined").map(toMemberItem);
  const pendingRequests = canManage
    ? memberRows.filter((m) => m.status === "pending").map(toMemberItem)
    : [];

  return {
    group: groupRec,
    canViewContent: true,
    canManage,
    isOwner,
    inviteValid,
    posts: postRows.map((p) => ({
      id: p.id,
      contextType: p.contextType as "personal" | "business",
      authorUserId: p.authorUserId,
      businessId: p.businessId,
      authorName: p.authorName,
      authorHandle: p.authorHandle,
      authorRoleLabel: p.authorRoleLabel,
      authorAvatarUrl: p.authorAvatarUrl,
      isVerifiedAuthor: p.isVerifiedAuthor,
      category: p.category as "Industry" | "Ideas" | "Opportunities" | "Events",
      tag: p.tag,
      title: p.title,
      content: p.content,
      hashtagsJson: p.hashtagsJson,
      mediaJson: p.mediaJson,
      linkedProjectId: p.linkedProjectId,
      circleGroupId: p.circleGroupId,
      crossPostGlobal: p.crossPostGlobal,
      likedByUserIds: p.likedByUserIds,
      likesCount: p.likesCount,
      commentsCount: p.commentsCount,
      sharesCount: p.sharesCount,
      isSampleDemo: p.isSampleDemo,
      createdAt: p.createdAt.toISOString(),
      comments: commentRows
        .filter((c) => c.postId === p.id)
        .map((c) => ({
          id: c.id,
          postId: c.postId,
          parentCommentId: c.parentCommentId,
          authorUserId: c.authorUserId,
          authorName: c.authorName,
          authorRoleLabel: c.authorRoleLabel,
          content: c.content,
          likesCount: c.likesCount,
          createdAt: c.createdAt.toISOString(),
        })),
    })),
    sosRequests: sosRows.map((s) => ({
      id: s.id,
      authorUserId: s.authorUserId,
      authorName: s.authorName,
      authorAvatarUrl: s.authorAvatarUrl,
      categoryLabel: s.categoryLabel,
      title: s.title,
      description: s.description,
      city: s.city,
      area: s.area,
      timeWindow: s.timeWindow,
      industry: s.industry,
      mediaUrl: s.mediaUrl,
      radiusScope: s.radiusScope,
      privateRepliesOnly: s.privateRepliesOnly,
      status: s.status,
      isSampleDemo: s.isSampleDemo,
      createdAt: s.createdAt.toISOString(),
      replies: sosReplyRows
        .filter((r) => r.sosId === s.id)
        .filter((r) => !r.isPrivate || r.authorUserId === userId || s.authorUserId === userId || canManage)
        .map((r) => ({
          id: r.id,
          sosId: r.sosId,
          authorUserId: r.authorUserId,
          authorName: r.authorName,
          authorRole: r.authorRole,
          message: r.message,
          isPrivate: r.isPrivate,
          createdAt: r.createdAt.toISOString(),
        })),
    })),
    arenaChallenges: challengeRows.map((c) => {
      const proj = c.linkedProjectId
        ? projRows.find((p) => p.id === c.linkedProjectId) || null
        : null;
      const pTasks = proj ? taskRows.filter((t) => t.projectId === proj.id) : [];
      const quotes = c.linkedRfqId ? quoteRows.filter((q) => q.rfqId === c.linkedRfqId) : [];
      const selectedQuote = quotes.find((q) => q.isSelected) || null;
      return {
        id: c.id,
        circleGroupId: c.circleGroupId,
        type: c.type,
        badgeLabel: c.badgeLabel,
        title: c.title,
        subtitle: c.subtitle,
        orgName: c.orgName,
        prizeLabel: c.prizeLabel,
        deadlineLabel: c.deadlineLabel,
        city: c.city,
        industry: c.industry,
        coverUrl: c.coverUrl,
        deliverablesJson: c.deliverablesJson,
        eligibility: c.eligibility,
        evaluationMode: c.evaluationMode,
        ipTerms: c.ipTerms,
        totalEntriesCount: c.totalEntriesCount,
        linkedProjectId: c.linkedProjectId,
        linkedRfqId: c.linkedRfqId,
        status: c.status,
        isSampleDemo: c.isSampleDemo,
        createdAt: c.createdAt.toISOString(),
        entries: entryRows
          .filter((e) => e.challengeId === c.id)
          .map((e) => ({
            id: e.id,
            challengeId: e.challengeId,
            authorUserId: e.authorUserId,
            authorName: e.authorName,
            authorAvatarUrl: e.authorAvatarUrl,
            title: e.title,
            summary: e.summary,
            portfolioUrl: e.portfolioUrl,
            mediaUrl: e.mediaUrl,
            score: e.score,
            status: e.status,
            timelineJson: e.timelineJson,
            juryNote: e.juryNote,
            isSampleDemo: e.isSampleDemo,
            createdAt: e.createdAt.toISOString(),
          })),
        linkedProject: proj
          ? {
              id: proj.id,
              name: proj.name,
              ownerName: proj.ownerName,
              progressPercent: proj.progressPercent,
              healthStatus: proj.healthStatus,
              awardedVendor: selectedQuote?.vendorName || null,
              milestones: pTasks.slice(0, 4).map((t) => ({
                label: t.title,
                status:
                  t.status === "completed" || t.status === "approved"
                    ? "Approved"
                    : t.status === "in_progress"
                    ? "In progress"
                    : "Pending",
              })),
            }
          : null,
        linkedQuotes: quotes.map((q) => ({
          id: q.id,
          vendorName: q.vendorName,
          totalQuoteLabel: q.totalQuoteLabel,
          deliveryTimeline: q.deliveryTimeline,
          scopeCoverage: q.scopeCoverage,
          commercialTerms: q.commercialTerms,
          isShortlisted: q.isShortlisted,
          isSelected: q.isSelected,
        })),
      };
    }),
    meetups: meetupRows.map((m) => {
      const mRsvps = rsvpRows.filter((r) => r.meetupId === m.id);
      const myRsvp = mRsvps.find((r) => r.userId === userId) || null;
      const toRec = (r: (typeof mRsvps)[number]) => ({
        id: r.id,
        meetupId: r.meetupId,
        userId: r.userId,
        attendeeName: r.attendeeName,
        attendeeRole: r.attendeeRole,
        passCode: r.passCode,
        status: r.status,
        checkedInAt: r.checkedInAt ? r.checkedInAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
      });
      return {
        id: m.id,
        circleGroupId: m.circleGroupId,
        kind: m.kind,
        title: m.title,
        description: m.description,
        hostName: m.hostName,
        hostUserId: m.hostUserId,
        dateLabel: m.dateLabel,
        startIso: m.startIso,
        endIso: m.endIso,
        locationLabel: m.locationLabel,
        city: m.city,
        industry: m.industry,
        coverUrl: m.coverUrl,
        capacity: m.capacity,
        registeredCount: m.registeredCount,
        checkedInCount: m.checkedInCount,
        waitlistCount: m.waitlistCount,
        priceLabel: m.priceLabel,
        waitlistEnabled: m.waitlistEnabled,
        coHostName: m.coHostName,
        runOfShowJson: m.runOfShowJson,
        status: m.status,
        isSampleDemo: m.isSampleDemo,
        myRsvp: myRsvp ? toRec(myRsvp) : null,
        attendees: mRsvps.map(toRec),
        createdAt: m.createdAt.toISOString(),
      };
    }),
    polls: pollRows.map((p) => ({
      id: p.id,
      circleGroupId: p.circleGroupId,
      orgLabel: p.orgLabel,
      question: p.question,
      optionsJson: p.optionsJson,
      myVoteOptionId: p.votedByJson?.[userId] || null,
      totalVotes: p.optionsJson.reduce((acc, o) => acc + o.votes, 0),
      suggestedTitle: p.suggestedTitle,
      suggestedSeats: p.suggestedSeats,
      preferredTime: p.preferredTime,
      status: p.status,
      isSampleDemo: p.isSampleDemo,
      createdAt: p.createdAt.toISOString(),
    })),
    members,
    pendingRequests,
    invites: inviteRows.map((inv) => ({
      id: inv.id,
      groupId: inv.groupId,
      invitedEmail: inv.invitedEmail,
      role: inv.role,
      inviteToken: inv.inviteToken,
      status: inv.status,
      invitedByName: inv.invitedByName,
      createdAt: inv.createdAt.toISOString(),
    })),
    unreadMessagesCount,
    messageThreads: Array.from(threadMap.values()),
  };
}
