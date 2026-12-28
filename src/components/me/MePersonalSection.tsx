"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronRight,
  Compass,
  Edit3,
  ExternalLink,
  Eye,
  FileBadge2,
  FolderKanban,
  HardDrive,
  Lock,
  MapPin,
  Plus,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import {
  FileUploadButton,
  GlowCard,
  ModalSheet,
  OrangeButton,
  OutlineButton,
  ProgressBar,
  ShareChannelBar,
  StatusBadge,
  SubScreenHeader,
} from "@/components/ui/Primitives";
import { MePayload } from "@/types/cera";
import { LAUNCH_INDUSTRIES } from "@/lib/constants";
import { CeraSignatureEmblem } from "@/components/brand/CeraIcons";
import { AchievementHexBadge } from "@/components/brand/BrandVisuals";
import { MeStoragePanel } from "@/components/me/MeStoragePanel";
import { SkillAutocomplete } from "@/components/ui/SkillAutocomplete";

export type PersonalScreen =
  | "landing"
  | "overview"
  | "edit"
  | "skills"
  | "portfolio"
  | "credentials"
  | "community"
  | "preview"
  | "storage"
  | "preferences";

export function MePersonalSection({
  data,
  screen,
  onNavigate,
  onGoToBusiness,
  onRefresh,
  onToast,
}: {
  data: MePayload;
  screen: PersonalScreen;
  onNavigate: (s: PersonalScreen) => void;
  onGoToBusiness: () => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const profile = data.personal.profile;
  const { skills, experiences, portfolio, achievements, credentials, completeness } =
    data.personal;
  const isPersonalActive = data.activeContext.type === "personal";

  async function switchToPersonalContext() {
    await fetch("/api/v1/me/context", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contextType: "personal", businessId: null }),
    });
    await onRefresh();
    onToast("Switched Active Context to Personal");
  }

  // Edit profile form state
  const [fullName, setFullName] = useState(profile?.fullName || data.user.name);
  const [designation, setDesignation] = useState(profile?.designation || "");
  const [industry, setIndustry] = useState(
    profile?.industry || "Events & Experiences"
  );
  const [location, setLocation] = useState(profile?.location || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(
    profile?.avatarUrl || data.user.image || ""
  );
  const [ambitions, setAmbitions] = useState(profile?.ambitions || "");
  const [profReqs, setProfReqs] = useState(
    profile?.professionalRequirements || ""
  );
  const [savingProfile, setSavingProfile] = useState(false);

  // Quick Skill & Experience modals
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillProf, setNewSkillProf] = useState<
    "expert" | "advanced" | "intermediate"
  >("expert");

  const [expModal, setExpModal] = useState(false);
  const [expCompany, setExpCompany] = useState("");
  const [expRole, setExpRole] = useState("");
  const [expStart, setExpStart] = useState("");
  const [expEnd, setExpEnd] = useState("");
  const [expCurrent, setExpCurrent] = useState(true);
  const [expDesc, setExpDesc] = useState("");

  // Portfolio modal
  const [portModal, setPortModal] = useState(false);
  const [portTitle, setPortTitle] = useState("");
  const [portType, setPortType] = useState<"project" | "video" | "pdf" | "image">(
    "project"
  );
  const [portCategory, setPortCategory] = useState("Case Study");
  const [portSummary, setPortSummary] = useState("");
  const [portUrl, setPortUrl] = useState("");
  const [portMediaUrl, setPortMediaUrl] = useState("");

  // Credential modal
  const [credModal, setCredModal] = useState(false);
  const [credCat, setCredCat] = useState<
    "education" | "certification" | "legal_id" | "other"
  >("certification");
  const [credTitle, setCredTitle] = useState("");
  const [credIssuer, setCredIssuer] = useState("");
  const [credNumber, setCredNumber] = useState("");
  const [credDate, setCredDate] = useState("");
  const [credDocName, setCredDocName] = useState("");

  // Community sub-tab (Screen 07)
  const [commTab, setCommTab] = useState<"activity" | "contributions" | "network">(
    "activity"
  );

  // Achievements & Share modals
  const [achModal, setAchModal] = useState(false);
  const [achTitle, setAchTitle] = useState("");
  const [achDesc, setAchDesc] = useState("");
  const [achBadge, setAchBadge] = useState("impact");
  const [shareModal, setShareModal] = useState(false);

  async function saveProfileChanges(e?: React.FormEvent) {
    e?.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/v1/me/personal", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          designation,
          industry,
          location,
          bio,
          avatarUrl,
          ambitions,
          professionalRequirements: profReqs,
        }),
      });
      if (res.ok) {
        await onRefresh();
        onToast("Personal profile saved");
        if (screen === "edit") onNavigate("overview");
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function addSkill() {
    if (!newSkillName.trim()) return;
    await fetch("/api/v1/me/personal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_skill",
        name: newSkillName.trim(),
        proficiency: newSkillProf,
      }),
    });
    setNewSkillName("");
    await onRefresh();
    onToast("Skill added");
  }

  async function deleteSkill(id: string) {
    await fetch("/api/v1/me/personal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_skill", id }),
    });
    await onRefresh();
  }

  async function addExperience(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/v1/me/personal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_experience",
        company: expCompany,
        role: expRole,
        startDate: expStart,
        endDate: expEnd,
        isCurrent: expCurrent,
        description: expDesc,
      }),
    });
    setExpModal(false);
    setExpCompany("");
    setExpRole("");
    setExpDesc("");
    await onRefresh();
    onToast("Experience added");
  }

  async function addPortfolio(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/v1/me/personal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_portfolio",
        title: portTitle,
        mediaType: portType,
        category: portCategory,
        summary: portSummary,
        mediaUrl: portMediaUrl,
        externalUrl: portUrl,
      }),
    });
    setPortModal(false);
    setPortTitle("");
    setPortSummary("");
    setPortUrl("");
    setPortMediaUrl("");
    await onRefresh();
    onToast("Portfolio item published to profile");
  }

  async function addCredential(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/v1/me/personal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_credential",
        category: credCat,
        title: credTitle,
        issuer: credIssuer,
        credentialNumber: credNumber,
        issueDate: credDate,
        documentName: credDocName,
      }),
    });
    setCredModal(false);
    setCredTitle("");
    setCredIssuer("");
    setCredNumber("");
    setCredDocName("");
    await onRefresh();
    onToast("Credential submitted for review");
  }

  function shareProfile() {
    setShareModal(true);
  }

  async function addAchievement(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/v1/me/personal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_achievement",
        title: achTitle,
        badgeKey: achBadge,
        description: achDesc,
      }),
    });
    setAchModal(false);
    setAchTitle("");
    setAchDesc("");
    await onRefresh();
    onToast("Achievement badge added");
  }

  const shareModalNode = (
    <ModalSheet
      open={shareModal}
      onClose={() => setShareModal(false)}
      title="Share Your Profile"
      subtitle="Share your CERA Circle identity via WhatsApp, Email, Link, or installed apps."
    >
      <ShareChannelBar
        title={`${fullName || data.user.name} on CERA Circle`}
        message={`Connect with ${fullName || data.user.name}${
          designation ? ` (${designation})` : ""
        } on CERA Circle:`}
        url={`${
          typeof window !== "undefined" ? window.location.origin : ""
        }/u/${data.user.id}`}
        onCopied={(msg) => onToast(msg)}
      />
    </ModalSheet>
  );

  // Screen 09 / My Storage
  if (screen === "storage") {
    if (!isPersonalActive) {
      return (
        <div className="space-y-4">
          <SubScreenHeader
            title="My Storage & File Versioning"
            subtitle="Private Personal Storage • Strictly separated from Business records"
            onBack={() => onNavigate("landing")}
          />
          <GlowCard glow className="p-5 space-y-3 text-center">
            <div className="w-11 h-11 rounded-2xl bg-[#FF6B00]/15 border border-[#FF6B00]/45 flex items-center justify-center mx-auto text-[var(--cera-orange-text)]">
              <Lock className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold">Personal Storage Locked While Business Context Is Active</p>
            <p className="text-xs text-[var(--cera-text-muted)] max-w-md mx-auto">
              You are currently viewing a Business workspace context. Switch Active Context to Personal to inspect or upload private Personal files without mixing records.
            </p>
            <OrangeButton onClick={switchToPersonalContext} className="mx-auto">
              Switch to Personal Context & Unlock
            </OrangeButton>
          </GlowCard>
        </div>
      );
    }
    return (
      <MeStoragePanel
        files={data.storage}
        contextType="personal"
        businessId={null}
        storageProvider={data.storageProvider}
        onBack={() => onNavigate("landing")}
        onRefresh={onRefresh}
        onToast={onToast}
      />
    );
  }

  // Screen 08: Public Profile Preview
  if (screen === "preview") {
    const visibility = data.control.settings?.profileVisibility || "circle_members";
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Public Profile Preview"
          subtitle={`Reflects customer-facing fields (Visibility: ${visibility.replace(/_/g, " ")})`}
          onBack={() => onNavigate("landing")}
          rightSlot={
            <div className="flex items-center gap-2">
              <Link
                href={`/u/${data.user.id}`}
                target="_blank"
                className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-1.5 text-xs font-semibold hover:border-[#FF6B00]/60"
              >
                Live Page ↗
              </Link>
              <OutlineButton onClick={shareProfile}>
                <Share2 className="w-3.5 h-3.5" /> Share
              </OutlineButton>
            </div>
          }
        />

        <GlowCard glow className="overflow-hidden">
          <div className="h-32 relative overflow-hidden bg-[#12141C]">
            <img
              src="/images/cera/hero-skyline.jpg"
              alt="Profile cover skyline"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0F16] via-black/30 to-transparent" />
          </div>
          <div className="px-5 pb-5 -mt-10 relative space-y-4">
            <div className="flex items-end justify-between gap-3">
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
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold">{fullName}</h3>
                    {profile?.verificationStatus === "verified" ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--cera-orange-text)]" />
                    ) : (
                      <StatusBadge
                        label={
                          profile?.verificationStatus === "pending"
                            ? "Review Pending"
                            : "Unverified"
                        }
                        tone={
                          profile?.verificationStatus === "pending"
                            ? "amber"
                            : "neutral"
                        }
                      />
                    )}
                  </div>
                  <p className="text-xs text-[var(--cera-text-muted)]">
                    {designation || "CERA Circle Member"}
                  </p>
                  <p className="text-[11px] text-[var(--cera-text-subtle)] mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {location || "Location not set"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <OrangeButton
                onClick={() =>
                  onToast(
                    "Preview mode: public visitors use this button to send connection requests on Circle."
                  )
                }
                className="py-2 text-xs"
              >
                Connect
              </OrangeButton>
              <Link
                href="/work"
                className="inline-flex items-center justify-center rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] py-2 text-xs font-semibold hover:border-[#FF6B00]/60"
              >
                View Work
              </Link>
            </div>
            <Link
              href="/explore"
              className="w-full flex items-center justify-center gap-2 rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] py-2 text-xs font-semibold hover:border-[#FF6B00]/60"
            >
              <Compass className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" /> Explore Offerings
            </Link>

            <div className="pt-2 border-t border-[var(--cera-border)] space-y-2">
              <p className="text-xs font-bold">About</p>
              <p className="text-xs text-[var(--cera-text-muted)] leading-relaxed">
                {bio ||
                  "Add a concise professional summary in Edit Profile so people and businesses can discover your strengths."}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold">Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {skills.length === 0 ? (
                  <span className="text-xs text-[var(--cera-text-muted)]">
                    No skills listed yet
                  </span>
                ) : (
                  skills.map((s) => (
                    <span
                      key={s.id}
                      className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-1 text-[11px] font-medium"
                    >
                      {s.name}
                    </span>
                  ))
                )}
              </div>
            </div>

            {portfolio.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">Portfolio Highlights</p>
                  <button
                    type="button"
                    onClick={() => onNavigate("portfolio")}
                    className="text-[11px] font-semibold text-[var(--cera-orange-text)] hover:underline cursor-pointer"
                  >
                    View All →
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {portfolio.slice(0, 3).map((p, idx) => {
                    const fallbackThumb =
                      idx % 3 === 0
                        ? "/images/cera/portfolio-wave.jpg"
                        : idx % 3 === 1
                        ? "/images/explore/demo-anchor.jpg"
                        : "/images/cera/hero-skyline.jpg";
                    return (
                      <div
                        key={p.id}
                        className="group relative rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] overflow-hidden"
                      >
                        <div className="relative h-24 w-full">
                          <img
                            src={
                              p.mediaUrl && p.mediaType === "image"
                                ? p.mediaUrl
                                : fallbackThumb
                            }
                            alt={p.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                          <span className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-lg bg-black/75 border border-white/25 flex items-center justify-center text-white">
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </div>
                        <div className="p-2">
                          <p className="text-[11px] font-bold truncate">{p.title}</p>
                          <p className="text-[10px] text-[var(--cera-text-muted)] truncate">
                            {p.category}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </GlowCard>
        {shareModalNode}
      </div>
    );
  }

  // Screen 03: Personal Editing
  if (screen === "edit") {
    return (
      <form onSubmit={saveProfileChanges} className="space-y-4">
        <SubScreenHeader
          title="Edit Personal Profile"
          subtitle="Update your identity, headline, industry and professional summary."
          onBack={() => onNavigate("overview")}
        />

        <GlowCard className="p-4 flex items-center gap-4">
          <div className="w-16 h-16 rounded-full border-2 border-[#FF6B00] bg-[var(--cera-nested-bg)] overflow-hidden flex items-center justify-center shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
            ) : (
              <span className="text-xl font-bold text-[var(--cera-orange-text)]">
                {(fullName || "C")[0]}
              </span>
            )}
          </div>
          <div className="space-y-2">
            <p className="text-xs font-bold">Profile Photo</p>
            <FileUploadButton
              label="Upload Photo (JPG/PNG)"
              accept="image/*"
              bucketType="public"
              category="avatars"
              contextType="personal"
              onUploaded={async (up) => {
                if (up.publicUrl) {
                  setAvatarUrl(up.publicUrl);
                  onToast("Photo uploaded — click Save Changes to apply");
                }
              }}
            />
          </div>
        </GlowCard>

        <GlowCard className="p-4 space-y-3.5">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--cera-text-muted)]">
              Full Name *
            </span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--cera-text-muted)]">
              Designation / Profession
            </span>
            <input
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="e.g. Product Manager, Creative Producer"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cera-text-muted)]">
                Primary Industry
              </span>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
              >
                {LAUNCH_INDUSTRIES.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cera-text-muted)]">
                Location
              </span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru, India"
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between">
              <span className="text-xs font-medium text-[var(--cera-text-muted)]">
                About / Bio
              </span>
              <span className="text-[11px] text-[var(--cera-text-subtle)]">
                {bio.length} / 300
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Summarize your expertise, work focus, and outcomes you deliver..."
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
            />
          </label>
        </GlowCard>

        <div className="flex items-center gap-3">
          <OutlineButton
            onClick={() => onNavigate("overview")}
            className="flex-1"
          >
            Cancel
          </OutlineButton>
          <OrangeButton
            type="submit"
            loading={savingProfile}
            className="flex-1"
          >
            Save Changes
          </OrangeButton>
        </div>
      </form>
    );
  }

  // Screen 04: Skills & Experience
  if (screen === "skills") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Skills & Experience"
          subtitle="Manage expertise proficiency levels and your career timeline."
          onBack={() => onNavigate("overview")}
        />

        <GlowCard glow className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Skills</h3>
            <span className="text-xs text-[var(--cera-text-muted)]">
              {skills.length} listed
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <div
                key={s.id}
                className="inline-flex items-center gap-2 rounded-full border border-[#FF6B00]/45 bg-[#FF6B00]/10 px-3 py-1 text-xs"
              >
                <span className="font-medium text-[var(--cera-text)]">{s.name}</span>
                <span className="text-[10px] uppercase text-[var(--cera-orange-text)]">
                  {s.proficiency}
                </span>
                <button
                  type="button"
                  onClick={() => deleteSkill(s.id)}
                  className="text-[var(--cera-text-muted)] hover:text-rose-400 cursor-pointer"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <SkillAutocomplete
              value={newSkillName}
              onChange={setNewSkillName}
              existingSkills={skills.map((s) => s.name)}
              industries={profile?.selectedIndustries ?? []}
              onSelectSkill={(skillName) => setNewSkillName(skillName)}
              placeholder="Add skill (e.g. Product Strategy)"
              className="py-2"
            />
            <select
              value={newSkillProf}
              onChange={(e) =>
                setNewSkillProf(
                  e.target.value as "expert" | "advanced" | "intermediate"
                )
              }
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            >
              <option value="expert">Expert</option>
              <option value="advanced">Advanced</option>
              <option value="intermediate">Intermediate</option>
            </select>
            <OrangeButton onClick={addSkill} className="px-4 py-2 text-xs">
              + Add Skill
            </OrangeButton>
          </div>
        </GlowCard>

        <GlowCard className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Career Timeline & Experience</h3>
            <button
              type="button"
              onClick={() => setExpModal(true)}
              className="text-xs font-semibold text-[var(--cera-orange-text)] hover:underline cursor-pointer"
            >
              + Add Experience
            </button>
          </div>

          {experiences.length === 0 ? (
            <p className="text-xs text-[var(--cera-text-muted)] py-4 text-center">
              No roles added yet. Add your current or past roles to build
              credibility.
            </p>
          ) : (
            <div className="space-y-3 border-l-2 border-[#FF6B00]/40 pl-4 ml-1">
              {experiences.map((exp) => (
                <div
                  key={exp.id}
                  className="relative rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3"
                >
                  <span className="absolute -left-[22px] top-4 w-2.5 h-2.5 rounded-full bg-[#FF6B00] shadow-[0_0_8px_#FF6B00]" />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold">{exp.role}</p>
                      <p className="text-xs text-[var(--cera-orange-text)]">{exp.company}</p>
                      <p className="text-[11px] text-[var(--cera-text-muted)]">
                        {exp.startDate || "Start"} –{" "}
                        {exp.isCurrent ? "Present" : exp.endDate || "End"}
                      </p>
                      {exp.description && (
                        <p className="text-xs text-[var(--cera-text-muted)] mt-1.5">
                          {exp.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/v1/me/personal", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            action: "delete_experience",
                            id: exp.id,
                          }),
                        });
                        await onRefresh();
                      }}
                      className="text-[var(--cera-text-subtle)] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlowCard>

        <ModalSheet
          open={expModal}
          onClose={() => setExpModal(false)}
          title="Add Experience"
        >
          <form onSubmit={addExperience} className="space-y-3">
            <input
              required
              value={expRole}
              onChange={(e) => setExpRole(e.target.value)}
              placeholder="Role / Title (e.g. Product Manager)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <input
              required
              value={expCompany}
              onChange={(e) => setExpCompany(e.target.value)}
              placeholder="Company / Organisation"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={expStart}
                onChange={(e) => setExpStart(e.target.value)}
                placeholder="Start (e.g. Mar 2022)"
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
              <input
                disabled={expCurrent}
                value={expCurrent ? "Present" : expEnd}
                onChange={(e) => setExpEnd(e.target.value)}
                placeholder="End (e.g. Dec 2025)"
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none disabled:opacity-50"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--cera-text-muted)]">
              <input
                type="checkbox"
                checked={expCurrent}
                onChange={(e) => setExpCurrent(e.target.checked)}
                className="accent-[#FF6B00]"
              />
              I currently work here
            </label>
            <textarea
              rows={2}
              value={expDesc}
              onChange={(e) => setExpDesc(e.target.value)}
              placeholder="Key achievements & deliverables..."
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <OrangeButton type="submit" className="w-full">
              Save Experience
            </OrangeButton>
          </form>
        </ModalSheet>
      </div>
    );
  }

  // Screen 05: Portfolio & Achievements
  if (screen === "portfolio") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Portfolio & Achievements"
          subtitle="Showcase work samples, case studies, videos, and recognitions."
          onBack={() => onNavigate("overview")}
          rightSlot={
            <OrangeButton
              onClick={() => setPortModal(true)}
              className="px-3.5 py-1.5 text-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Add Portfolio
            </OrangeButton>
          }
        />

        {/* Analytics Strip */}
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: "Total Items", val: portfolio.length },
            {
              label: "Videos",
              val: portfolio.filter((p) => p.mediaType === "video").length,
            },
            {
              label: "Case Studies",
              val: portfolio.filter((p) => p.mediaType === "pdf" || p.mediaType === "project").length,
            },
            { label: "Badges", val: achievements.length },
          ].map((stat) => (
            <GlowCard key={stat.label} className="p-3 text-center">
              <p className="text-base font-bold text-[var(--cera-orange-text)] tabular-nums">
                {stat.val}
              </p>
              <p className="text-[10px] text-[var(--cera-text-muted)]">
                {stat.label}
              </p>
            </GlowCard>
          ))}
        </div>

        {/* Community Portfolio Highlights (Community Flow Screen 24) */}
        <GlowCard className="p-4 space-y-3 border-[#FF6B00]/25">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold">Community Portfolio</p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                Verified Arena wins, workshop contributions &amp; meetup attendance
              </p>
            </div>
            <Link
              href="/"
              className="text-[11px] font-semibold text-[var(--cera-orange-text)] hover:underline whitespace-nowrap"
            >
              View Community →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              {
                title: "Folded Light",
                badge: "Jury winner",
                img: "/images/seed/arena-folded-light.jpg",
              },
              {
                title: "Stage Lighting Lab",
                badge: "Contributor",
                img: "/images/seed/meetup-lighting-lab.jpg",
              },
              {
                title: "Sunday Poha Meet",
                badge: "Attendance verified",
                img: "/images/seed/meetup-poha-meet.jpg",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="overflow-hidden rounded-xl border border-white/10 bg-[#0E1118]"
              >
                <img
                  src={item.img}
                  alt={item.title}
                  className="w-full h-24 object-cover"
                />
                <div className="p-2.5">
                  <p className="text-xs font-bold truncate">{item.title}</p>
                  <p className="text-[10px] text-[var(--cera-orange-text)] font-semibold mt-0.5">
                    {item.badge}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </GlowCard>

        {/* Portfolio Grid (Uploaded Image 2 + ME Screen 05 style with [↗] link icon) */}
        {portfolio.length === 0 ? (
          <GlowCard className="p-6 text-center space-y-2">
            <FolderKanban className="w-7 h-7 text-[var(--cera-orange-text)] mx-auto" />
            <p className="text-sm font-semibold">No portfolio items yet</p>
            <p className="text-xs text-[var(--cera-text-muted)]">
              Add case studies, decks, videos, or project highlights.
            </p>
          </GlowCard>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {portfolio.map((item, idx) => {
              const fallbackThumb =
                idx % 3 === 0
                  ? "/images/cera/portfolio-wave.jpg"
                  : idx % 3 === 1
                  ? "/images/explore/demo-anchor.jpg"
                  : "/images/cera/hero-skyline.jpg";
              const thumbSrc =
                item.mediaUrl && item.mediaType === "image"
                  ? item.mediaUrl
                  : fallbackThumb;
              return (
                <GlowCard key={item.id} className="overflow-hidden flex flex-col">
                  <div className="relative h-32 w-full bg-[#0E1118]">
                    <img
                      src={thumbSrc}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                    <span className="absolute top-2 left-2">
                      <StatusBadge label={item.category} tone="orange" />
                    </span>
                    {item.externalUrl && (
                      <a
                        href={item.externalUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Open external link"
                        className="absolute bottom-2 right-2 w-7 h-7 rounded-lg bg-black/75 border border-white/25 flex items-center justify-center text-white hover:border-[#FF6B00]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                  <div className="p-3.5 flex items-start justify-between gap-2 flex-1">
                    <div>
                      <p className="text-sm font-bold">{item.title}</p>
                      <p className="text-xs text-[var(--cera-text-muted)] mt-0.5">
                        {item.summary}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/v1/me/personal", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            action: "delete_portfolio",
                            id: item.id,
                          }),
                        });
                        await onRefresh();
                      }}
                      className="text-[var(--cera-text-subtle)] hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </GlowCard>
              );
            })}
          </div>
        )}

        {/* Achievements & Badges Section — Hexagonal Golden Medallions (Image 1) */}
        <GlowCard className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold">
              Achievements ({achievements.length})
            </p>
            <button
              type="button"
              onClick={() => setAchModal(true)}
              className="text-xs font-semibold text-[var(--cera-orange-text)] hover:underline cursor-pointer"
            >
              + Add Achievement
            </button>
          </div>
          {achievements.length === 0 ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-4 gap-2 opacity-60">
                <AchievementHexBadge
                  badgeType="impact"
                  title="Product Impact"
                  onClick={() => {
                    setAchBadge("impact");
                    setAchTitle("Product Impact");
                    setAchModal(true);
                  }}
                />
                <AchievementHexBadge
                  badgeType="leadership"
                  title="Team Leadership"
                  onClick={() => {
                    setAchBadge("leadership");
                    setAchTitle("Team Leadership");
                    setAchModal(true);
                  }}
                />
                <AchievementHexBadge
                  badgeType="innovation"
                  title="Innovation Award"
                  onClick={() => {
                    setAchBadge("innovation");
                    setAchTitle("Innovation Award");
                    setAchModal(true);
                  }}
                />
                <AchievementHexBadge
                  badgeType="contributor"
                  title="Top Contributor"
                  onClick={() => {
                    setAchBadge("contributor");
                    setAchTitle("Top Contributor");
                    setAchModal(true);
                  }}
                />
              </div>
              <p className="text-[11px] text-[var(--cera-text-muted)] text-center">
                Tap any medallion above or click + Add Achievement to save your milestones.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {achievements.map((ach) => (
                <div key={ach.id} className="relative group">
                  <AchievementHexBadge
                    badgeType={ach.badgeKey}
                    title={ach.title}
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/v1/me/personal", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "delete_achievement",
                          id: ach.id,
                        }),
                      });
                      await onRefresh();
                    }}
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/70 text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    aria-label="Delete achievement"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </GlowCard>

        {/* Project Highlights visual row (matching Uploaded Image 1 bottom) */}
        <GlowCard
          onClick={() => onNavigate("overview")}
          className="p-3.5 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/images/cera/hero-skyline.jpg"
              alt="Project Highlight"
              className="w-14 h-12 rounded-xl object-cover border border-[var(--cera-border)] shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">
                {portfolio[0]?.title || "Project Highlights"}
              </p>
              <p className="text-[11px] text-[var(--cera-text-muted)] truncate">
                {portfolio[0]?.summary || "Showcase verified outcomes & case studies"}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)] shrink-0" />
        </GlowCard>

        <ModalSheet
          open={achModal}
          onClose={() => setAchModal(false)}
          title="Add Achievement / Badge"
        >
          <form onSubmit={addAchievement} className="space-y-3">
            <select
              value={achBadge}
              onChange={(e) => setAchBadge(e.target.value)}
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            >
              <option value="impact">Product Impact</option>
              <option value="leadership">Team Leadership</option>
              <option value="innovation">Innovation Award</option>
              <option value="contributor">Top Contributor</option>
            </select>
            <input
              required
              value={achTitle}
              onChange={(e) => setAchTitle(e.target.value)}
              placeholder="Achievement Title (e.g. Best Launch Production 2025)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <textarea
              rows={2}
              value={achDesc}
              onChange={(e) => setAchDesc(e.target.value)}
              placeholder="Short context or recognition note..."
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <OrangeButton type="submit" className="w-full">
              Save Achievement
            </OrangeButton>
          </form>
        </ModalSheet>

        <ModalSheet
          open={portModal}
          onClose={() => setPortModal(false)}
          title="Add Portfolio Item"
        >
          <form onSubmit={addPortfolio} className="space-y-3">
            <input
              required
              value={portTitle}
              onChange={(e) => setPortTitle(e.target.value)}
              placeholder="Project or Case Study Title"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={portType}
                onChange={(e) =>
                  setPortType(
                    e.target.value as "project" | "video" | "pdf" | "image"
                  )
                }
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              >
                <option value="project">Live Project</option>
                <option value="pdf">Case Study / PDF</option>
                <option value="video">Product Video</option>
                <option value="image">Design / Visual</option>
              </select>
              <input
                value={portCategory}
                onChange={(e) => setPortCategory(e.target.value)}
                placeholder="Category"
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
            </div>
            <textarea
              rows={2}
              value={portSummary}
              onChange={(e) => setPortSummary(e.target.value)}
              placeholder="Brief outcome and your contribution..."
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <input
              value={portUrl}
              onChange={(e) => setPortUrl(e.target.value)}
              placeholder="External URL (optional)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <FileUploadButton
              label="Attach Portfolio Media"
              bucketType="public"
              category="portfolio"
              contextType="personal"
              onUploaded={(up) => {
                if (up.publicUrl) setPortMediaUrl(up.publicUrl);
                onToast(`Attached ${up.fileName}`);
              }}
            />
            <OrangeButton type="submit" className="w-full">
              Save Portfolio Item
            </OrangeButton>
          </form>
        </ModalSheet>
      </div>
    );
  }

  // Screen 06: Credentials & Verification
  if (screen === "credentials") {
    const hasDocs = credentials.length > 0;
    const isVerified = profile?.verificationStatus === "verified";
    const stepPct = isVerified ? 100 : hasDocs ? 75 : 40;

    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Credentials & Verification"
          subtitle="Evidence-backed qualifications and identity documents. No automatic or fake verification badges."
          onBack={() => onNavigate("overview")}
        />

        <GlowCard glow className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold">Identity Verification Progress</p>
            <StatusBadge
              label={
                isVerified
                  ? "Verified Member"
                  : hasDocs
                  ? "Pending Review"
                  : "Action Needed"
              }
              tone={isVerified ? "green" : hasDocs ? "amber" : "neutral"}
            />
          </div>
          <ProgressBar value={stepPct} label="Verification Readiness" />
          <div className="grid grid-cols-4 gap-1 text-center text-[10px] text-[var(--cera-text-muted)] pt-1">
            <span className="text-emerald-400 font-semibold">1. Profile ✓</span>
            <span className="text-emerald-400 font-semibold">2. Identity ✓</span>
            <span className={hasDocs ? "text-emerald-400 font-semibold" : ""}>
              3. Documents {hasDocs ? "✓" : ""}
            </span>
            <span className={isVerified ? "text-emerald-400 font-semibold" : ""}>
              4. Review {isVerified ? "✓" : ""}
            </span>
          </div>
        </GlowCard>

        <div className="flex justify-end">
          <OrangeButton
            onClick={() => setCredModal(true)}
            className="w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" /> Upload Document / Credential
          </OrangeButton>
        </div>

        <div className="space-y-2.5">
          {credentials.length === 0 ? (
            <GlowCard className="p-6 text-center space-y-1.5">
              <FileBadge2 className="w-7 h-7 text-[var(--cera-orange-text)] mx-auto" />
              <p className="text-sm font-semibold">No credentials submitted</p>
              <p className="text-xs text-[var(--cera-text-muted)]">
                Add education, certifications, or legal IDs for genuine human
                verification.
              </p>
            </GlowCard>
          ) : (
            credentials.map((c) => (
              <GlowCard key={c.id} className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold">{c.title}</p>
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    {c.category.replace(/_/g, " ").toUpperCase()} •{" "}
                    {c.issuer || "Self-submitted"}
                    {c.documentName ? ` • ${c.documentName}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    label={c.status.replace(/_/g, " ")}
                    tone={
                      c.status === "verified"
                        ? "green"
                        : c.status === "rejected"
                        ? "red"
                        : "amber"
                    }
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/v1/me/personal", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "delete_credential",
                          id: c.id,
                        }),
                      });
                      await onRefresh();
                    }}
                    className="text-[var(--cera-text-subtle)] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </GlowCard>
            ))
          )}
        </div>

        <ModalSheet
          open={credModal}
          onClose={() => setCredModal(false)}
          title="Submit Credential for Review"
          subtitle="Stored privately in encrypted storage; never exposed publicly."
        >
          <form onSubmit={addCredential} className="space-y-3">
            <select
              value={credCat}
              onChange={(e) =>
                setCredCat(
                  e.target.value as
                    | "education"
                    | "certification"
                    | "legal_id"
                    | "other"
                )
              }
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-xs text-[var(--cera-text)] outline-none"
            >
              <option value="education">Education</option>
              <option value="certification">Professional Certification</option>
              <option value="legal_id">Legal ID / PAN / GST / Passport</option>
              <option value="other">Other Work Sample / Reference</option>
            </select>
            <input
              required
              value={credTitle}
              onChange={(e) => setCredTitle(e.target.value)}
              placeholder="Title (e.g. PMP Certification or B.Tech CS)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <input
              value={credIssuer}
              onChange={(e) => setCredIssuer(e.target.value)}
              placeholder="Issuing Authority / University"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={credNumber}
                onChange={(e) => setCredNumber(e.target.value)}
                placeholder="ID / Certificate No."
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
              <input
                value={credDate}
                onChange={(e) => setCredDate(e.target.value)}
                placeholder="Issue Year (e.g. 2024)"
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
            </div>
            <FileUploadButton
              label={
                credDocName ? `Attached: ${credDocName}` : "Upload Private Proof PDF/Image"
              }
              bucketType="private"
              category="credentials"
              contextType="personal"
              onUploaded={(up) => {
                setCredDocName(up.fileName);
                onToast(`Document ${up.fileName} uploaded privately`);
              }}
            />
            <OrangeButton type="submit" className="w-full">
              Submit for Verification
            </OrangeButton>
          </form>
        </ModalSheet>
      </div>
    );
  }

  // Screen 07: Community & Contributions
  if (screen === "community") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Community & Contributions"
          subtitle="Your Circle presence, Explore contributions, and engagement summary."
          onBack={() => onNavigate("overview")}
        />

        <div className="grid grid-cols-3 rounded-full bg-[var(--cera-surface)] p-1 border border-[var(--cera-border)]">
          {(["activity", "contributions", "network"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setCommTab(t)}
              className={`rounded-full py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                commTab === t
                  ? "bg-[#FF6B00] text-white"
                  : "text-[var(--cera-text-muted)]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <GlowCard className="p-3 text-center">
            <p className="text-lg font-bold tabular-nums">
              {profile?.connectionsCount || 0}
            </p>
            <p className="text-[11px] text-[var(--cera-text-muted)]">
              Connections
            </p>
          </GlowCard>
          <GlowCard className="p-3 text-center">
            <p className="text-lg font-bold tabular-nums">
              {profile?.followingCount || 0}
            </p>
            <p className="text-[11px] text-[var(--cera-text-muted)]">
              Following
            </p>
          </GlowCard>
          <GlowCard className="p-3 text-center">
            <p className="text-lg font-bold tabular-nums">
              {profile?.followersCount || 0}
            </p>
            <p className="text-[11px] text-[var(--cera-text-muted)]">
              Followers
            </p>
          </GlowCard>
        </div>

        <GlowCard glow className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CeraSignatureEmblem size={36} glow />
            <div>
              <p className="text-sm font-bold">Circle & Explore Contributions</p>
              <p className="text-xs text-[var(--cera-text-muted)]">
                {data.workspace.listings.length} active offerings / drafts
              </p>
            </div>
          </div>
          <Link
            href="/explore"
            className="text-xs font-semibold text-[var(--cera-orange-text)] hover:underline"
          >
            Contribute →
          </Link>
        </GlowCard>

        <GlowCard className="p-4 space-y-2.5">
          <p className="text-xs font-bold">
            {commTab === "activity"
              ? "Recent Activity"
              : commTab === "contributions"
              ? "Explore Offerings & Ideas"
              : "Network Summary"}
          </p>
          {data.workspace.listings.length === 0 ? (
            <p className="text-xs text-[var(--cera-text-muted)]">
              No public contributions yet. Visit Explore → Contribute to submit a
              service, skill, template, or idea.
            </p>
          ) : (
            data.workspace.listings.map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3"
              >
                <div>
                  <p className="text-xs font-bold">{l.title}</p>
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    {l.ecosystemId} • {l.category}
                  </p>
                </div>
                <StatusBadge label={l.status.replace(/_/g, " ")} tone="amber" />
              </div>
            ))
          )}
        </GlowCard>
      </div>
    );
  }

  // Personal Preferences (CC-L04 §03)
  if (screen === "preferences") {
    return (
      <form onSubmit={saveProfileChanges} className="space-y-4">
        <SubScreenHeader
          title="Personal Preferences & Ambitions"
          subtitle="Guide discovery and personal growth opportunities (CC-L04)."
          onBack={() => onNavigate("overview")}
        />
        <GlowCard className="p-4 space-y-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--cera-text-muted)]">
              Career Ambitions & Focus Areas
            </span>
            <textarea
              rows={3}
              value={ambitions}
              onChange={(e) => setAmbitions(e.target.value)}
              placeholder="e.g. Lead flagship corporate launch productions across India & UAE"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--cera-text-muted)]">
              Professional Requirements / What You Look For
            </span>
            <textarea
              rows={3}
              value={profReqs}
              onChange={(e) => setProfReqs(e.target.value)}
              placeholder="e.g. Trusted AV vendors, creative directors, modular fabrication partners"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
            />
          </label>
          <OrangeButton type="submit" loading={savingProfile} className="w-full">
            Save Preferences
          </OrangeButton>
        </GlowCard>
      </form>
    );
  }

  // Screen 02: Personal Overview
  if (screen === "overview") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Personal Profile"
          subtitle="Complete personal and professional identity."
          onBack={() => onNavigate("landing")}
          rightSlot={
            <OutlineButton onClick={shareProfile}>
              <Share2 className="w-3.5 h-3.5" />
            </OutlineButton>
          }
        />

        <GlowCard className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold">About</p>
            <button
              type="button"
              onClick={() => onNavigate("edit")}
              className="text-xs font-semibold text-[var(--cera-orange-text)] hover:underline cursor-pointer"
            >
              Edit
            </button>
          </div>
          <p className="text-xs text-[var(--cera-text-muted)] leading-relaxed">
            {bio || "No bio added yet. Tap Edit to describe your work and experience."}
          </p>
        </GlowCard>

        <GlowCard
          onClick={() => onNavigate("skills")}
          className="p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold">Key Skills ({skills.length})</p>
            <span className="text-xs text-[var(--cera-orange-text)] font-semibold">Manage →</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {skills.slice(0, 6).map((s) => (
              <span
                key={s.id}
                className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-1 text-[11px]"
              >
                {s.name}
              </span>
            ))}
            {skills.length === 0 && (
              <span className="text-xs text-[var(--cera-text-muted)]">
                Tap to add skills & proficiency
              </span>
            )}
          </div>
        </GlowCard>

        <GlowCard
          onClick={() => onNavigate("skills")}
          className="p-4 flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-bold">
              Experience Highlights ({experiences.length})
            </p>
            <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
              {experiences[0]
                ? `${experiences[0].role} at ${experiences[0].company}`
                : "Add your career timeline & roles"}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)]" />
        </GlowCard>

        <GlowCard
          onClick={() => onNavigate("portfolio")}
          className="p-4 flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-bold">
              Portfolio & Achievements ({portfolio.length})
            </p>
            <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
              Upload case studies, videos & documents
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)]" />
        </GlowCard>

        <GlowCard
          onClick={() => onNavigate("credentials")}
          className="p-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[var(--cera-orange-text)]" />
            <div>
              <p className="text-xs font-bold">Credentials & Verification</p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                {credentials.filter((c) => c.status === "verified").length} Verified
                • {credentials.length} Total
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)]" />
        </GlowCard>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <GlowCard
            onClick={() => onNavigate("community")}
            className="p-4 flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-[var(--cera-orange-text)]" />
              <div>
                <p className="text-xs font-bold">Community & Network</p>
                <p className="text-[11px] text-[var(--cera-text-muted)]">
                  Connections & Explore activity
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)]" />
          </GlowCard>

          <GlowCard
            onClick={() => onNavigate("preferences")}
            className="p-4 flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[var(--cera-orange-text)]" />
              <div>
                <p className="text-xs font-bold">Interests & Ambitions</p>
                <p className="text-[11px] text-[var(--cera-text-muted)]">
                  Discovery & growth preferences
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)]" />
          </GlowCard>
        </div>
        {shareModalNode}
      </div>
    );
  }

  // Screen 01: ME Landing (Personal Tab Root)
  return (
    <div className="space-y-4">
      <GlowCard className="p-4 space-y-3.5">
        <div className="flex items-center gap-3.5">
          <div className="w-16 h-16 rounded-full border-2 border-[#FF6B00] bg-[var(--cera-nested-bg)] overflow-hidden flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(255,107,0,0.35)]">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xl font-bold text-[var(--cera-orange-text)]">
                {(fullName || data.user.name || "C")[0]}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold truncate">
                {fullName || data.user.name}
              </h2>
              {profile?.verificationStatus === "verified" ? (
                <StatusBadge label="Verified Member" tone="green" />
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate("credentials")}
                  className="cursor-pointer hover:opacity-90"
                  title="Submit credentials to verify your identity"
                >
                  <StatusBadge
                    label={
                      profile?.verificationStatus === "pending"
                        ? "Verification Pending"
                        : "Unverified • Verify →"
                    }
                    tone="amber"
                  />
                </button>
              )}
            </div>
            <p className="text-xs text-[var(--cera-text-muted)] truncate">
              {designation || "Add your profession or headline"}
            </p>
            <p className="text-[11px] text-[var(--cera-text-subtle)] mt-0.5">
              {location || "Location not set"} • {industry}
            </p>
          </div>
        </div>

        <ProgressBar value={completeness} label="Profile Completeness" />

        {/* Screen 01 3 Action Buttons: Edit Profile | Preview | Share */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <OutlineButton
            glow
            onClick={() => onNavigate("edit")}
            className="py-2 px-2 text-xs whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5 shrink-0 text-[var(--cera-orange-text)]" /> Edit Profile
          </OutlineButton>
          <OutlineButton
            glow
            onClick={() => onNavigate("preview")}
            className="py-2 px-2 text-xs whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5 shrink-0 text-[var(--cera-orange-text)]" /> Preview
          </OutlineButton>
          <OutlineButton
            glow
            onClick={shareProfile}
            className="py-2 px-2 text-xs whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0 text-[var(--cera-orange-text)]" /> Share
          </OutlineButton>
        </div>
      </GlowCard>

      {/* Highlighted Professional Identity Card */}
      <GlowCard
        glow
        onClick={() => onNavigate("overview")}
        className="p-4 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <CeraSignatureEmblem size={36} glow />
          <div>
            <p className="text-sm font-bold">Your Professional Identity</p>
            <p className="text-xs text-[var(--cera-text-muted)]">
              A unified, verifiable profile across CERA Circle
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[var(--cera-orange-text)] shrink-0" />
      </GlowCard>

      {/* Profile Summary Card */}
      <GlowCard
        onClick={() => onNavigate("overview")}
        className="p-4 space-y-2"
      >
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold">Profile Summary</p>
          <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)]" />
        </div>
        <div className="space-y-1.5 text-xs text-[var(--cera-text-muted)]">
          <p className="flex items-center gap-2">
            <Briefcase className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
            {designation || "Add profession"}
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
            {location || "Add city / service region"}
          </p>
          <p className="flex items-center gap-2">
            <Award className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
            {skills.length > 0
              ? skills
                  .slice(0, 3)
                  .map((s) => s.name)
                  .join(", ")
              : "Add core skills & capabilities"}
          </p>
        </div>
      </GlowCard>

      {/* Manage Your Identity Grid (including My Storage from CC-14 §08!) */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--cera-text-muted)] px-1">
          Manage Your Identity & Assets
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {[
            {
              title: "Profile Details & Bio",
              sub: "Edit identity, skills, timeline",
              icon: UserCheck,
              action: () => onNavigate("overview"),
            },
            {
              title: "Skills & Career Timeline",
              sub: `${skills.length} skills • ${experiences.length} roles`,
              icon: Award,
              action: () => onNavigate("skills"),
            },
            {
              title: "Portfolio & Achievements",
              sub: `${portfolio.length} items • Upload reels & PDFs`,
              icon: FolderKanban,
              action: () => onNavigate("portfolio"),
            },
            {
              title: "Verification & Credentials",
              sub: `${credentials.length} documents submitted`,
              icon: ShieldCheck,
              action: () => onNavigate("credentials"),
            },
            {
              title: "My Storage (Versioned)",
              sub: isPersonalActive
                ? `${data.storage.length} private files • v1.0 → v2.0`
                : "Switch to Personal context to browse private files",
              icon: HardDrive,
              action: () => {
                if (!isPersonalActive) {
                  switchToPersonalContext().then(() => onNavigate("storage"));
                } else {
                  onNavigate("storage");
                }
              },
            },
            {
              title: "Business Associations",
              sub: `${data.businesses.length} organisations linked`,
              icon: Building2,
              action: onGoToBusiness,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <GlowCard
                key={card.title}
                onClick={card.action}
                className="p-3.5 flex items-center justify-between gap-2 hover:border-[#FF6B00]/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/30 flex items-center justify-center shrink-0 text-[var(--cera-orange-text)]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{card.title}</p>
                    <p className="text-[11px] text-[var(--cera-text-muted)] truncate">
                      {card.sub}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)] shrink-0" />
              </GlowCard>
            );
          })}
        </div>
      </div>

      {shareModalNode}
    </div>
  );
}
