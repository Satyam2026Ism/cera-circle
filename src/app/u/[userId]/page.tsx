import React from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import {
  Award,
  Briefcase,
  CheckCircle2,
  Compass,
  Lock,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import {
  db,
  personalAchievements,
  personalCredentials,
  personalExperiences,
  personalPortfolioItems,
  personalSkills,
  user as userTable,
  userControls,
  userProfiles,
} from "@/db";
import { auth } from "@/lib/auth";
import { CeraWordmark } from "@/components/brand/CeraIcons";

export default async function PublicPersonalProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  const [u] = await db
    .select()
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1);

  if (!u) {
    notFound();
  }

  const [[profile], [controls]] = await Promise.all([
    db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, u.id))
      .limit(1),
    db
      .select()
      .from(userControls)
      .where(eq(userControls.userId, u.id))
      .limit(1),
  ]);

  const sessionData = await auth.api.getSession({
    headers: await headers(),
  });
  const viewerId = sessionData?.user?.id || null;
  const isOwner = viewerId === u.id;
  const visibility = controls?.profileVisibility || "circle_members";

  if (!isOwner && visibility === "private") {
    return (
      <div className="min-h-screen bg-[var(--cera-bg)] text-[var(--cera-text)] flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-[var(--cera-border)] bg-[var(--cera-surface)] p-7 text-center space-y-4">
          <CeraWordmark />
          <div className="w-12 h-12 rounded-2xl bg-[#FF6B00]/15 border border-[#FF6B00]/40 flex items-center justify-center mx-auto text-[var(--cera-orange-text)]">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold">Profile Set to Private</h1>
          <p className="text-xs text-[var(--cera-text-muted)]">
            The owner of this CERA Circle identity has restricted public visibility.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-[#FF6B00] px-5 py-2 text-xs font-bold text-white"
          >
            Go to CERA Circle
          </Link>
        </div>
      </div>
    );
  }

  if (
    !isOwner &&
    (visibility === "circle_members" || visibility === "connections") &&
    !viewerId
  ) {
    return (
      <div className="min-h-screen bg-[var(--cera-bg)] text-[var(--cera-text)] flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-[var(--cera-border)] bg-[var(--cera-surface)] p-7 text-center space-y-4">
          <CeraWordmark />
          <div className="w-12 h-12 rounded-2xl bg-[#FF6B00]/15 border border-[#FF6B00]/40 flex items-center justify-center mx-auto text-[var(--cera-orange-text)]">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold">Sign In to View Member Profile</h1>
          <p className="text-xs text-[var(--cera-text-muted)]">
            This profile is visible only to authenticated CERA Circle members.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-full bg-[#FF6B00] px-5 py-2 text-xs font-bold text-white"
          >
            Sign In / Join CERA Circle
          </Link>
        </div>
      </div>
    );
  }

  const [skills, experiences, portfolio, achievements, credentials] =
    await Promise.all([
      db
        .select()
        .from(personalSkills)
        .where(eq(personalSkills.userId, u.id)),
      db
        .select()
        .from(personalExperiences)
        .where(eq(personalExperiences.userId, u.id)),
      db
        .select()
        .from(personalPortfolioItems)
        .where(eq(personalPortfolioItems.userId, u.id))
        .orderBy(desc(personalPortfolioItems.createdAt)),
      db
        .select()
        .from(personalAchievements)
        .where(eq(personalAchievements.userId, u.id)),
      db
        .select()
        .from(personalCredentials)
        .where(eq(personalCredentials.userId, u.id)),
    ]);

  const verifiedCreds = credentials.filter((c) => c.status === "verified");
  const fullName = profile?.fullName || u.name;
  const avatarUrl = profile?.avatarUrl || u.image || "";

  return (
    <div className="min-h-screen bg-[var(--cera-bg)] text-[var(--cera-text)] px-4 py-6">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="hover:opacity-90">
            <CeraWordmark />
          </Link>
          <Link
            href={viewerId ? "/me" : "/login"}
            className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-surface)] px-4 py-1.5 text-xs font-semibold hover:border-[#FF6B00]/60"
          >
            {viewerId ? "Back to App" : "Sign In"}
          </Link>
        </div>

        <div className="rounded-3xl border border-[var(--cera-border)] bg-[var(--cera-surface)] overflow-hidden">
          <div className="h-28 bg-gradient-to-r from-[#1A120B] via-[#2A1708] to-[#11131A] relative">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,107,0,0.35),transparent_65%)]" />
          </div>
          <div className="px-5 pb-6 -mt-10 relative space-y-4">
            <div className="flex items-end gap-3">
              <div className="w-20 h-20 rounded-full border-2 border-[#FF6B00] bg-[#14161D] overflow-hidden flex items-center justify-center shadow-[0_0_20px_rgba(255,107,0,0.45)]">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-2xl font-bold text-[var(--cera-orange-text)]">
                    {(fullName || "C")[0]}
                  </span>
                )}
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg font-bold">{fullName}</h1>
                  {profile?.verificationStatus === "verified" && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" /> Verified Member
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--cera-text-muted)]">
                  {profile?.designation || "CERA Circle Member"} •{" "}
                  {profile?.industry || "General"}
                </p>
                {profile?.location && (
                  <p className="text-[11px] text-[var(--cera-text-subtle)] mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {profile.location}
                  </p>
                )}
              </div>
            </div>

            {profile?.bio && (
              <div className="pt-2 border-t border-[var(--cera-border)] space-y-1">
                <p className="text-xs font-bold">About</p>
                <p className="text-xs text-[var(--cera-text-muted)] leading-relaxed">
                  {profile.bio}
                </p>
              </div>
            )}

            {skills.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold">Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {skills.map((s) => (
                    <span
                      key={s.id}
                      className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-1 text-[11px] font-medium"
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {experiences.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  Experience
                </p>
                <div className="space-y-2">
                  {experiences.map((exp) => (
                    <div
                      key={exp.id}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3"
                    >
                      <p className="text-xs font-bold">{exp.role}</p>
                      <p className="text-xs text-[var(--cera-orange-text)]">
                        {exp.company}
                      </p>
                      <p className="text-[11px] text-[var(--cera-text-muted)]">
                        {exp.startDate || "Start"} –{" "}
                        {exp.isCurrent ? "Present" : exp.endDate || "End"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {portfolio.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold">Portfolio Highlights</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {portfolio.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 space-y-1"
                    >
                      <span className="inline-block rounded-full bg-[#FF6B00]/15 px-2 py-0.5 text-[10px] font-semibold text-[var(--cera-orange-text)]">
                        {p.category}
                      </span>
                      <p className="text-xs font-bold">{p.title}</p>
                      {p.summary && (
                        <p className="text-[11px] text-[var(--cera-text-muted)]">
                          {p.summary}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {achievements.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  Achievements
                </p>
                <div className="flex flex-wrap gap-2">
                  {achievements.map((a) => (
                    <span
                      key={a.id}
                      className="rounded-xl border border-[#FF6B00]/35 bg-[#FF6B00]/10 px-3 py-1.5 text-xs font-semibold"
                    >
                      {a.title}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {verifiedCreds.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Verified Credentials ({verifiedCreds.length})
                </p>
                <div className="space-y-1.5">
                  {verifiedCreds.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs flex items-center justify-between"
                    >
                      <span className="font-semibold">{c.title}</span>
                      <span className="text-[10px] text-emerald-400 font-bold">
                        VERIFIED
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-wrap gap-2">
              <Link
                href={viewerId ? "/circle" : "/login"}
                className="flex-1 text-center rounded-full bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white"
              >
                {viewerId ? "Connect on Circle" : "Sign In to Connect"}
              </Link>
              <Link
                href={viewerId ? "/explore" : "/login"}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-4 py-2 text-xs font-semibold"
              >
                <Compass className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                Explore Offerings
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
