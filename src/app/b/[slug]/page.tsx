import React from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { and, desc, eq, or } from "drizzle-orm";
import { Building2, CheckCircle2, Compass, Globe, MapPin, ShieldCheck } from "lucide-react";
import {
  businessCredentials,
  businesses,
  businessMemberships,
  businessPortfolioItems,
  db,
  exploreListings,
} from "@/db";
import { auth } from "@/lib/auth";
import { CeraWordmark } from "@/components/brand/CeraIcons";

export default async function PublicBusinessProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [biz] = await db
    .select()
    .from(businesses)
    .where(or(eq(businesses.slug, slug), eq(businesses.id, slug)))
    .limit(1);

  if (!biz) {
    notFound();
  }

  const sessionData = await auth.api.getSession({
    headers: await headers(),
  });
  const viewerId = sessionData?.user?.id || null;

  const [portfolio, credentials, activeMembers, publicListings] = await Promise.all([
    db
      .select()
      .from(businessPortfolioItems)
      .where(eq(businessPortfolioItems.businessId, biz.id))
      .orderBy(desc(businessPortfolioItems.createdAt)),
    db
      .select()
      .from(businessCredentials)
      .where(eq(businessCredentials.businessId, biz.id)),
    db
      .select({ id: businessMemberships.id })
      .from(businessMemberships)
      .where(
        and(
          eq(businessMemberships.businessId, biz.id),
          eq(businessMemberships.status, "active")
        )
      ),
    db
      .select()
      .from(exploreListings)
      .where(
        and(
          eq(exploreListings.businessId, biz.id),
          eq(exploreListings.visibility, "public")
        )
      )
      .orderBy(desc(exploreListings.createdAt)),
  ]);

  const verifiedCreds = credentials.filter((c) => c.status === "verified");

  return (
    <div className="min-h-screen bg-[var(--cera-bg)] text-[var(--cera-text)] px-4 py-6">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="hover:opacity-90">
            <CeraWordmark />
          </Link>
          <Link
            href={viewerId ? "/me?section=business" : "/login"}
            className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-surface)] px-4 py-1.5 text-xs font-semibold hover:border-[#FF6B00]/60"
          >
            {viewerId ? "Back to App" : "Sign In"}
          </Link>
        </div>

        <div className="rounded-3xl border border-[var(--cera-border)] bg-[var(--cera-surface)] overflow-hidden">
          <div className="h-28 bg-gradient-to-r from-[#1A120B] via-[#2B1707] to-[#12141A]" />
          <div className="px-5 pb-6 -mt-9 space-y-4">
            <div className="flex items-end gap-3">
              <div className="w-16 h-16 rounded-2xl border-2 border-[#FF6B00] bg-[#14161D] flex items-center justify-center overflow-hidden">
                {biz.logoUrl ? (
                  <img
                    src={biz.logoUrl}
                    alt={biz.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Building2 className="w-7 h-7 text-[var(--cera-orange-text)]" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg font-bold">{biz.name}</h1>
                  {biz.verificationStatus === "verified" && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" /> Verified Business
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--cera-text-muted)]">
                  {biz.industry} {biz.location ? `• ${biz.location}` : ""}
                </p>
              </div>
            </div>

            {biz.shortDescription && (
              <p className="text-xs text-[var(--cera-text-muted)] leading-relaxed">
                {biz.shortDescription}
              </p>
            )}

            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[var(--cera-border)] text-center">
              <div>
                <p className="text-sm font-bold">{biz.establishedYear}</p>
                <p className="text-[10px] text-[var(--cera-text-muted)]">Est.</p>
              </div>
              <div>
                <p className="text-sm font-bold">
                  {Math.max(biz.fteCount, activeMembers.length)}+
                </p>
                <p className="text-[10px] text-[var(--cera-text-muted)]">Team</p>
              </div>
              <div>
                <p className="text-sm font-bold">{portfolio.length}</p>
                <p className="text-[10px] text-[var(--cera-text-muted)]">Projects</p>
              </div>
              <div>
                <p className="text-sm font-bold">{biz.locationsCount}</p>
                <p className="text-[10px] text-[var(--cera-text-muted)]">Locations</p>
              </div>
            </div>

            {biz.serviceCategories.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold">Capabilities & Services</p>
                <div className="flex flex-wrap gap-1.5">
                  {biz.serviceCategories.map((cat) => (
                    <span
                      key={cat}
                      className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-2.5 py-0.5 text-[11px]"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {biz.serviceAreas.length > 0 && (
              <p className="text-xs text-[var(--cera-text-muted)] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                {biz.serviceAreas.join(" • ")}
              </p>
            )}

            {biz.website && (
              <a
                href={biz.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-[var(--cera-orange-text)] hover:underline"
              >
                <Globe className="w-3.5 h-3.5" /> {biz.website}
              </a>
            )}

            {portfolio.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold">Portfolio Highlights</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {portfolio.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3"
                    >
                      <span className="inline-block rounded-full bg-[#FF6B00]/15 px-2 py-0.5 text-[10px] font-semibold text-[var(--cera-orange-text)]">
                        {p.sector}
                      </span>
                      <p className="text-xs font-bold mt-1.5">{p.title}</p>
                      {p.summary && (
                        <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                          {p.summary}
                        </p>
                      )}
                    </div>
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
                <div className="flex flex-wrap gap-1.5">
                  {verifiedCreds.map((c) => (
                    <span
                      key={c.id}
                      className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400"
                    >
                      {c.title}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {publicListings.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  Explore Offerings ({publicListings.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {publicListings.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3"
                    >
                      <span className="inline-block rounded-full bg-[#FF6B00]/15 px-2 py-0.5 text-[10px] font-semibold text-[var(--cera-orange-text)]">
                        {item.category}
                      </span>
                      <p className="text-xs font-bold mt-1.5">{item.title}</p>
                      <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5 line-clamp-2">
                        {item.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-wrap gap-2">
              <Link
                href={viewerId ? "/explore" : "/login"}
                className="flex-1 text-center rounded-full bg-[#FF6B00] px-4 py-2 text-xs font-bold text-white"
              >
                {viewerId ? "Enquire / Connect in Explore" : "Sign In to Enquire"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
