import { desc, inArray } from "drizzle-orm";
import {
  arenaChallenges,
  arenaEntries,
  businesses,
  circleGroupMembers,
  circleGroupResources,
  circleGroups,
  circleMeetupRsvps,
  circleMeetups,
  circleMessages,
  circlePolls,
  circleSosReplies,
  circleSosRequests,
  communityPreferences,
  db,
  personalSkills,
  userProfiles,
  vendorQuotations,
  workProjects,
  workTasks,
} from "@/db";
import type { CommunityHubPayload } from "@/types/cera";
import { eq, isNull, or } from "drizzle-orm";

export async function loadCommunityHubPayload(userId: string): Promise<CommunityHubPayload> {
  const [
    prefRows,
    sosRows,
    groupRows,
    memberRows,
    resourceRows,
    challengeRows,
    entryRows,
    meetupRows,
    rsvpRows,
    pollRows,
    messageRows,
    profileRows,
    bizRows,
    skillRows,
  ] = await Promise.all([
    db.select().from(communityPreferences).where(eq(communityPreferences.userId, userId)).limit(1),
    db
      .select()
      .from(circleSosRequests)
      .where(or(isNull(circleSosRequests.circleGroupId), eq(circleSosRequests.isSampleDemo, true)))
      .orderBy(desc(circleSosRequests.createdAt)),
    db.select().from(circleGroups).orderBy(desc(circleGroups.memberCount)),
    db.select().from(circleGroupMembers),
    db.select().from(circleGroupResources).orderBy(desc(circleGroupResources.createdAt)),
    db.select().from(arenaChallenges).orderBy(desc(arenaChallenges.createdAt)),
    db.select().from(arenaEntries).orderBy(desc(arenaEntries.score), desc(arenaEntries.createdAt)),
    db.select().from(circleMeetups).orderBy(desc(circleMeetups.createdAt)),
    db.select().from(circleMeetupRsvps).orderBy(desc(circleMeetupRsvps.createdAt)),
    db.select().from(circlePolls).orderBy(desc(circlePolls.createdAt)),
    db
      .select()
      .from(circleMessages)
      .where(or(eq(circleMessages.senderUserId, userId), eq(circleMessages.recipientUserId, userId)))
      .orderBy(desc(circleMessages.createdAt))
      .limit(100),
    db.select().from(userProfiles).where(eq(userProfiles.onboardingCompleted, true)).limit(30),
    db.select().from(businesses).limit(20),
    db.select({ userId: personalSkills.userId, name: personalSkills.name }).from(personalSkills),
  ]);

  const sosIds = sosRows.map((s) => s.id);
  const linkedProjIds = challengeRows
    .map((c) => c.linkedProjectId)
    .filter((id): id is string => Boolean(id));
  const linkedRfqIds = challengeRows
    .map((c) => c.linkedRfqId)
    .filter((id): id is string => Boolean(id));

  const [sosReplyRows, projRows, taskRows, quoteRows] = await Promise.all([
    sosIds.length > 0
      ? db
          .select()
          .from(circleSosReplies)
          .where(inArray(circleSosReplies.sosId, sosIds))
          .orderBy(circleSosReplies.createdAt)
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

  const myProfile = profileRows.find((p) => p.userId === userId);
  const pref = prefRows[0];

  const preferences = pref
    ? {
        userId: pref.userId,
        goalsJson: pref.goalsJson,
        interestsJson: pref.interestsJson,
        city: pref.city,
        onboardingDone: pref.onboardingDone,
      }
    : {
        userId,
        goalsJson: ["Meet people", "Find projects"],
        interestsJson: myProfile?.selectedIndustries?.length
          ? myProfile.selectedIndustries
          : myProfile?.industry
          ? [myProfile.industry]
          : ["Events & Experiences"],
        city: myProfile?.location?.split(",")[0]?.trim() || "Indore",
        onboardingDone: false,
      };

  return {
    preferences,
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
        .filter((r) => !r.isPrivate || r.authorUserId === userId || s.authorUserId === userId || s.isSampleDemo)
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
    circles: groupRows.map((g) => {
      const myMem = memberRows.find((m) => m.groupId === g.id && m.userId === userId);
      const isOwner = g.hostUserId === userId || myMem?.role === "owner";
      const canManage = isOwner || (myMem?.role === "host" && myMem?.status === "joined");
      return {
        id: g.id,
        name: g.name,
        slug: g.slug,
        industry: g.industry,
        city: g.city,
        visibility: g.visibility,
        description: g.description,
        hostName: g.hostName,
        hostUserId: g.hostUserId,
        hostAvatarUrl: g.hostAvatarUrl,
        coverUrl: g.coverUrl,
        memberCount: g.memberCount,
        ritualsJson: g.ritualsJson,
        rules: g.rules,
        subGroupsJson: g.subGroupsJson,
        approvalRequired: g.approvalRequired,
        discussionsEnabled: g.discussionsEnabled,
        resourcesEnabled: g.resourcesEnabled,
        accentColor: g.accentColor || "#FF6A00",
        inviteCode: canManage ? g.inviteCode || "" : "",
        inviteAutoApprove: g.inviteAutoApprove ?? true,
        isAiDrafted: g.isAiDrafted,
        isSampleDemo: g.isSampleDemo,
        myStatus: isOwner ? ("joined" as const) : myMem ? (myMem.status as "joined" | "pending") : null,
        myRole: isOwner ? "owner" : myMem ? myMem.role : null,
        pendingCount: canManage
          ? memberRows.filter((m) => m.groupId === g.id && m.status === "pending").length
          : 0,
        resources: resourceRows
          .filter((r) => r.groupId === g.id)
          .map((r) => ({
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
        createdAt: g.createdAt.toISOString(),
      };
    }),
    arenaChallenges: challengeRows.map((c) => {
      const proj = c.linkedProjectId
        ? projRows.find((p) => p.id === c.linkedProjectId) || null
        : null;
      const pTasks = proj ? taskRows.filter((t) => t.projectId === proj.id) : [];
      const quotes = c.linkedRfqId
        ? quoteRows.filter((q) => q.rfqId === c.linkedRfqId)
        : [];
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
    polls: pollRows.map((p) => {
      const totalVotes = p.optionsJson.reduce((acc, o) => acc + o.votes, 0);
      return {
        id: p.id,
        circleGroupId: p.circleGroupId,
        orgLabel: p.orgLabel,
        question: p.question,
        optionsJson: p.optionsJson,
        myVoteOptionId: p.votedByJson?.[userId] || null,
        totalVotes,
        suggestedTitle: p.suggestedTitle,
        suggestedSeats: p.suggestedSeats,
        preferredTime: p.preferredTime,
        status: p.status,
        isSampleDemo: p.isSampleDemo,
        createdAt: p.createdAt.toISOString(),
      };
    }),
    ...(() => {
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
          const peerProfile = profileRows.find((p) => p.userId === peerUserId);
          threadMap.set(peerUserId, {
            peerUserId,
            peerName: isIncoming ? m.senderName : m.recipientName,
            peerAvatarUrl: peerProfile?.avatarUrl || (isIncoming ? m.senderAvatarUrl : ""),
            lastMessage: m.content,
            lastMessageAt: m.createdAt.toISOString(),
            unreadCount: isUnread ? 1 : 0,
          });
        } else if (isUnread) {
          existing.unreadCount += 1;
        }
      }
      return {
        unreadMessagesCount,
        messageThreads: Array.from(threadMap.values()),
      };
    })(),
    membersDirectory: profileRows
      .filter((p) => p.userId !== userId)
      .slice(0, 12)
      .map((p, i) => ({
        userId: p.userId,
        name: p.fullName || "CERA Member",
        designation: p.designation || "Community Member",
        industry: p.industry || "Events & Experiences",
        location: p.location || "India",
        avatarUrl: p.avatarUrl || "",
        skills: skillRows
          .filter((s) => s.userId === p.userId)
          .map((s) => s.name)
          .slice(0, 4),
        mutualConnections: 2 + ((i * 3) % 5),
        sharedCircles: 1 + (i % 2),
      })),
    partnerBusinesses: bizRows.slice(0, 8).map((b, i) => ({
      id: b.id,
      name: b.name,
      industry: b.industry,
      location: b.location,
      logoUrl: b.logoUrl || "",
      coverUrl: b.coverUrl || "",
      shortDescription: b.shortDescription,
      serviceCategories: b.serviceCategories || [],
      featured: b.id === "seed_biz_dots" || i === 0,
    })),
  };
}
