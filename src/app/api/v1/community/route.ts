import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import {
  arenaChallenges,
  arenaEntries,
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
  communityPreferences,
  db,
  vendorQuotations,
} from "@/db";
import { loadCommunityHubPayload } from "@/lib/community-loader";
import { getAuthenticatedContext } from "@/lib/session";
import { newId } from "@/lib/utils";

const CommunityActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save_preferences"),
    goalsJson: z.array(z.string()).max(8),
    interestsJson: z.array(z.string()).max(8),
    city: z.string().min(1).max(80),
    onboardingDone: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("create_sos"),
    title: z.string().min(3).max(120),
    description: z.string().max(1000).default(""),
    categoryLabel: z.string().max(40).default("URGENT"),
    city: z.string().max(80).default("Indore"),
    area: z.string().max(80).default(""),
    timeWindow: z.string().max(80).default("Within 2 hours"),
    industry: z.string().max(80).default("Events & Experiences"),
    radiusScope: z.string().max(120).default("Nearby opted-in equipment providers"),
    privateRepliesOnly: z.boolean().default(true),
    circleGroupId: z.string().nullable().optional(),
    mediaUrl: z.string().max(500).default(""),
  }),
  z.object({
    action: z.literal("reply_sos"),
    sosId: z.string().min(1),
    message: z.string().min(2).max(600),
    isPrivate: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("toggle_circle_membership"),
    groupId: z.string().min(1),
  }),
  z.object({
    action: z.literal("create_circle"),
    name: z.string().min(3).max(100),
    industry: z.string().max(80).default("Events & Experiences"),
    city: z.string().max(80).default("Indore"),
    visibility: z.enum(["public", "private"]).default("public"),
    description: z.string().max(600).default(""),
    rules: z.string().max(400).default("Ask before sharing client files."),
    ritualsJson: z
      .array(z.object({ title: z.string(), cadence: z.string() }))
      .optional(),
    subGroupsJson: z.array(z.object({ name: z.string() })).optional(),
    approvalRequired: z.boolean().default(false),
    discussionsEnabled: z.boolean().default(true),
    resourcesEnabled: z.boolean().default(true),
    accentColor: z.string().max(24).default("#FF6A00"),
    inviteAutoApprove: z.boolean().default(true),
    isAiDrafted: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("send_message"),
    recipientUserId: z.string().min(1),
    recipientName: z.string().min(1).max(120),
    content: z.string().min(1).max(1200),
  }),
  z.object({
    action: z.literal("add_circle_resource"),
    groupId: z.string().min(1),
    fileName: z.string().min(1).max(180),
    fileType: z.string().max(20).default("PDF"),
    fileSize: z.string().max(40).default(""),
    downloadUrl: z.string().min(1).max(600),
    subGroup: z.string().max(80).default("General"),
    membersOnly: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("delete_circle_resource"),
    resourceId: z.string().min(1),
  }),
  z.object({
    action: z.literal("submit_arena_entry"),
    challengeId: z.string().min(1),
    title: z.string().min(2).max(120),
    summary: z.string().max(1000).default(""),
    portfolioUrl: z.string().max(500).default(""),
    mediaUrl: z.string().max(500).default(""),
  }),
  z.object({
    action: z.literal("score_arena_entry"),
    entryId: z.string().min(1),
    score: z.number().int().min(0).max(100),
    status: z.enum(["submitted", "eligible", "shortlisted", "winner", "rejected"]).optional(),
    juryNote: z.string().max(400).optional(),
  }),
  z.object({
    action: z.literal("select_production_quote"),
    quotationId: z.string().min(1),
    rfqId: z.string().min(1),
  }),
  z.object({
    action: z.literal("create_challenge"),
    type: z.enum(["challenge", "gig"]).default("challenge"),
    title: z.string().min(3).max(120),
    subtitle: z.string().max(240).default(""),
    prizeLabel: z.string().max(80).default(""),
    deadlineLabel: z.string().max(80).default(""),
    city: z.string().max(80).default("Indore"),
    industry: z.string().max(80).default("Events & Experiences"),
    deliverablesJson: z.array(z.string()).default(["Concept deck / portfolio"]),
    ipTerms: z.string().max(240).default("Rights retained by creator, separate production agreement"),
    circleGroupId: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("rsvp_meetup"),
    meetupId: z.string().min(1),
  }),
  z.object({
    action: z.literal("check_in_attendee"),
    meetupId: z.string().min(1),
    rsvpId: z.string().optional(),
    passCode: z.string().optional(),
    manualName: z.string().max(120).optional(),
  }),
  z.object({
    action: z.literal("update_run_of_show"),
    meetupId: z.string().min(1),
    itemId: z.string().min(1),
    status: z.enum(["complete", "live", "upcoming"]),
  }),
  z.object({
    action: z.literal("create_meetup"),
    kind: z.enum(["meetup", "workshop"]).default("workshop"),
    title: z.string().min(3).max(120),
    description: z.string().max(800).default(""),
    dateLabel: z.string().min(2).max(80),
    locationLabel: z.string().min(2).max(120),
    city: z.string().max(80).default("Indore"),
    industry: z.string().max(80).default("Events & Experiences"),
    capacity: z.number().int().min(5).max(5000).default(30),
    priceLabel: z.string().max(40).default("Free"),
    waitlistEnabled: z.boolean().default(true),
    coHostName: z.string().max(100).default(""),
    circleGroupId: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("vote_poll"),
    pollId: z.string().min(1),
    optionId: z.string().min(1),
  }),
  z.object({
    action: z.literal("publish_recap_post"),
    title: z.string().min(3).max(160),
    content: z.string().min(3).max(2000),
    mediaUrl: z.string().max(500).default(""),
    orgLabel: z.string().max(80).default("Indore Event Crew"),
    creatorApproved: z.boolean().default(true),
    photoPermissionConfirmed: z.boolean().default(true),
    circleGroupId: z.string().nullable().optional(),
    crossPostGlobal: z.boolean().default(false),
  }),
]);

export async function GET(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const peerId = req.nextUrl.searchParams.get("messagesWith")?.trim();
  if (peerId) {
    const uid = ctx.user.id;
    const rows = await db
      .select()
      .from(circleMessages)
      .where(
        or(
          and(eq(circleMessages.senderUserId, uid), eq(circleMessages.recipientUserId, peerId)),
          and(eq(circleMessages.senderUserId, peerId), eq(circleMessages.recipientUserId, uid))
        )
      )
      .orderBy(asc(circleMessages.createdAt));

    // Mark incoming messages from this peer as read
    await db
      .update(circleMessages)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(circleMessages.senderUserId, peerId),
          eq(circleMessages.recipientUserId, uid),
          isNull(circleMessages.readAt)
        )
      );

    return NextResponse.json({
      messages: rows.map((m) => ({
        id: m.id,
        senderUserId: m.senderUserId,
        senderName: m.senderName,
        senderAvatarUrl: m.senderAvatarUrl,
        recipientUserId: m.recipientUserId,
        recipientName: m.recipientName,
        content: m.content,
        readAt: m.readAt ? m.readAt.toISOString() : null,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  }
  const data = await loadCommunityHubPayload(ctx.user.id);
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = CommunityActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid community action", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const uid = ctx.user.id;
  const userName = ctx.profile.fullName || ctx.user.name || "CERA Member";
  const userRole = ctx.profile.designation || "Community Member";
  const userAvatar = ctx.profile.avatarUrl || ctx.user.image || "";
  const d = parsed.data;

  switch (d.action) {
    case "save_preferences": {
      await db
        .insert(communityPreferences)
        .values({
          userId: uid,
          goalsJson: d.goalsJson,
          interestsJson: d.interestsJson,
          city: d.city.trim(),
          onboardingDone: d.onboardingDone,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: communityPreferences.userId,
          set: {
            goalsJson: d.goalsJson,
            interestsJson: d.interestsJson,
            city: d.city.trim(),
            onboardingDone: d.onboardingDone,
            updatedAt: new Date(),
          },
        });
      return NextResponse.json({ ok: true });
    }

    case "create_sos": {
      const id = newId("sos");
      await db.insert(circleSosRequests).values({
        id,
        authorUserId: uid,
        authorName: userName,
        authorAvatarUrl: userAvatar,
        categoryLabel: d.categoryLabel,
        title: d.title.trim(),
        description: d.description.trim(),
        city: d.city.trim(),
        area: d.area.trim(),
        timeWindow: d.timeWindow.trim(),
        industry: d.industry,
        mediaUrl: d.mediaUrl,
        radiusScope: d.radiusScope,
        privateRepliesOnly: d.privateRepliesOnly,
        circleGroupId: d.circleGroupId || null,
        status: "open",
        isSampleDemo: false,
      });
      return NextResponse.json({ ok: true, id });
    }

    case "reply_sos": {
      const id = newId("sosr");
      await db.insert(circleSosReplies).values({
        id,
        sosId: d.sosId,
        authorUserId: uid,
        authorName: userName,
        authorRole: userRole,
        message: d.message.trim(),
        isPrivate: d.isPrivate,
      });
      return NextResponse.json({ ok: true, id });
    }

    case "toggle_circle_membership": {
      const [group] = await db
        .select()
        .from(circleGroups)
        .where(eq(circleGroups.id, d.groupId))
        .limit(1);
      if (!group) {
        return NextResponse.json({ error: "Circle not found" }, { status: 404 });
      }
      const existing = await db
        .select()
        .from(circleGroupMembers)
        .where(and(eq(circleGroupMembers.groupId, d.groupId), eq(circleGroupMembers.userId, uid)))
        .limit(1);

      if (existing.length > 0) {
        if (existing[0].role === "owner") {
          return NextResponse.json({ ok: true, status: "joined" });
        }
        await db.delete(circleGroupMembers).where(eq(circleGroupMembers.id, existing[0].id));
        if (existing[0].status === "joined") {
          await db
            .update(circleGroups)
            .set({ memberCount: sql`GREATEST(1, ${circleGroups.memberCount} - 1)` })
            .where(eq(circleGroups.id, d.groupId));
        }
        return NextResponse.json({ ok: true, status: null });
      }

      const nextStatus = group.visibility === "private" || group.approvalRequired ? "pending" : "joined";
      await db.insert(circleGroupMembers).values({
        id: newId("gm"),
        groupId: d.groupId,
        userId: uid,
        role: "member",
        status: nextStatus,
      });
      if (nextStatus === "joined") {
        await db
          .update(circleGroups)
          .set({ memberCount: sql`${circleGroups.memberCount} + 1` })
          .where(eq(circleGroups.id, d.groupId));
      }
      return NextResponse.json({ ok: true, status: nextStatus });
    }

    case "create_circle": {
      const id = newId("grp");
      const baseSlug = d.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 40) || id;
      const existingSlug = await db
        .select({ id: circleGroups.id })
        .from(circleGroups)
        .where(eq(circleGroups.slug, baseSlug))
        .limit(1);
      const slug = existingSlug.length > 0 ? `${baseSlug}-${id.slice(-4)}` : baseSlug;
      const inviteCode = Math.random().toString(36).slice(2, 10).toUpperCase();
      await db.insert(circleGroups).values({
        id,
        name: d.name.trim(),
        slug,
        industry: d.industry,
        city: d.city.trim(),
        visibility: d.visibility,
        description: d.description.trim() || `Community circle for ${d.industry} professionals in ${d.city}.`,
        hostName: userName,
        hostUserId: uid,
        hostAvatarUrl: userAvatar,
        coverUrl: "/images/seed/cover-indore-crew.jpg",
        memberCount: 1,
        ritualsJson:
          d.ritualsJson && d.ritualsJson.length > 0
            ? d.ritualsJson
            : [{ title: "Weekly Sync", cadence: "Every Friday • 8 PM" }],
        rules: d.rules.trim(),
        subGroupsJson:
          d.subGroupsJson && d.subGroupsJson.length > 0
            ? d.subGroupsJson.map((sg) => ({ name: sg.name, memberCount: 1 }))
            : [{ name: "General Crew", memberCount: 1 }],
        approvalRequired: d.approvalRequired,
        discussionsEnabled: d.discussionsEnabled,
        resourcesEnabled: d.resourcesEnabled,
        accentColor: d.accentColor || "#FF6A00",
        inviteCode,
        inviteAutoApprove: d.inviteAutoApprove ?? true,
        isAiDrafted: d.isAiDrafted,
        isSampleDemo: false,
      });
      await db.insert(circleGroupMembers).values({
        id: newId("gm"),
        groupId: id,
        userId: uid,
        role: "owner",
        status: "joined",
      });
      return NextResponse.json({ ok: true, id, slug, inviteCode });
    }

    case "send_message": {
      const id = newId("msg");
      await db.insert(circleMessages).values({
        id,
        senderUserId: uid,
        senderName: userName,
        senderAvatarUrl: userAvatar,
        recipientUserId: d.recipientUserId,
        recipientName: d.recipientName.trim(),
        content: d.content.trim(),
      });
      return NextResponse.json({ ok: true, id });
    }

    case "add_circle_resource": {
      const [group] = await db
        .select()
        .from(circleGroups)
        .where(eq(circleGroups.id, d.groupId))
        .limit(1);
      if (!group) {
        return NextResponse.json({ error: "Circle not found" }, { status: 404 });
      }
      const [mem] = await db
        .select()
        .from(circleGroupMembers)
        .where(and(eq(circleGroupMembers.groupId, d.groupId), eq(circleGroupMembers.userId, uid)))
        .limit(1);
      const isHost = group.hostUserId === uid;
      if (!isHost && (!mem || mem.status !== "joined")) {
        return NextResponse.json(
          { error: "Join this Circle first to share files with members." },
          { status: 403 }
        );
      }
      const id = newId("res");
      await db.insert(circleGroupResources).values({
        id,
        groupId: d.groupId,
        fileName: d.fileName.trim(),
        fileType: d.fileType.toUpperCase().slice(0, 10),
        fileSize: d.fileSize || "Uploaded",
        downloadUrl: d.downloadUrl,
        subGroup: d.subGroup || "General",
        membersOnly: d.membersOnly,
        uploadedByName: userName,
      });
      return NextResponse.json({ ok: true, id });
    }

    case "delete_circle_resource": {
      const [resRow] = await db
        .select()
        .from(circleGroupResources)
        .where(eq(circleGroupResources.id, d.resourceId))
        .limit(1);
      if (!resRow) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }
      const [group] = await db
        .select()
        .from(circleGroups)
        .where(eq(circleGroups.id, resRow.groupId))
        .limit(1);
      const canDelete =
        group?.hostUserId === uid || resRow.uploadedByName === userName;
      if (!canDelete) {
        return NextResponse.json(
          { error: "Only the uploader or Circle host can remove this file." },
          { status: 403 }
        );
      }
      await db.delete(circleGroupResources).where(eq(circleGroupResources.id, d.resourceId));
      return NextResponse.json({ ok: true });
    }

    case "submit_arena_entry": {
      const id = newId("ent");
      const dateStr = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      await db.insert(arenaEntries).values({
        id,
        challengeId: d.challengeId,
        authorUserId: uid,
        authorName: userName,
        authorAvatarUrl: userAvatar,
        title: d.title.trim(),
        summary: d.summary.trim(),
        portfolioUrl: d.portfolioUrl.trim(),
        mediaUrl: d.mediaUrl.trim() || "/images/seed/arena-folded-light.jpg",
        status: "submitted",
        timelineJson: [
          { label: "Submitted", date: dateStr, done: true },
          { label: "Eligibility check pending", date: "Soon", done: false },
          { label: "Shortlist review", date: "TBD", done: false },
        ],
      });
      await db
        .update(arenaChallenges)
        .set({ totalEntriesCount: sql`${arenaChallenges.totalEntriesCount} + 1` })
        .where(eq(arenaChallenges.id, d.challengeId));
      return NextResponse.json({ ok: true, id });
    }

    case "score_arena_entry": {
      const updates: {
        score: number;
        status?: string;
        juryNote?: string;
      } = { score: d.score };
      if (d.status) updates.status = d.status;
      if (typeof d.juryNote === "string") updates.juryNote = d.juryNote;
      await db.update(arenaEntries).set(updates).where(eq(arenaEntries.id, d.entryId));
      return NextResponse.json({ ok: true });
    }

    case "select_production_quote": {
      await db
        .update(vendorQuotations)
        .set({ isSelected: false })
        .where(eq(vendorQuotations.rfqId, d.rfqId));
      await db
        .update(vendorQuotations)
        .set({ isSelected: true, isShortlisted: true })
        .where(eq(vendorQuotations.id, d.quotationId));
      return NextResponse.json({ ok: true });
    }

    case "create_challenge": {
      const id = newId("chal");
      await db.insert(arenaChallenges).values({
        id,
        circleGroupId: d.circleGroupId || null,
        type: d.type,
        badgeLabel: d.type === "gig" ? "PAID GIG" : "DESIGN CHALLENGE",
        title: d.title.trim(),
        subtitle: d.subtitle.trim(),
        orgName: userName,
        prizeLabel: d.prizeLabel.trim() || "Open call",
        deadlineLabel: d.deadlineLabel.trim() || "Open now",
        city: d.city.trim(),
        industry: d.industry,
        coverUrl:
          d.type === "gig"
            ? "/images/seed/explore-fashion-photo.jpg"
            : "/images/seed/arena-folded-light.jpg",
        deliverablesJson: d.deliverablesJson,
        ipTerms: d.ipTerms,
        status: "open",
        isSampleDemo: false,
      });
      return NextResponse.json({ ok: true, id });
    }

    case "rsvp_meetup": {
      const [meetup] = await db
        .select()
        .from(circleMeetups)
        .where(eq(circleMeetups.id, d.meetupId))
        .limit(1);
      if (!meetup) {
        return NextResponse.json({ error: "Meetup not found" }, { status: 404 });
      }
      const existing = await db
        .select()
        .from(circleMeetupRsvps)
        .where(and(eq(circleMeetupRsvps.meetupId, d.meetupId), eq(circleMeetupRsvps.userId, uid)))
        .limit(1);
      if (existing.length > 0) {
        return NextResponse.json({ ok: true, passCode: existing[0].passCode, status: existing[0].status });
      }
      const isFull = meetup.registeredCount >= meetup.capacity;
      const status = isFull && meetup.waitlistEnabled ? "waitlisted" : "confirmed";
      const passCode = `CERA-${meetup.title.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, "X")}-${Math.floor(100 + Math.random() * 899)}`;
      await db.insert(circleMeetupRsvps).values({
        id: newId("rsvp"),
        meetupId: d.meetupId,
        userId: uid,
        attendeeName: userName,
        attendeeRole: userRole,
        passCode,
        status,
      });
      await db
        .update(circleMeetups)
        .set(
          status === "waitlisted"
            ? { waitlistCount: sql`${circleMeetups.waitlistCount} + 1` }
            : { registeredCount: sql`${circleMeetups.registeredCount} + 1` }
        )
        .where(eq(circleMeetups.id, d.meetupId));
      return NextResponse.json({ ok: true, passCode, status });
    }

    case "check_in_attendee": {
      if (d.rsvpId || d.passCode) {
        const cond = d.rsvpId
          ? and(eq(circleMeetupRsvps.id, d.rsvpId), eq(circleMeetupRsvps.meetupId, d.meetupId))
          : and(
              eq(circleMeetupRsvps.passCode, d.passCode!.trim().toUpperCase()),
              eq(circleMeetupRsvps.meetupId, d.meetupId)
            );
        const [rsvp] = await db.select().from(circleMeetupRsvps).where(cond).limit(1);
        if (!rsvp) {
          return NextResponse.json({ error: "Pass not found for this event" }, { status: 404 });
        }
        if (rsvp.status !== "checked_in") {
          await db
            .update(circleMeetupRsvps)
            .set({ status: "checked_in", checkedInAt: new Date() })
            .where(eq(circleMeetupRsvps.id, rsvp.id));
          await db
            .update(circleMeetups)
            .set({ checkedInCount: sql`${circleMeetups.checkedInCount} + 1` })
            .where(eq(circleMeetups.id, d.meetupId));
        }
        return NextResponse.json({ ok: true, name: rsvp.attendeeName });
      }
      if (d.manualName?.trim()) {
        await db.insert(circleMeetupRsvps).values({
          id: newId("rsvp"),
          meetupId: d.meetupId,
          userId: uid,
          attendeeName: d.manualName.trim(),
          attendeeRole: "Walk-in attendee",
          passCode: `WALK-${Math.floor(100 + Math.random() * 899)}`,
          status: "checked_in",
          checkedInAt: new Date(),
        });
        await db
          .update(circleMeetups)
          .set({
            checkedInCount: sql`${circleMeetups.checkedInCount} + 1`,
            registeredCount: sql`${circleMeetups.registeredCount} + 1`,
          })
          .where(eq(circleMeetups.id, d.meetupId));
        return NextResponse.json({ ok: true, name: d.manualName.trim() });
      }
      return NextResponse.json({ error: "Provide pass code or attendee name" }, { status: 400 });
    }

    case "update_run_of_show": {
      const [meetup] = await db
        .select()
        .from(circleMeetups)
        .where(eq(circleMeetups.id, d.meetupId))
        .limit(1);
      if (!meetup) return NextResponse.json({ error: "Meetup not found" }, { status: 404 });
      const nextRos = meetup.runOfShowJson.map((item) =>
        item.id === d.itemId ? { ...item, status: d.status } : item
      );
      await db
        .update(circleMeetups)
        .set({ runOfShowJson: nextRos })
        .where(eq(circleMeetups.id, d.meetupId));
      return NextResponse.json({ ok: true });
    }

    case "create_meetup": {
      const id = newId("meet");
      await db.insert(circleMeetups).values({
        id,
        circleGroupId: d.circleGroupId || null,
        kind: d.kind,
        title: d.title.trim(),
        description: d.description.trim(),
        hostName: userName,
        hostUserId: uid,
        dateLabel: d.dateLabel.trim(),
        locationLabel: d.locationLabel.trim(),
        city: d.city.trim(),
        industry: d.industry,
        coverUrl:
          d.kind === "workshop"
            ? "/images/seed/meetup-lighting-lab.jpg"
            : "/images/seed/meetup-poha-meet.jpg",
        capacity: d.capacity,
        registeredCount: 1,
        checkedInCount: 0,
        waitlistCount: 0,
        priceLabel: d.priceLabel.trim() || "Free",
        waitlistEnabled: d.waitlistEnabled,
        coHostName: d.coHostName.trim(),
        runOfShowJson: [
          { id: "ros_1", label: "Welcome & check-in", status: "upcoming" },
          { id: "ros_2", label: "Main session", status: "upcoming" },
          { id: "ros_3", label: "Q&A & networking", status: "upcoming" },
        ],
        status: "upcoming",
        isSampleDemo: false,
      });
      return NextResponse.json({ ok: true, id });
    }

    case "vote_poll": {
      const [poll] = await db
        .select()
        .from(circlePolls)
        .where(eq(circlePolls.id, d.pollId))
        .limit(1);
      if (!poll) return NextResponse.json({ error: "Poll not found" }, { status: 404 });
      const prevOption = poll.votedByJson?.[uid] || null;
      const nextOptions = poll.optionsJson.map((opt) => {
        let votes = opt.votes;
        if (prevOption && opt.id === prevOption && prevOption !== d.optionId) {
          votes = Math.max(0, votes - 1);
        }
        if (opt.id === d.optionId && prevOption !== d.optionId) {
          votes += 1;
        }
        return { ...opt, votes };
      });
      const nextVotedBy = { ...(poll.votedByJson || {}), [uid]: d.optionId };
      await db
        .update(circlePolls)
        .set({ optionsJson: nextOptions, votedByJson: nextVotedBy })
        .where(eq(circlePolls.id, d.pollId));
      return NextResponse.json({ ok: true });
    }

    case "publish_recap_post": {
      const id = newId("post");
      await db.insert(circlePosts).values({
        id,
        contextType: ctx.activeContextType === "business" ? "business" : "personal",
        authorUserId: uid,
        businessId: ctx.activeContextType === "business" ? ctx.activeBusinessId : null,
        authorName: userName,
        authorHandle: `@${userName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16) || "member"}`,
        authorRoleLabel: `${d.orgLabel} • Verified Recap`,
        authorAvatarUrl: userAvatar,
        isVerifiedAuthor: true,
        category: "Events",
        tag: d.creatorApproved && d.photoPermissionConfirmed ? "Approved Recap" : "Recap",
        title: d.title.trim(),
        content: d.content.trim(),
        hashtagsJson: ["#Recap", "#IndoreEventCrew", "#CERACommunity"],
        mediaJson: d.mediaUrl
          ? [{ id: newId("m"), url: d.mediaUrl, caption: "Creator & photo approved" }]
          : [],
        circleGroupId: d.circleGroupId || null,
        crossPostGlobal: Boolean(d.crossPostGlobal),
        isSampleDemo: false,
      });
      return NextResponse.json({ ok: true, id });
    }
  }
}
