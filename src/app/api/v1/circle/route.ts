import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { circleComments, circleConnections, circlePosts, db } from "@/db";
import { checkBusinessAccess, getAuthenticatedContext } from "@/lib/session";
import { newId } from "@/lib/utils";

const CircleActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_post"),
    category: z.enum(["Industry", "Ideas", "Opportunities", "Events"]).default("Events"),
    tag: z.string().max(40).default("Event Highlight"),
    title: z.string().min(2).max(160),
    content: z.string().min(3).max(2000),
    hashtagsJson: z.array(z.string()).default([]),
    mediaJson: z
      .array(z.object({ id: z.string(), url: z.string(), caption: z.string().optional() }))
      .default([]),
    linkedProjectId: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("toggle_like"),
    postId: z.string().min(1),
  }),
  z.object({
    action: z.literal("add_comment"),
    postId: z.string().min(1),
    parentCommentId: z.string().nullable().optional(),
    content: z.string().min(1).max(600),
  }),
  z.object({
    action: z.literal("share_bump"),
    postId: z.string().min(1),
  }),
  z.object({
    action: z.literal("delete_post"),
    postId: z.string().min(1),
  }),
  z.object({
    action: z.literal("toggle_connection"),
    targetKey: z.string().min(1).max(120),
    targetType: z.enum(["person", "community", "opportunity"]).default("person"),
    targetName: z.string().min(1).max(120),
    targetSubtitle: z.string().max(200).default(""),
    status: z.enum(["connected", "joined", "saved"]).default("connected"),
  }),
]);

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = CircleActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid Circle action", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const uid = ctx.user.id;
  const isBiz = ctx.activeContextType === "business" && Boolean(ctx.activeBusinessId);
  const bizId = isBiz ? ctx.activeBusinessId : null;
  const contextType = isBiz ? "business" : "personal";

  if (isBiz && bizId) {
    const access = await checkBusinessAccess(uid, bizId);
    if (!access.allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const d = parsed.data;

  switch (d.action) {
    case "create_post": {
      const id = newId("post");
      const authorName =
        isBiz && ctx.activeBusiness ? ctx.activeBusiness.name : ctx.profile.fullName || ctx.user.name;
      const authorRoleLabel =
        isBiz && ctx.activeBusiness
          ? ctx.activeBusiness.industry
          : ctx.profile.designation || "CERA Member";
      await db.insert(circlePosts).values({
        id,
        contextType,
        authorUserId: uid,
        businessId: bizId,
        authorName,
        authorHandle: `@${authorName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16) || "member"}`,
        authorRoleLabel,
        authorAvatarUrl: isBiz
          ? ctx.activeBusiness?.logoUrl || ""
          : ctx.profile.avatarUrl || ctx.user.image || "",
        isVerifiedAuthor:
          isBiz
            ? ctx.activeBusiness?.verificationStatus === "verified"
            : ctx.profile.verificationStatus === "verified",
        category: d.category,
        tag: d.tag.trim(),
        title: d.title.trim(),
        content: d.content.trim(),
        hashtagsJson: d.hashtagsJson,
        mediaJson: d.mediaJson,
        linkedProjectId: d.linkedProjectId || null,
      });
      return NextResponse.json({ ok: true, id });
    }

    case "toggle_like": {
      const [post] = await db
        .select()
        .from(circlePosts)
        .where(eq(circlePosts.id, d.postId))
        .limit(1);
      if (!post) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
      }
      const liked = post.likedByUserIds || [];
      const already = liked.includes(uid);
      const nextLiked = already ? liked.filter((id) => id !== uid) : [...liked, uid];
      const delta = already ? -1 : 1;
      await db
        .update(circlePosts)
        .set({
          likedByUserIds: nextLiked,
          likesCount: Math.max(0, post.likesCount + delta),
        })
        .where(eq(circlePosts.id, post.id));
      return NextResponse.json({ ok: true, liked: !already });
    }

    case "add_comment": {
      const [post] = await db
        .select()
        .from(circlePosts)
        .where(eq(circlePosts.id, d.postId))
        .limit(1);
      if (!post) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
      }
      const id = newId("cmt");
      await db.insert(circleComments).values({
        id,
        postId: post.id,
        parentCommentId: d.parentCommentId || null,
        authorUserId: uid,
        authorName: ctx.profile.fullName || ctx.user.name,
        authorRoleLabel:
          isBiz && ctx.activeBusiness
            ? ctx.activeBusiness.name
            : ctx.profile.designation || "Member",
        content: d.content.trim(),
      });
      await db
        .update(circlePosts)
        .set({ commentsCount: post.commentsCount + 1 })
        .where(eq(circlePosts.id, post.id));
      return NextResponse.json({ ok: true, id });
    }

    case "share_bump": {
      const [post] = await db
        .select()
        .from(circlePosts)
        .where(eq(circlePosts.id, d.postId))
        .limit(1);
      if (!post) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
      }
      await db
        .update(circlePosts)
        .set({ sharesCount: post.sharesCount + 1 })
        .where(eq(circlePosts.id, post.id));
      return NextResponse.json({ ok: true });
    }

    case "delete_post": {
      await db
        .delete(circlePosts)
        .where(and(eq(circlePosts.id, d.postId), eq(circlePosts.authorUserId, uid)));
      return NextResponse.json({ ok: true });
    }

    case "toggle_connection": {
      const [existing] = await db
        .select()
        .from(circleConnections)
        .where(
          and(
            eq(circleConnections.userId, uid),
            eq(circleConnections.targetKey, d.targetKey)
          )
        )
        .limit(1);
      if (existing) {
        await db.delete(circleConnections).where(eq(circleConnections.id, existing.id));
        return NextResponse.json({ ok: true, connected: false });
      }
      const id = newId("ccon");
      await db.insert(circleConnections).values({
        id,
        userId: uid,
        targetKey: d.targetKey,
        targetType: d.targetType,
        targetName: d.targetName,
        targetSubtitle: d.targetSubtitle,
        status: d.status,
      });
      return NextResponse.json({ ok: true, connected: true, id });
    }
  }
}
