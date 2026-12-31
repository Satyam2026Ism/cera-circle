import { NextRequest, NextResponse } from "next/server";
import { and, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import {
  circleGroupInvites,
  circleGroupMembers,
  circleGroups,
  circlePolls,
  circlePosts,
  db,
  notifications,
  user,
  userProfiles,
} from "@/db";
import { loadCommunitySpacePayload } from "@/lib/community-space-loader";
import { sendTeamInviteEmail } from "@/lib/email";
import { getAuthenticatedContext } from "@/lib/session";
import { newId } from "@/lib/utils";

const ManageSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_circle_post"),
    groupId: z.string().min(1),
    category: z.enum(["Events", "Industry", "Ideas", "Opportunities"]).default("Events"),
    tag: z.string().max(40).default("Community"),
    title: z.string().min(2).max(160),
    content: z.string().min(2).max(2000),
    mediaUrl: z.string().max(600).default(""),
    crossPostGlobal: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("delete_circle_post"),
    postId: z.string().min(1),
    groupId: z.string().min(1),
  }),
  z.object({
    action: z.literal("update_circle_settings"),
    groupId: z.string().min(1),
    name: z.string().min(3).max(100),
    description: z.string().max(600).default(""),
    rules: z.string().max(400).default(""),
    coverUrl: z.string().max(600).optional(),
    accentColor: z.string().max(24).default("#FF6A00"),
    visibility: z.enum(["public", "private"]),
    approvalRequired: z.boolean(),
    inviteAutoApprove: z.boolean(),
  }),
  z.object({
    action: z.literal("regenerate_invite"),
    groupId: z.string().min(1),
  }),
  z.object({
    action: z.literal("join_by_invite"),
    slug: z.string().min(1),
    inviteCode: z.string().min(1),
  }),
  z.object({
    action: z.literal("add_member_direct"),
    groupId: z.string().min(1),
    userId: z.string().optional(),
    email: z.string().email().optional(),
    role: z.enum(["member", "host"]).default("member"),
  }),
  z.object({
    action: z.literal("invite_by_email"),
    groupId: z.string().min(1),
    email: z.string().email(),
    role: z.enum(["member", "host"]).default("member"),
  }),
  z.object({
    action: z.literal("accept_email_invite"),
    token: z.string().min(1),
  }),
  z.object({
    action: z.literal("revoke_invite"),
    inviteId: z.string().min(1),
    groupId: z.string().min(1),
  }),
  z.object({
    action: z.literal("manage_member"),
    groupId: z.string().min(1),
    memberId: z.string().min(1),
    operation: z.enum(["approve", "reject", "promote_host", "demote_member", "remove"]),
  }),
  z.object({
    action: z.literal("create_poll"),
    groupId: z.string().min(1),
    question: z.string().min(5).max(200),
    options: z.array(z.string().min(1).max(60)).min(2).max(5),
    suggestedTitle: z.string().max(120).default(""),
    suggestedSeats: z.number().int().min(5).max(500).default(30),
    preferredTime: z.string().max(80).default("Saturday morning"),
  }),
]);

async function checkManager(groupId: string, userId: string) {
  const [group] = await db
    .select()
    .from(circleGroups)
    .where(eq(circleGroups.id, groupId))
    .limit(1);
  if (!group) return { group: null, isOwner: false, canManage: false, isJoined: false };
  const [mem] = await db
    .select()
    .from(circleGroupMembers)
    .where(and(eq(circleGroupMembers.groupId, groupId), eq(circleGroupMembers.userId, userId)))
    .limit(1);
  const isOwner = group.hostUserId === userId || mem?.role === "owner";
  const canManage = isOwner || (mem?.role === "host" && mem?.status === "joined");
  const isJoined = isOwner || mem?.status === "joined";
  return { group, isOwner, canManage, isJoined };
}

export async function GET(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const slug = req.nextUrl.searchParams.get("groupSlug")?.trim();
  const invite = req.nextUrl.searchParams.get("invite")?.trim() || null;
  if (slug) {
    const payload = await loadCommunitySpacePayload({
      slug,
      userId: ctx.user.id,
      inviteCode: invite,
    });
    if (!payload) {
      return NextResponse.json({ error: "Community not found" }, { status: 404 });
    }
    return NextResponse.json(payload);
  }

  const userSearch = req.nextUrl.searchParams.get("userSearch")?.trim();
  if (userSearch && userSearch.length >= 2) {
    const q = `%${userSearch}%`;
    const found = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
      })
      .from(user)
      .where(or(ilike(user.name, q), ilike(user.email, q)))
      .limit(10);

    const profs =
      found.length > 0
        ? await db.select().from(userProfiles).limit(60)
        : [];

    return NextResponse.json({
      users: found
        .filter((u) => u.id !== ctx.user.id)
        .map((u) => {
          const p = profs.find((pr) => pr.userId === u.id);
          return {
            userId: u.id,
            name: p?.fullName || u.name || "CERA Member",
            email: u.email,
            designation: p?.designation || "CERA Member",
            avatarUrl: p?.avatarUrl || u.image || "",
          };
        }),
    });
  }

  return NextResponse.json({ error: "Specify groupSlug or userSearch" }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = ManageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const uid = ctx.user.id;
  const userName = ctx.profile.fullName || ctx.user.name || "CERA Member";
  const userAvatar = ctx.profile.avatarUrl || ctx.user.image || "";
  const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const d = parsed.data;

  switch (d.action) {
    case "create_circle_post": {
      const access = await checkManager(d.groupId, uid);
      if (!access.group) return NextResponse.json({ error: "Community not found" }, { status: 404 });
      if (!access.isJoined) {
        return NextResponse.json({ error: "Join this community first to post." }, { status: 403 });
      }
      const allowCrossPost = access.group.visibility === "public" && d.crossPostGlobal;
      const id = newId("post");
      await db.insert(circlePosts).values({
        id,
        contextType: "personal",
        authorUserId: uid,
        authorName: userName,
        authorHandle: `@${userName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16) || "member"}`,
        authorRoleLabel: `${access.group.name} • ${access.isOwner ? "Owner" : access.canManage ? "Host" : "Member"}`,
        authorAvatarUrl: userAvatar,
        isVerifiedAuthor: ctx.profile.verificationStatus === "verified",
        category: d.category,
        tag: d.tag.trim() || "Community",
        title: d.title.trim(),
        content: d.content.trim(),
        mediaJson: d.mediaUrl ? [{ id: newId("m"), url: d.mediaUrl }] : [],
        circleGroupId: d.groupId,
        crossPostGlobal: allowCrossPost,
        isSampleDemo: false,
      });
      return NextResponse.json({ ok: true, id, crossPosted: allowCrossPost });
    }

    case "delete_circle_post": {
      const access = await checkManager(d.groupId, uid);
      const [post] = await db.select().from(circlePosts).where(eq(circlePosts.id, d.postId)).limit(1);
      if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
      if (post.authorUserId !== uid && !access.canManage) {
        return NextResponse.json({ error: "Not authorized to delete this post." }, { status: 403 });
      }
      await db.delete(circlePosts).where(eq(circlePosts.id, d.postId));
      return NextResponse.json({ ok: true });
    }

    case "update_circle_settings": {
      const access = await checkManager(d.groupId, uid);
      if (!access.group || !access.canManage) {
        return NextResponse.json({ error: "Host or owner permission required." }, { status: 403 });
      }
      const updates: Record<string, unknown> = {
        name: d.name.trim(),
        description: d.description.trim(),
        rules: d.rules.trim(),
        accentColor: d.accentColor,
        visibility: d.visibility,
        approvalRequired: d.approvalRequired,
        inviteAutoApprove: d.inviteAutoApprove,
      };
      if (d.coverUrl) updates.coverUrl = d.coverUrl;
      await db.update(circleGroups).set(updates).where(eq(circleGroups.id, d.groupId));
      return NextResponse.json({ ok: true });
    }

    case "regenerate_invite": {
      const access = await checkManager(d.groupId, uid);
      if (!access.group || !access.canManage) {
        return NextResponse.json({ error: "Host or owner permission required." }, { status: 403 });
      }
      const inviteCode = Math.random().toString(36).slice(2, 10).toUpperCase();
      await db.update(circleGroups).set({ inviteCode }).where(eq(circleGroups.id, d.groupId));
      return NextResponse.json({ ok: true, inviteCode });
    }

    case "join_by_invite": {
      const [group] = await db
        .select()
        .from(circleGroups)
        .where(eq(circleGroups.slug, d.slug))
        .limit(1);
      if (!group) return NextResponse.json({ error: "Community not found" }, { status: 404 });
      if (!group.inviteCode || group.inviteCode.trim() !== d.inviteCode.trim()) {
        return NextResponse.json({ error: "Invite link is invalid or expired." }, { status: 403 });
      }
      const existing = await db
        .select()
        .from(circleGroupMembers)
        .where(and(eq(circleGroupMembers.groupId, group.id), eq(circleGroupMembers.userId, uid)))
        .limit(1);
      if (existing.length > 0) {
        if (existing[0].status === "pending" && group.inviteAutoApprove) {
          await db
            .update(circleGroupMembers)
            .set({ status: "joined" })
            .where(eq(circleGroupMembers.id, existing[0].id));
          await db
            .update(circleGroups)
            .set({ memberCount: sql`${circleGroups.memberCount} + 1` })
            .where(eq(circleGroups.id, group.id));
          return NextResponse.json({ ok: true, status: "joined" });
        }
        return NextResponse.json({ ok: true, status: existing[0].status });
      }
      const status = group.inviteAutoApprove ? "joined" : "pending";
      await db.insert(circleGroupMembers).values({
        id: newId("gm"),
        groupId: group.id,
        userId: uid,
        role: "member",
        status,
      });
      if (status === "joined") {
        await db
          .update(circleGroups)
          .set({ memberCount: sql`${circleGroups.memberCount} + 1` })
          .where(eq(circleGroups.id, group.id));
      }
      return NextResponse.json({ ok: true, status });
    }

    case "add_member_direct": {
      const access = await checkManager(d.groupId, uid);
      if (!access.group || !access.canManage) {
        return NextResponse.json({ error: "Host or owner permission required." }, { status: 403 });
      }
      let targetUser = null;
      if (d.userId) {
        [targetUser] = await db.select().from(user).where(eq(user.id, d.userId)).limit(1);
      } else if (d.email) {
        [targetUser] = await db
          .select()
          .from(user)
          .where(eq(user.email, d.email.toLowerCase().trim()))
          .limit(1);
      }
      if (!targetUser) {
        return NextResponse.json({ error: "User not found — use Invite by Email instead." }, { status: 404 });
      }
      const existing = await db
        .select()
        .from(circleGroupMembers)
        .where(and(eq(circleGroupMembers.groupId, d.groupId), eq(circleGroupMembers.userId, targetUser.id)))
        .limit(1);

      if (existing.length > 0) {
        const wasPending = existing[0].status === "pending";
        await db
          .update(circleGroupMembers)
          .set({ status: "joined", role: d.role })
          .where(eq(circleGroupMembers.id, existing[0].id));
        if (wasPending) {
          await db
            .update(circleGroups)
            .set({ memberCount: sql`${circleGroups.memberCount} + 1` })
            .where(eq(circleGroups.id, d.groupId));
        }
      } else {
        await db.insert(circleGroupMembers).values({
          id: newId("gm"),
          groupId: d.groupId,
          userId: targetUser.id,
          role: d.role,
          status: "joined",
        });
        await db
          .update(circleGroups)
          .set({ memberCount: sql`${circleGroups.memberCount} + 1` })
          .where(eq(circleGroups.id, d.groupId));
      }

      await db.insert(notifications).values({
        id: newId("notif"),
        userId: targetUser.id,
        title: `Added to ${access.group.name}`,
        body: `${userName} added you as a ${d.role}. Open /c/${access.group.slug} to join discussions.`,
        category: "community_invite",
      });
      return NextResponse.json({ ok: true, addedName: targetUser.name });
    }

    case "invite_by_email": {
      const access = await checkManager(d.groupId, uid);
      if (!access.group || !access.canManage) {
        return NextResponse.json({ error: "Host or owner permission required." }, { status: 403 });
      }
      const email = d.email.toLowerCase().trim();
      const inviteToken = newId("cinv");
      const id = newId("inv");
      await db.insert(circleGroupInvites).values({
        id,
        groupId: d.groupId,
        invitedEmail: email,
        role: d.role,
        inviteToken,
        status: "pending",
        invitedByUserId: uid,
        invitedByName: userName,
      });

      const inviteUrl = `${origin}/c/${access.group.slug}?token=${encodeURIComponent(inviteToken)}`;
      const emailResult = await sendTeamInviteEmail({
        to: email,
        businessName: access.group.name,
        inviterName: userName,
        role: d.role,
        inviteUrl,
      });

      const [existingUser] = await db.select().from(user).where(eq(user.email, email)).limit(1);
      if (existingUser) {
        await db.insert(notifications).values({
          id: newId("notif"),
          userId: existingUser.id,
          title: `Invitation to ${access.group.name}`,
          body: `${userName} invited you as ${d.role}. Open /c/${access.group.slug}?token=${inviteToken}`,
          category: "community_invite",
        });
      }
      return NextResponse.json({
        ok: true,
        id,
        inviteUrl,
        emailSent: emailResult.sent,
        emailNote: emailResult.error || null,
      });
    }

    case "accept_email_invite": {
      const [inv] = await db
        .select()
        .from(circleGroupInvites)
        .where(and(eq(circleGroupInvites.inviteToken, d.token), eq(circleGroupInvites.status, "pending")))
        .limit(1);
      if (!inv) {
        return NextResponse.json({ error: "Invite link is invalid or already used." }, { status: 404 });
      }
      const existing = await db
        .select()
        .from(circleGroupMembers)
        .where(and(eq(circleGroupMembers.groupId, inv.groupId), eq(circleGroupMembers.userId, uid)))
        .limit(1);
      if (existing.length === 0) {
        await db.insert(circleGroupMembers).values({
          id: newId("gm"),
          groupId: inv.groupId,
          userId: uid,
          role: inv.role,
          status: "joined",
        });
        await db
          .update(circleGroups)
          .set({ memberCount: sql`${circleGroups.memberCount} + 1` })
          .where(eq(circleGroups.id, inv.groupId));
      } else if (existing[0].status === "pending") {
        await db
          .update(circleGroupMembers)
          .set({ status: "joined", role: inv.role })
          .where(eq(circleGroupMembers.id, existing[0].id));
        await db
          .update(circleGroups)
          .set({ memberCount: sql`${circleGroups.memberCount} + 1` })
          .where(eq(circleGroups.id, inv.groupId));
      }
      await db
        .update(circleGroupInvites)
        .set({ status: "accepted", acceptedAt: new Date() })
        .where(eq(circleGroupInvites.id, inv.id));
      return NextResponse.json({ ok: true });
    }

    case "revoke_invite": {
      const access = await checkManager(d.groupId, uid);
      if (!access.group || !access.canManage) {
        return NextResponse.json({ error: "Host or owner permission required." }, { status: 403 });
      }
      await db
        .update(circleGroupInvites)
        .set({ status: "revoked" })
        .where(and(eq(circleGroupInvites.id, d.inviteId), eq(circleGroupInvites.groupId, d.groupId)));
      return NextResponse.json({ ok: true });
    }

    case "manage_member": {
      const access = await checkManager(d.groupId, uid);
      if (!access.group || !access.canManage) {
        return NextResponse.json({ error: "Host or owner permission required." }, { status: 403 });
      }
      const [target] = await db
        .select()
        .from(circleGroupMembers)
        .where(and(eq(circleGroupMembers.id, d.memberId), eq(circleGroupMembers.groupId, d.groupId)))
        .limit(1);
      if (!target) return NextResponse.json({ error: "Member record not found" }, { status: 404 });
      if (target.userId === access.group.hostUserId) {
        return NextResponse.json({ error: "Cannot remove or demote the community owner." }, { status: 400 });
      }

      if (d.operation === "approve") {
        await db
          .update(circleGroupMembers)
          .set({ status: "joined" })
          .where(eq(circleGroupMembers.id, target.id));
        if (target.status !== "joined") {
          await db
            .update(circleGroups)
            .set({ memberCount: sql`${circleGroups.memberCount} + 1` })
            .where(eq(circleGroups.id, d.groupId));
        }
      } else if (d.operation === "reject" || d.operation === "remove") {
        await db.delete(circleGroupMembers).where(eq(circleGroupMembers.id, target.id));
        if (target.status === "joined") {
          await db
            .update(circleGroups)
            .set({ memberCount: sql`GREATEST(1, ${circleGroups.memberCount} - 1)` })
            .where(eq(circleGroups.id, d.groupId));
        }
      } else if (d.operation === "promote_host") {
        await db
          .update(circleGroupMembers)
          .set({ role: "host" })
          .where(eq(circleGroupMembers.id, target.id));
      } else if (d.operation === "demote_member") {
        await db
          .update(circleGroupMembers)
          .set({ role: "member" })
          .where(eq(circleGroupMembers.id, target.id));
      }
      return NextResponse.json({ ok: true });
    }

    case "create_poll": {
      const access = await checkManager(d.groupId, uid);
      if (!access.group || !access.isJoined) {
        return NextResponse.json({ error: "Join this community first." }, { status: 403 });
      }
      const id = newId("poll");
      await db.insert(circlePolls).values({
        id,
        circleGroupId: d.groupId,
        orgLabel: access.group.name,
        question: d.question.trim(),
        optionsJson: d.options.map((label, i) => ({
          id: `opt_${i + 1}`,
          label: label.trim(),
          votes: 0,
        })),
        votedByJson: {},
        suggestedTitle: d.suggestedTitle.trim() || d.question.trim(),
        suggestedSeats: d.suggestedSeats,
        preferredTime: d.preferredTime.trim(),
        status: "open",
        isSampleDemo: false,
      });
      return NextResponse.json({ ok: true, id });
    }
  }
}
