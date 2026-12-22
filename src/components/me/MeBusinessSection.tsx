"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Check,
  ChevronRight,
  Compass,
  Edit3,
  ExternalLink,
  Eye,
  FileBadge2,
  Globe,
  HardDrive,
  Layers,
  MapPin,
  Plus,
  Share2,
  Shield,
  Trash2,
  UserPlus,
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
import { BusinessRecord, MePayload } from "@/types/cera";
import { LAUNCH_INDUSTRIES, BUSINESS_PERMISSION_OPTIONS } from "@/lib/constants";
import { MeStoragePanel } from "@/components/me/MeStoragePanel";
import { BusinessSetupWizard } from "@/components/me/BusinessSetupWizard";

export type BusinessScreen =
  | "selector"
  | "create"
  | "overview"
  | "capabilities"
  | "portfolio"
  | "representatives"
  | "preview"
  | "storage";

export function MeBusinessSection({
  data,
  screen,
  selectedBusinessId,
  onSelectBusiness,
  onNavigate,
  onRefresh,
  onToast,
}: {
  data: MePayload;
  screen: BusinessScreen;
  selectedBusinessId: string | null;
  onSelectBusiness: (id: string | null) => void;
  onNavigate: (s: BusinessScreen) => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const activeBiz: BusinessRecord | undefined =
    data.businesses.find((b) => b.id === selectedBusinessId) ||
    data.businesses.find((b) => b.id === data.activeContext.businessId) ||
    data.businesses[0];

  // Create / Edit Business State (Screen 10)
  const [createMode, setCreateMode] = useState<"cera" | "manual">("cera");
  const [bizName, setBizName] = useState("");
  const [bizLogoUrl, setBizLogoUrl] = useState("");
  const [bizIndustry, setBizIndustry] = useState("Technology");
  const [bizType, setBizType] = useState<"startup" | "sme" | "enterprise" | "other">(
    "startup"
  );
  const [bizLocation, setBizLocation] = useState("");
  const [bizWebsite, setBizWebsite] = useState("");
  const [bizDesc, setBizDesc] = useState("");
  const [creating, setCreating] = useState(false);

  // Capabilities Edit Modal (Screen 12)
  const [capModal, setCapModal] = useState(false);
  const [serviceCatsText, setServiceCatsText] = useState("");
  const [productLinesText, setProductLinesText] = useState("");
  const [equipmentText, setEquipmentText] = useState("");
  const [facilitiesText, setFacilitiesText] = useState("");
  const [officesText, setOfficesText] = useState("");
  const [fteCount, setFteCount] = useState(10);
  const [capacityLabel, setCapacityLabel] = useState("Standard Capacity");
  const [clientsText, setClientsText] = useState("");

  // Business Portfolio & Credentials State (Screen 13)
  const [portTab, setPortTab] = useState<
    "overview" | "portfolio" | "credentials" | "clients"
  >("overview");
  const [bPortModal, setBPortModal] = useState(false);
  const [bPortTitle, setBPortTitle] = useState("");
  const [bPortSector, setBPortSector] = useState("Enterprise");
  const [bPortSummary, setBPortSummary] = useState("");
  const [bCredModal, setBCredModal] = useState(false);
  const [bCredCat, setBCredCat] = useState<
    "registration" | "iso" | "cmmi" | "tax" | "other"
  >("registration");
  const [bCredTitle, setBCredTitle] = useState("");
  const [bCredCode, setBCredCode] = useState("");
  const [bCredDocName, setBCredDocName] = useState("");

  // Representatives & Access State (Screen 14)
  const [repTab, setRepTab] = useState<"team" | "departments" | "access">("team");
  const [deptNameInput, setDeptNameInput] = useState("");
  const [roleDeptId, setRoleDeptId] = useState("");
  const [roleTitleInput, setRoleTitleInput] = useState("");
  const [inviteModal, setInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteTitle, setInviteTitle] = useState("Project Collaborator");
  const [inviteDept, setInviteDept] = useState("Operations");
  const [inviteRole, setInviteRole] = useState<"admin" | "member" | "collaborator">(
    "member"
  );
  const [invitePerms, setInvitePerms] = useState<string[]>([
    "projects",
    "offers",
  ]);
  const [lastInviteInfo, setLastInviteInfo] = useState<{
    inviteUrl: string;
    invitedEmail: string;
    businessName: string;
    role: string;
    emailSent: boolean;
    emailNote: string | null;
  } | null>(null);

  // Edit Existing Business Identity & Edit Member Permissions & Share Modal
  const [editBizModal, setEditBizModal] = useState(false);
  const [ebName, setEbName] = useState("");
  const [ebLogoUrl, setEbLogoUrl] = useState("");
  const [ebIndustry, setEbIndustry] = useState("Technology");
  const [ebType, setEbType] = useState<"startup" | "sme" | "enterprise" | "other">("startup");
  const [ebLocation, setEbLocation] = useState("");
  const [ebWebsite, setEbWebsite] = useState("");
  const [ebEstYear, setEbEstYear] = useState("2024");
  const [ebDesc, setEbDesc] = useState("");

  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [emRole, setEmRole] = useState<"admin" | "member" | "collaborator">("member");
  const [emTitle, setEmTitle] = useState("");
  const [emDept, setEmDept] = useState("");
  const [emStatus, setEmStatus] = useState<"active" | "inactive">("active");
  const [emPerms, setEmPerms] = useState<string[]>([]);
  const [shareBizModal, setShareBizModal] = useState(false);

  async function switchActiveIdentity(
    type: "personal" | "business",
    businessId?: string
  ) {
    const res = await fetch("/api/v1/me/context", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contextType: type,
        businessId: businessId || null,
      }),
    });
    if (res.ok) {
      if (businessId) onSelectBusiness(businessId);
      await onRefresh();
      onToast(
        type === "business"
          ? "Switched active identity to Business"
          : "Switched active identity to Personal"
      );
    }
  }

  async function handleCreateBusiness(isDraft: boolean) {
    if (!bizName.trim()) {
      onToast("Please enter Company Name");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/v1/me/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: bizName.trim(),
          logoUrl: bizLogoUrl,
          industry: bizIndustry,
          companyType: bizType,
          location: bizLocation.trim(),
          website: bizWebsite.trim(),
          shortDescription: bizDesc.trim(),
          isDraft,
          switchActive: !isDraft,
        }),
      });
      if (res.ok) {
        const { id } = await res.json();
        onSelectBusiness(id);
        setBizName("");
        setBizLogoUrl("");
        setBizDesc("");
        await onRefresh();
        onToast(isDraft ? "Business draft saved" : "Business Identity created!");
        onNavigate("overview");
      }
    } finally {
      setCreating(false);
    }
  }

  function openEditBusinessModal(biz: BusinessRecord) {
    setEbName(biz.name);
    setEbLogoUrl(biz.logoUrl || "");
    setEbIndustry(biz.industry);
    setEbType(biz.companyType);
    setEbLocation(biz.location || "");
    setEbWebsite(biz.website || "");
    setEbEstYear(biz.establishedYear || "2024");
    setEbDesc(biz.shortDescription || "");
    setEditBizModal(true);
  }

  async function saveBusinessIdentity(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBiz) return;
    const res = await fetch("/api/v1/me/business", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId: activeBiz.id,
        name: ebName.trim(),
        logoUrl: ebLogoUrl,
        industry: ebIndustry,
        companyType: ebType,
        location: ebLocation.trim(),
        website: ebWebsite.trim(),
        establishedYear: ebEstYear.trim(),
        shortDescription: ebDesc.trim(),
      }),
    });
    if (res.ok) {
      setEditBizModal(false);
      await onRefresh();
      onToast("Business identity updated");
    }
  }

  function openCapabilitiesEditor(biz: BusinessRecord) {
    setServiceCatsText(biz.serviceCategories.join(", "));
    setProductLinesText(biz.productLines.join(", "));
    setEquipmentText(biz.equipmentList.join(", "));
    setFacilitiesText(biz.facilitiesList.join(", "));
    setOfficesText(biz.officeLocations.join(", "));
    setClientsText(biz.majorClients.join(", "));
    setFteCount(biz.fteCount || 10);
    setCapacityLabel(biz.monthlyCapacityLabel || "Standard Capacity");
    setCapModal(true);
  }

  async function saveCapabilities(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBiz) return;
    const splitCsv = (s: string) =>
      s
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);

    const offices = splitCsv(officesText);
    const services = splitCsv(serviceCatsText);
    const products = splitCsv(productLinesText);
    const clients = splitCsv(clientsText);

    await fetch("/api/v1/me/business", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId: activeBiz.id,
        serviceCategories: services,
        productLines: products,
        equipmentList: splitCsv(equipmentText),
        facilitiesList: splitCsv(facilitiesText),
        officeLocations: offices,
        majorClients: clients,
        fteCount,
        monthlyCapacityLabel: capacityLabel,
        productsCount: products.length,
        locationsCount: Math.max(1, offices.length),
        clientsCount: Math.max(activeBiz.clientsCount, clients.length),
      }),
    });
    setCapModal(false);
    await onRefresh();
    onToast("Business capabilities & infrastructure updated");
  }

  async function handleInviteMember(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBiz) return;
    const res = await fetch("/api/v1/me/business/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId: activeBiz.id,
        invitedEmail: inviteEmail.trim(),
        displayName: inviteName.trim(),
        title: inviteTitle.trim(),
        department: inviteDept.trim(),
        role: inviteRole,
        permissions: invitePerms,
      }),
    });
    if (res.ok) {
      const payload = await res.json();
      setLastInviteInfo({
        inviteUrl: payload.inviteUrl,
        invitedEmail: payload.invitedEmail,
        businessName: payload.businessName || activeBiz.name,
        role: inviteTitle.trim() || inviteRole,
        emailSent: Boolean(payload.emailSent),
        emailNote: payload.emailNote || null,
      });
      setInviteEmail("");
      setInviteName("");
      await onRefresh();
      onToast(
        payload.emailSent
          ? "Invitation email sent! You can also share via WhatsApp or Link."
          : "Invitation ready — share via WhatsApp, Email app, or Copy Link!"
      );
    }
  }

  // Screen: Business Storage
  if (screen === "storage" && activeBiz) {
    const isActiveStorageContext =
      data.activeContext.type === "business" &&
      data.activeContext.businessId === activeBiz.id;
    if (!isActiveStorageContext) {
      return (
        <div className="space-y-4">
          <SubScreenHeader
            title={`${activeBiz.name} • Business Storage`}
            subtitle="Strictly isolated from Personal and other organisations"
            onBack={() => onNavigate("overview")}
          />
          <GlowCard glow className="p-5 space-y-3 text-center">
            <p className="text-sm font-bold">
              Activate {activeBiz.name} Context to Browse Storage
            </p>
            <p className="text-xs text-[var(--cera-text-muted)]">
              Switch Active Context to {activeBiz.name} so company files stay strictly isolated from your current workspace.
            </p>
            <OrangeButton
              onClick={() => switchActiveIdentity("business", activeBiz.id)}
              className="mx-auto"
            >
              Activate {activeBiz.name} & Open Storage
            </OrangeButton>
          </GlowCard>
        </div>
      );
    }
    return (
      <MeStoragePanel
        files={data.storage}
        contextType="business"
        businessId={activeBiz.id}
        businessName={activeBiz.name}
        storageProvider={data.storageProvider}
        onBack={() => onNavigate("overview")}
        onRefresh={onRefresh}
        onToast={onToast}
      />
    );
  }

  // Screen 10: Create Business Identity (V01-V06 CERA Wizard + Manual Toggle)
  if (screen === "create") {
    if (createMode === "cera") {
      return (
        <BusinessSetupWizard
          userName={data.personal.profile?.fullName || data.user.name}
          onSwitchManual={() => setCreateMode("manual")}
          onCancel={() => onNavigate("selector")}
          onCreated={async (id) => {
            onSelectBusiness(id);
            await onRefresh();
            onNavigate("overview");
          }}
          onToast={onToast}
        />
      );
    }

    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Create Business Identity"
          subtitle="Manual setup — switch to CERA Setup anytime for AI-guided DNA & departments."
          onBack={() => onNavigate("selector")}
          rightSlot={
            <OutlineButton
              glow
              onClick={() => setCreateMode("cera")}
              className="text-[11px] px-3 py-1"
            >
              Setup with CERA
            </OutlineButton>
          }
        />

        <GlowCard className="p-4 space-y-4">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--cera-text-muted)]">
              Company Name *
            </span>
            <input
              type="text"
              value={bizName}
              onChange={(e) => setBizName(e.target.value)}
              placeholder="Enter company name"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
            />
          </label>

          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl border border-dashed border-[#FF6B00]/50 bg-[var(--cera-nested-bg)] flex items-center justify-center overflow-hidden shrink-0">
              {bizLogoUrl ? (
                <img
                  src={bizLogoUrl}
                  alt="Logo"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Building2 className="w-6 h-6 text-[var(--cera-orange-text)]" />
              )}
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold">Company Logo</p>
              <p className="text-[11px] text-[var(--cera-text-muted)]">
                JPG, PNG, SVG up to 5 MB
              </p>
              <FileUploadButton
                label="Upload Logo"
                accept="image/*"
                bucketType="public"
                category="business-logos"
                contextType="personal"
                onUploaded={(up) => {
                  if (up.publicUrl) setBizLogoUrl(up.publicUrl);
                  onToast("Logo attached");
                }}
              />
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--cera-text-muted)]">
              Industry *
            </span>
            <select
              value={bizIndustry}
              onChange={(e) => setBizIndustry(e.target.value)}
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            >
              {LAUNCH_INDUSTRIES.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.label}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[var(--cera-text-muted)]">
              Company Type *
            </span>
            <div className="grid grid-cols-4 gap-2">
              {(["startup", "sme", "enterprise", "other"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setBizType(t)}
                  className={`rounded-full py-2 text-xs font-semibold capitalize border cursor-pointer ${
                    bizType === t
                      ? "bg-[#FF6B00] border-[#FF8C24] text-white"
                      : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-text-muted)]"
                  }`}
                >
                  {t === "sme" ? "SME" : t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cera-text-muted)]">
                Location *
              </span>
              <input
                type="text"
                value={bizLocation}
                onChange={(e) => setBizLocation(e.target.value)}
                placeholder="Bengaluru, India"
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cera-text-muted)]">
                Website
              </span>
              <input
                type="url"
                value={bizWebsite}
                onChange={(e) => setBizWebsite(e.target.value)}
                placeholder="https://www.yourcompany.com"
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between">
              <span className="text-xs font-medium text-[var(--cera-text-muted)]">
                Short Description *
              </span>
              <span className="text-[11px] text-[var(--cera-text-subtle)]">
                {bizDesc.length} / 300
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={300}
              value={bizDesc}
              onChange={(e) => setBizDesc(e.target.value)}
              placeholder="Briefly describe your company, its focus, and what it offers..."
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
          </label>
        </GlowCard>

        <div className="grid grid-cols-2 gap-3">
          <OutlineButton
            disabled={creating}
            onClick={() => handleCreateBusiness(true)}
            className="py-3"
          >
            Save Draft
          </OutlineButton>
          <OrangeButton
            loading={creating}
            onClick={() => handleCreateBusiness(false)}
            className="py-3"
          >
            Continue →
          </OrangeButton>
        </div>
      </div>
    );
  }

  // Screen 09: Business Identity Selector ("My Businesses")
  if (screen === "selector" || !activeBiz) {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="My Businesses"
          subtitle="Switch between your personal and business identities across Circle, Work & Explore."
          rightSlot={
            <OrangeButton
              onClick={() => onNavigate("create")}
              className="px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" /> Add Business
            </OrangeButton>
          }
        />

        {/* Active Context Indicator */}
        <GlowCard glow className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/45 flex items-center justify-center text-[var(--cera-orange-text)]">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[var(--cera-orange-text)] font-semibold">
                Current Active Identity
              </p>
              <p className="text-sm font-bold">
                {data.activeContext.type === "business" && activeBiz
                  ? activeBiz.name
                  : `${data.personal.profile?.fullName || data.user.name} (Personal)`}
              </p>
            </div>
          </div>
          {data.activeContext.type === "business" && (
            <OutlineButton
              onClick={() => switchActiveIdentity("personal")}
              className="text-xs px-3 py-1.5"
            >
              Switch to Personal
            </OutlineButton>
          )}
        </GlowCard>

        {data.businesses.length === 0 ? (
          <GlowCard className="p-8 text-center space-y-3">
            <Building2 className="w-10 h-10 text-[var(--cera-orange-text)] mx-auto" />
            <h3 className="text-base font-bold">No Business Identity Yet</h3>
            <p className="text-xs text-[var(--cera-text-muted)] max-w-sm mx-auto">
              Create your organisation profile to showcase services, manage
              authorised team members, and separate company files from personal
              records.
            </p>
            <OrangeButton onClick={() => onNavigate("create")}>
              + Create Business Identity
            </OrangeButton>
          </GlowCard>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-[var(--cera-text-muted)] uppercase tracking-wider px-1">
              My Business Identities ({data.businesses.length})
            </p>
            {data.businesses.map((biz) => {
              const isActive =
                data.activeContext.type === "business" &&
                data.activeContext.businessId === biz.id;
              return (
                <GlowCard
                  key={biz.id}
                  glow={isActive}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div
                    onClick={() => {
                      onSelectBusiness(biz.id);
                      onNavigate("overview");
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[var(--cera-nested-bg)] border border-[var(--cera-border)] flex items-center justify-center overflow-hidden shrink-0">
                      {biz.logoUrl ? (
                        <img
                          src={biz.logoUrl}
                          alt={biz.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Building2 className="w-5 h-5 text-[var(--cera-orange-text)]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold truncate">{biz.name}</p>
                        <StatusBadge label={biz.myRole} tone="neutral" />
                        <StatusBadge
                          label={isActive ? "Active" : biz.isDraft ? "Draft" : "Inactive"}
                          tone={isActive ? "green" : biz.isDraft ? "amber" : "neutral"}
                        />
                      </div>
                      <p className="text-xs text-[var(--cera-text-muted)] truncate mt-0.5">
                        {biz.shortDescription || biz.industry}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isActive && (
                      <OutlineButton
                        onClick={() => switchActiveIdentity("business", biz.id)}
                        className="px-3 py-1.5 text-[11px]"
                      >
                        Activate
                      </OutlineButton>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onSelectBusiness(biz.id);
                        onNavigate("overview");
                      }}
                      className="p-1.5 text-[var(--cera-text-muted)] hover:text-[var(--cera-text)] cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </GlowCard>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Screen 12: Capabilities & Infrastructure
  if (screen === "capabilities") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Capabilities & Infrastructure"
          subtitle="Showcase your business strength, offerings and operational infrastructure."
          onBack={() => onNavigate("overview")}
          rightSlot={
            <OrangeButton
              onClick={() => openCapabilitiesEditor(activeBiz)}
              className="px-3.5 py-1.5 text-xs"
            >
              Edit Capabilities
            </OrangeButton>
          }
        />

        <div className="space-y-2.5">
          {[
            {
              title: `Service Categories (${activeBiz.serviceCategories.length})`,
              items: activeBiz.serviceCategories,
              empty: "Add service lines (e.g. AI & Data, Production, Consulting)",
            },
            {
              title: `Product Lines (${activeBiz.productLines.length})`,
              items: activeBiz.productLines,
              empty: "Add core products or offerings",
            },
            {
              title: `Equipment (${activeBiz.equipmentList.length})`,
              items: activeBiz.equipmentList,
              empty: "List key hardware, production kits, or machinery",
            },
            {
              title: `Facilities (${activeBiz.facilitiesList.length})`,
              items: activeBiz.facilitiesList,
              empty: "Add labs, warehouses, or studios",
            },
            {
              title: `Office Locations (${activeBiz.officeLocations.length})`,
              items: activeBiz.officeLocations,
              empty: "Add office cities",
            },
          ].map((row) => (
            <GlowCard key={row.title} className="p-4 space-y-1.5">
              <p className="text-xs font-bold">{row.title}</p>
              {row.items.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {row.items.map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-2.5 py-0.5 text-[11px]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--cera-text-muted)]">
                  {row.empty}
                </p>
              )}
            </GlowCard>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <GlowCard className="p-4 text-center">
            <p className="text-2xl font-bold text-[var(--cera-orange-text)] tabular-nums">
              {activeBiz.fteCount}+
            </p>
            <p className="text-xs text-[var(--cera-text-muted)]">
              Full-time equivalents
            </p>
          </GlowCard>
          <GlowCard className="p-4 text-center">
            <p className="text-base font-bold text-[var(--cera-text)]">
              {activeBiz.monthlyCapacityLabel}
            </p>
            <p className="text-xs text-[var(--cera-text-muted)]">
              Operational Capacity
            </p>
          </GlowCard>
        </div>

        <ModalSheet
          open={capModal}
          onClose={() => setCapModal(false)}
          title="Edit Capabilities & Infrastructure"
          subtitle="Separate multiple entries with commas."
        >
          <form onSubmit={saveCapabilities} className="space-y-3">
            <label className="block space-y-1">
              <span className="text-xs text-[var(--cera-text-muted)]">
                Service Categories
              </span>
              <input
                value={serviceCatsText}
                onChange={(e) => setServiceCatsText(e.target.value)}
                placeholder="Event Production, AV & Lighting, Design"
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-[var(--cera-text-muted)]">
                Product Lines
              </span>
              <input
                value={productLinesText}
                onChange={(e) => setProductLinesText(e.target.value)}
                placeholder="AI Platform Suite, Modular Stages"
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-[var(--cera-text-muted)]">
                Equipment
              </span>
              <input
                value={equipmentText}
                onChange={(e) => setEquipmentText(e.target.value)}
                placeholder="GPU Servers, LED Walls, Truss Kits"
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-[var(--cera-text-muted)]">
                Facilities & Offices
              </span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={facilitiesText}
                  onChange={(e) => setFacilitiesText(e.target.value)}
                  placeholder="R&D Center, Studio"
                  className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                />
                <input
                  value={officesText}
                  onChange={(e) => setOfficesText(e.target.value)}
                  placeholder="Bengaluru, Mumbai"
                  className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                />
              </div>
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-[var(--cera-text-muted)]">
                Major Client Sectors
              </span>
              <input
                value={clientsText}
                onChange={(e) => setClientsText(e.target.value)}
                placeholder="BFSI, Retail, Healthcare, Technology"
                className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-xs text-[var(--cera-text-muted)]">
                  Team FTEs
                </span>
                <input
                  type="number"
                  min={1}
                  value={fteCount}
                  onChange={(e) => setFteCount(Number(e.target.value) || 1)}
                  className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-[var(--cera-text-muted)]">
                  Capacity Label
                </span>
                <input
                  value={capacityLabel}
                  onChange={(e) => setCapacityLabel(e.target.value)}
                  className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
                />
              </label>
            </div>
            <OrangeButton type="submit" className="w-full">
              Save Infrastructure
            </OrangeButton>
          </form>
        </ModalSheet>
      </div>
    );
  }

  // Screen 13: Business Portfolio & Credentials
  if (screen === "portfolio") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Business Portfolio & Credentials"
          subtitle={activeBiz.name}
          onBack={() => onNavigate("overview")}
        />

        <div className="grid grid-cols-4 rounded-full bg-[var(--cera-surface)] p-1 border border-[var(--cera-border)]">
          {(["overview", "portfolio", "credentials", "clients"] as const).map(
            (t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPortTab(t)}
                className={`rounded-full py-1.5 text-[11px] font-semibold capitalize cursor-pointer ${
                  portTab === t
                    ? "bg-[#FF6B00] text-white"
                    : "text-[var(--cera-text-muted)]"
                }`}
              >
                {t}
              </button>
            )
          )}
        </div>

        {(portTab === "overview" || portTab === "portfolio") && (
          <GlowCard className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold">
                Portfolio Highlights ({activeBiz.portfolio.length})
              </p>
              <button
                type="button"
                onClick={() => setBPortModal(true)}
                className="text-xs font-semibold text-[var(--cera-orange-text)] cursor-pointer"
              >
                + Add Project
              </button>
            </div>
            {activeBiz.portfolio.length === 0 ? (
              <p className="text-xs text-[var(--cera-text-muted)]">
                Add flagship enterprise projects or case studies.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeBiz.portfolio.map((p, idx) => {
                  const thumb =
                    p.mediaUrl && p.mediaUrl.startsWith("http")
                      ? p.mediaUrl
                      : idx % 3 === 0
                      ? "/images/cera/portfolio-wave.jpg"
                      : idx % 3 === 1
                      ? "/images/explore/demo-anchor.jpg"
                      : "/images/cera/hero-skyline.jpg";
                  return (
                    <div
                      key={p.id}
                      className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] overflow-hidden flex flex-col"
                    >
                      <div className="relative h-28 w-full">
                        <img
                          src={thumb}
                          alt={p.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                        <span className="absolute top-2 left-2">
                          <StatusBadge label={p.sector} tone="orange" />
                        </span>
                        <span className="absolute bottom-2 right-2 w-6 h-6 rounded-lg bg-black/75 border border-white/25 flex items-center justify-center text-white">
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </div>
                      <div className="p-3 flex justify-between gap-2 flex-1">
                        <div>
                          <p className="text-xs font-bold">{p.title}</p>
                          <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                            {p.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/v1/me/business", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "delete_portfolio",
                                businessId: activeBiz.id,
                                id: p.id,
                              }),
                            });
                            await onRefresh();
                          }}
                          className="text-[var(--cera-text-subtle)] hover:text-rose-400 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlowCard>
        )}

        {(portTab === "overview" || portTab === "clients") && (
          <GlowCard className="p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold">Major Clients / Sectors</p>
              <button
                type="button"
                onClick={() => openCapabilitiesEditor(activeBiz)}
                className="text-xs font-semibold text-[var(--cera-orange-text)] cursor-pointer"
              >
                Edit Sectors
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(activeBiz.majorClients.length > 0
                ? activeBiz.majorClients
                : ["Technology", "Enterprise", "Events"]
              ).map((c) => (
                <span
                  key={c}
                  className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-1.5 text-xs font-medium"
                >
                  {c}
                </span>
              ))}
            </div>
          </GlowCard>
        )}

        {(portTab === "overview" || portTab === "credentials") && (
          <GlowCard className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold">
                Credentials & Compliance ({activeBiz.credentials.length})
              </p>
              <button
                type="button"
                onClick={() => setBCredModal(true)}
                className="text-xs font-semibold text-[var(--cera-orange-text)] cursor-pointer"
              >
                + Add Compliance
              </button>
            </div>
            {activeBiz.credentials.length === 0 ? (
              <p className="text-xs text-[var(--cera-text-muted)]">
                Submit ISO, CIN, GST, or industry compliance certificates for
                verification.
              </p>
            ) : (
              <div className="space-y-2">
                {activeBiz.credentials.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-bold">{c.title}</p>
                      <p className="text-[11px] text-[var(--cera-text-muted)]">
                        {c.registrationCode || c.subtitle || c.category}
                      </p>
                    </div>
                    <StatusBadge
                      label={c.status.replace(/_/g, " ")}
                      tone={c.status === "verified" ? "green" : "amber"}
                    />
                  </div>
                ))}
              </div>
            )}
          </GlowCard>
        )}

        <ModalSheet
          open={bPortModal}
          onClose={() => setBPortModal(false)}
          title="Add Business Project"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/v1/me/business", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "add_portfolio",
                  businessId: activeBiz.id,
                  title: bPortTitle,
                  sector: bPortSector,
                  summary: bPortSummary,
                }),
              });
              setBPortModal(false);
              setBPortTitle("");
              setBPortSummary("");
              await onRefresh();
              onToast("Business project added");
            }}
            className="space-y-3"
          >
            <input
              required
              value={bPortTitle}
              onChange={(e) => setBPortTitle(e.target.value)}
              placeholder="Project Title (e.g. Digital Workplace Rollout)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <input
              value={bPortSector}
              onChange={(e) => setBPortSector(e.target.value)}
              placeholder="Sector (e.g. BFSI, Retail, Events)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <textarea
              rows={2}
              value={bPortSummary}
              onChange={(e) => setBPortSummary(e.target.value)}
              placeholder="Summary of impact & delivery..."
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <OrangeButton type="submit" className="w-full">
              Save Project
            </OrangeButton>
          </form>
        </ModalSheet>

        <ModalSheet
          open={bCredModal}
          onClose={() => setBCredModal(false)}
          title="Add Compliance / Registration"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/v1/me/business", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "add_credential",
                  businessId: activeBiz.id,
                  category: bCredCat,
                  title: bCredTitle,
                  registrationCode: bCredCode,
                  documentName: bCredDocName,
                }),
              });
              setBCredModal(false);
              setBCredTitle("");
              setBCredCode("");
              setBCredDocName("");
              await onRefresh();
              onToast("Compliance credential submitted for review");
            }}
            className="space-y-3"
          >
            <select
              value={bCredCat}
              onChange={(e) =>
                setBCredCat(
                  e.target.value as
                    | "registration"
                    | "iso"
                    | "cmmi"
                    | "tax"
                    | "other"
                )
              }
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            >
              <option value="registration">Company Registration (CIN/LLP)</option>
              <option value="iso">ISO Certification</option>
              <option value="cmmi">CMMI / Quality Standard</option>
              <option value="tax">GST / Tax Registration</option>
              <option value="other">Other License</option>
            </select>
            <input
              required
              value={bCredTitle}
              onChange={(e) => setBCredTitle(e.target.value)}
              placeholder="Title (e.g. ISO 27001:2022)"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
            />
            <input
              value={bCredCode}
              onChange={(e) => setBCredCode(e.target.value)}
              placeholder="Registration / Certificate Number"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <FileUploadButton
              label={bCredDocName ? `Attached: ${bCredDocName}` : "Upload Certificate PDF"}
              bucketType="private"
              category="business-credentials"
              contextType="business"
              businessId={activeBiz.id}
              onUploaded={(up) => setBCredDocName(up.fileName)}
            />
            <OrangeButton type="submit" className="w-full">
              Submit Credential
            </OrangeButton>
          </form>
        </ModalSheet>
      </div>
    );
  }

  // Screen 14: Representatives & Access
  if (screen === "representatives") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Representatives & Access"
          subtitle={`Manage authorised representatives and scoped permissions for ${activeBiz.name}`}
          onBack={() => onNavigate("overview")}
          rightSlot={
            <OrangeButton
              onClick={() => {
                setLastInviteInfo(null);
                setInviteModal(true);
              }}
              className="px-3.5 py-1.5 text-xs"
            >
              <UserPlus className="w-3.5 h-3.5" /> + Invite
            </OrangeButton>
          }
        />

        <div className="grid grid-cols-3 rounded-full bg-[var(--cera-surface)] p-1 border border-[var(--cera-border)]">
          <button
            type="button"
            onClick={() => setRepTab("team")}
            className={`rounded-full py-1.5 text-xs font-semibold cursor-pointer ${
              repTab === "team"
                ? "bg-[#FF6B00] text-white"
                : "text-[var(--cera-text-muted)]"
            }`}
          >
            Team ({activeBiz.members.length})
          </button>
          <button
            type="button"
            onClick={() => setRepTab("departments")}
            className={`rounded-full py-1.5 text-xs font-semibold cursor-pointer ${
              repTab === "departments"
                ? "bg-[#FF6B00] text-white"
                : "text-[var(--cera-text-muted)]"
            }`}
          >
            Depts ({activeBiz.departments?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setRepTab("access")}
            className={`rounded-full py-1.5 text-xs font-semibold cursor-pointer ${
              repTab === "access"
                ? "bg-[#FF6B00] text-white"
                : "text-[var(--cera-text-muted)]"
            }`}
          >
            Access
          </button>
        </div>

        {repTab === "departments" ? (
          <div className="space-y-3">
            {(activeBiz.departments || []).length === 0 ? (
              <GlowCard className="p-5 text-center space-y-2">
                <p className="text-xs font-bold">No Departments Added Yet</p>
                <p className="text-[11px] text-[var(--cera-text-muted)]">
                  Add departments (Creative, Production, Operations) and roles for smart task allocation in Work.
                </p>
              </GlowCard>
            ) : (
              (activeBiz.departments || []).map((dept) => (
                <GlowCard key={dept.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold">{dept.name}</p>
                      <p className="text-[11px] text-[var(--cera-text-muted)]">
                        {dept.description || "Department unit"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/v1/me/business", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            action: "delete_department",
                            businessId: activeBiz.id,
                            id: dept.id,
                          }),
                        });
                        await onRefresh();
                        onToast("Department removed");
                      }}
                      className="text-rose-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {dept.roles.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-lg border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold">{r.title}</p>
                          <p className="text-[10px] text-[var(--cera-text-muted)]">
                            {r.responsibilities}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/v1/me/business", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "delete_role",
                                businessId: activeBiz.id,
                                id: r.id,
                              }),
                            });
                            await onRefresh();
                          }}
                          className="text-rose-400 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </GlowCard>
              ))
            )}

            <GlowCard className="p-3.5 space-y-2">
              <p className="text-xs font-bold">Add Department or Role</p>
              <div className="flex gap-2">
                <input
                  value={deptNameInput}
                  onChange={(e) => setDeptNameInput(e.target.value)}
                  placeholder="New department (e.g. Creative)"
                  className="flex-1 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-1.5 text-xs outline-none"
                />
                <OutlineButton
                  onClick={async () => {
                    if (!deptNameInput.trim()) return;
                    await fetch("/api/v1/me/business", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "add_department",
                        businessId: activeBiz.id,
                        name: deptNameInput.trim(),
                      }),
                    });
                    setDeptNameInput("");
                    await onRefresh();
                    onToast("Department added");
                  }}
                  className="px-3 py-1.5 text-xs"
                >
                  + Dept
                </OutlineButton>
              </div>
              {(activeBiz.departments || []).length > 0 && (
                <div className="flex gap-2">
                  <select
                    value={roleDeptId || activeBiz.departments[0].id}
                    onChange={(e) => setRoleDeptId(e.target.value)}
                    className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-2.5 py-1.5 text-xs outline-none"
                  >
                    {activeBiz.departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <input
                    value={roleTitleInput}
                    onChange={(e) => setRoleTitleInput(e.target.value)}
                    placeholder="Role title (e.g. Design Lead)"
                    className="flex-1 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-1.5 text-xs outline-none"
                  />
                  <OrangeButton
                    onClick={async () => {
                      const targetDept = roleDeptId || activeBiz.departments[0]?.id;
                      if (!targetDept || !roleTitleInput.trim()) return;
                      await fetch("/api/v1/me/business", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "add_role",
                          businessId: activeBiz.id,
                          departmentId: targetDept,
                          title: roleTitleInput.trim(),
                        }),
                      });
                      setRoleTitleInput("");
                      await onRefresh();
                      onToast("Role added");
                    }}
                    className="px-3 py-1.5 text-xs"
                  >
                    + Role
                  </OrangeButton>
                </div>
              )}
            </GlowCard>
          </div>
        ) : repTab === "team" ? (
          <div className="space-y-2.5">
            {activeBiz.members.map((m) => (
              <GlowCard key={m.id} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold">
                        {m.displayName || m.invitedEmail}
                      </p>
                      <StatusBadge
                        label={m.status}
                        tone={
                          m.status === "active"
                            ? "green"
                            : m.status === "invited"
                            ? "amber"
                            : "red"
                        }
                      />
                    </div>
                    <p className="text-xs text-[var(--cera-text-muted)]">
                      {m.title} • {m.department} • {m.invitedEmail}
                    </p>
                  </div>
                  {m.role !== "owner" && (
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMemberId(m.id);
                          setEmRole(
                            (m.role === "admin" ||
                            m.role === "member" ||
                            m.role === "collaborator"
                              ? m.role
                              : "member") as "admin" | "member" | "collaborator"
                          );
                          setEmTitle(m.title);
                          setEmDept(m.department);
                          setEmStatus(m.status === "inactive" ? "inactive" : "active");
                          setEmPerms(m.permissions);
                        }}
                        className="text-xs font-semibold text-[var(--cera-orange-text)] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(
                            `/api/v1/me/business/members?businessId=${activeBiz.id}&membershipId=${m.id}`,
                            { method: "DELETE" }
                          );
                          await onRefresh();
                          onToast("Representative access revoked");
                        }}
                        className="text-xs font-semibold text-rose-400 hover:underline cursor-pointer"
                      >
                        Revoke
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {m.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded-full border border-[#FF6B00]/40 bg-[#FF6B00]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--cera-orange-text)]"
                    >
                      {perm.replace(/_/g, " ")}
                    </span>
                  ))}
                </div>
                {m.status === "invited" && m.inviteToken && (
                  <div className="pt-2 border-t border-[var(--cera-border)]/60 space-y-1.5">
                    <p className="text-[11px] font-semibold text-[var(--cera-text-muted)]">
                      Invite via
                    </p>
                    <ShareChannelBar
                      title={`Invitation to join ${activeBiz.name} on CERA Circle`}
                      message={`Hi ${m.displayName || "there"}, you've been invited to join ${activeBiz.name} on CERA Circle as ${m.title || m.role}. Review access and accept here:`}
                      url={`${
                        typeof window !== "undefined" ? window.location.origin : ""
                      }/me?invite=${m.inviteToken}`}
                      recipientEmail={m.invitedEmail}
                      onCopied={onToast}
                    />
                  </div>
                )}
              </GlowCard>
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {[
              {
                title: "Business Profile Access",
                desc: "Control who can edit company profile, capabilities, and public preview.",
              },
              {
                title: "Content & Asset Access",
                desc: "External collaborators (clients/vendors) only see shared files and tasks.",
              },
              {
                title: "Admin Management",
                desc: "Revoke grants promptly or adjust department-scoped permissions.",
              },
            ].map((item) => (
              <GlowCard key={item.title} className="p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/15 flex items-center justify-center text-[var(--cera-orange-text)]">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold">{item.title}</p>
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    {item.desc}
                  </p>
                </div>
              </GlowCard>
            ))}
          </div>
        )}

        <ModalSheet
          open={inviteModal}
          onClose={() => setInviteModal(false)}
          title="Invite Team Member"
          subtitle="Scoped, revocable permissions — never expose personal records."
        >
          <form onSubmit={handleInviteMember} className="space-y-3">
            <input
              required
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Full Name"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-sm text-[var(--cera-text)] outline-none"
            />
            <input
              required
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@company.com"
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-sm text-[var(--cera-text)] outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={inviteTitle}
                onChange={(e) => setInviteTitle(e.target.value)}
                placeholder="Role Title"
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
              <input
                value={inviteDept}
                onChange={(e) => setInviteDept(e.target.value)}
                placeholder="Department"
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
            </div>
            <select
              value={inviteRole}
              onChange={(e) =>
                setInviteRole(
                  e.target.value as "admin" | "member" | "collaborator"
                )
              }
              className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            >
              <option value="admin">Admin</option>
              <option value="member">Team Member</option>
              <option value="collaborator">External Collaborator (Isolated)</option>
            </select>
            <div>
              <p className="text-[11px] font-semibold text-[var(--cera-text-muted)] mb-1.5">
                Scoped Permissions
              </p>
              <div className="flex flex-wrap gap-1.5">
                {BUSINESS_PERMISSION_OPTIONS.map((p) => {
                  const selected = invitePerms.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setInvitePerms((prev) =>
                          prev.includes(p.id)
                            ? prev.filter((x) => x !== p.id)
                            : [...prev, p.id]
                        )
                      }
                      className={`rounded-full px-2.5 py-1 text-[11px] border cursor-pointer ${
                        selected
                          ? "bg-[#FF6B00] border-[#FF8C24] text-white"
                          : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-text-muted)]"
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {lastInviteInfo && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs space-y-3">
                <div>
                  <p className="font-bold text-emerald-500">
                    Invitation Created & Active In-App
                  </p>
                  <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                    {lastInviteInfo.emailSent
                      ? `Email delivered to ${lastInviteInfo.invitedEmail}.`
                      : `Auto-shows in-app when ${lastInviteInfo.invitedEmail} logs in. Share directly below:`}
                  </p>
                </div>
                <ShareChannelBar
                  title={`You're invited to ${lastInviteInfo.businessName} on CERA Circle`}
                  message={`You've been invited to join ${lastInviteInfo.businessName} on CERA Circle as ${lastInviteInfo.role}. Review access and join here:`}
                  url={lastInviteInfo.inviteUrl}
                  recipientEmail={lastInviteInfo.invitedEmail}
                  onCopied={onToast}
                />
              </div>
            )}

            <OrangeButton type="submit" className="w-full">
              Send Invitation
            </OrangeButton>
          </form>
        </ModalSheet>

        {/* Edit Representative Role & Permissions Modal */}
        <ModalSheet
          open={Boolean(editingMemberId)}
          onClose={() => setEditingMemberId(null)}
          title="Edit Representative Access"
          subtitle="Adjust role, department, status, or scoped permissions."
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingMemberId) return;
              const res = await fetch("/api/v1/me/business/members", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  businessId: activeBiz.id,
                  membershipId: editingMemberId,
                  role: emRole,
                  title: emTitle.trim(),
                  department: emDept.trim(),
                  status: emStatus,
                  permissions: emPerms.length > 0 ? emPerms : ["view_only"],
                }),
              });
              if (res.ok) {
                setEditingMemberId(null);
                await onRefresh();
                onToast("Representative permissions updated");
              }
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-2">
              <input
                value={emTitle}
                onChange={(e) => setEmTitle(e.target.value)}
                placeholder="Role Title"
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
              <input
                value={emDept}
                onChange={(e) => setEmDept(e.target.value)}
                placeholder="Department"
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={emRole}
                onChange={(e) =>
                  setEmRole(e.target.value as "admin" | "member" | "collaborator")
                }
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              >
                <option value="admin">Admin</option>
                <option value="member">Team Member</option>
                <option value="collaborator">External Collaborator</option>
              </select>
              <select
                value={emStatus}
                onChange={(e) =>
                  setEmStatus(e.target.value as "active" | "inactive")
                }
                className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[var(--cera-text-muted)] mb-1.5">
                Scoped Permissions
              </p>
              <div className="flex flex-wrap gap-1.5">
                {BUSINESS_PERMISSION_OPTIONS.map((p) => {
                  const selected = emPerms.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setEmPerms((prev) =>
                          prev.includes(p.id)
                            ? prev.filter((x) => x !== p.id)
                            : [...prev, p.id]
                        )
                      }
                      className={`rounded-full px-2.5 py-1 text-[11px] border cursor-pointer ${
                        selected
                          ? "bg-[#FF6B00] border-[#FF8C24] text-white"
                          : "bg-[var(--cera-nested-bg)] border-[var(--cera-border)] text-[var(--cera-text-muted)]"
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <OrangeButton type="submit" className="w-full">
              Save Permissions
            </OrangeButton>
          </form>
        </ModalSheet>
      </div>
    );
  }

  // Screen 15: Business Public Preview
  if (screen === "preview") {
    return (
      <div className="space-y-4">
        <SubScreenHeader
          title="Business Public Preview"
          subtitle="Customer-visible company showcase"
          onBack={() => onNavigate("overview")}
        />
        <GlowCard glow className="overflow-hidden">
          <div className="h-32 relative overflow-hidden bg-[#12141C]">
            <img
              src="/images/cera/hero-skyline.jpg"
              alt="Business cover skyline"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0F16] via-black/30 to-transparent" />
          </div>
          <div className="px-5 pb-5 -mt-9 relative space-y-4">
            <div className="flex items-end gap-3">
              <div className="w-16 h-16 rounded-2xl border-2 border-[#FF6B00] bg-[#14161D] flex items-center justify-center overflow-hidden">
                {activeBiz.logoUrl ? (
                  <img
                    src={activeBiz.logoUrl}
                    alt={activeBiz.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Building2 className="w-7 h-7 text-[var(--cera-orange-text)]" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold">{activeBiz.name}</h3>
                  <StatusBadge
                    label={
                      activeBiz.verificationStatus === "verified"
                        ? "Verified"
                        : "Unverified"
                    }
                    tone={
                      activeBiz.verificationStatus === "verified"
                        ? "green"
                        : "neutral"
                    }
                  />
                </div>
                <p className="text-xs text-[var(--cera-text-muted)]">
                  {activeBiz.industry}
                </p>
              </div>
            </div>

            <p className="text-xs text-[var(--cera-text-muted)] leading-relaxed">
              {activeBiz.shortDescription || "No company overview added yet."}
            </p>

            <div className="grid grid-cols-3 gap-2">
              <OrangeButton
                onClick={() =>
                  onToast(
                    "Preview mode: public visitors use Connect on your live business page."
                  )
                }
                className="py-2 text-xs"
              >
                Connect
              </OrangeButton>
              <Link
                href="/explore"
                className="inline-flex items-center justify-center rounded-full border border-[#FF6B00]/55 bg-[var(--cera-nested-bg)] py-2 text-xs font-semibold shadow-[0_0_14px_rgba(255,107,0,0.18)] hover:border-[#FF6B00] transition-all"
              >
                Enquire
              </Link>
              <Link
                href="/explore"
                className="inline-flex items-center justify-center rounded-full border border-[#FF6B00]/55 bg-[var(--cera-nested-bg)] py-2 text-xs font-semibold shadow-[0_0_14px_rgba(255,107,0,0.18)] hover:border-[#FF6B00] transition-all"
              >
                Offerings →
              </Link>
            </div>
            <div className="pt-1">
              <Link
                href={`/b/${activeBiz.slug || activeBiz.id}`}
                target="_blank"
                className="text-xs font-semibold text-[var(--cera-orange-text)] hover:underline"
              >
                Open Live Public Business Page ↗
              </Link>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[var(--cera-border)] text-center">
              <div>
                <p className="text-sm font-bold">{activeBiz.establishedYear}</p>
                <p className="text-[10px] text-[var(--cera-text-muted)]">Est.</p>
              </div>
              <div>
                <p className="text-sm font-bold">{activeBiz.fteCount}+</p>
                <p className="text-[10px] text-[var(--cera-text-muted)]">Team</p>
              </div>
              <div>
                <p className="text-sm font-bold">{activeBiz.portfolio.length}</p>
                <p className="text-[10px] text-[var(--cera-text-muted)]">Projects</p>
              </div>
              <div>
                <p className="text-sm font-bold">{activeBiz.locationsCount}</p>
                <p className="text-[10px] text-[var(--cera-text-muted)]">Locations</p>
              </div>
            </div>

            {activeBiz.serviceAreas.length > 0 && (
              <div>
                <p className="text-xs font-bold mb-1">Service Areas</p>
                <p className="text-xs text-[var(--cera-text-muted)] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[var(--cera-orange-text)]" />
                  {activeBiz.serviceAreas.join(" • ")}
                </p>
              </div>
            )}

            {/* Portfolio Gallery strip matching Uploaded Image 2 */}
            <div className="space-y-2 pt-2 border-t border-[var(--cera-border)]">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold">Portfolio Gallery</p>
                <button
                  type="button"
                  onClick={() => onNavigate("portfolio")}
                  className="text-[11px] font-semibold text-[var(--cera-orange-text)] hover:underline cursor-pointer"
                >
                  View All →
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(activeBiz.portfolio.length > 0
                  ? activeBiz.portfolio.slice(0, 3).map((item, i) => ({
                      id: item.id,
                      title: item.title,
                      img:
                        item.mediaUrl && item.mediaUrl.startsWith("http")
                          ? item.mediaUrl
                          : i === 0
                          ? "/images/cera/hero-skyline.jpg"
                          : i === 1
                          ? "/images/cera/portfolio-wave.jpg"
                          : "/images/explore/demo-anchor.jpg",
                    }))
                  : [
                      {
                        id: "sample-1",
                        title: "Flagship Skyline",
                        img: "/images/cera/hero-skyline.jpg",
                      },
                      {
                        id: "sample-2",
                        title: "Digital Showcase",
                        img: "/images/cera/portfolio-wave.jpg",
                      },
                      {
                        id: "sample-3",
                        title: "Studio & Media",
                        img: "/images/explore/demo-anchor.jpg",
                      },
                    ]
                ).map((g) => (
                  <div
                    key={g.id}
                    onClick={() => onNavigate("portfolio")}
                    className="relative h-20 rounded-xl overflow-hidden border border-[var(--cera-border)] cursor-pointer group"
                  >
                    <img
                      src={g.img}
                      alt={g.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                    <span className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-lg bg-black/75 border border-white/25 flex items-center justify-center text-white">
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </GlowCard>
      </div>
    );
  }

  // Screen 11: Business Overview
  const isActiveBiz =
    data.activeContext.type === "business" &&
    data.activeContext.businessId === activeBiz.id;

  return (
    <div className="space-y-4">
      <SubScreenHeader
        title="Business Overview"
        subtitle="Manage company profile, capabilities, access & isolated storage."
        onBack={() => onNavigate("selector")}
        rightSlot={
          <OutlineButton
            onClick={() => onNavigate("selector")}
            className="text-xs px-3 py-1.5"
          >
            Switch
          </OutlineButton>
        }
      />

      {!isActiveBiz && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-xs text-[var(--cera-text)]">
            Viewing <strong>{activeBiz.name}</strong> while your active workspace
            is{" "}
            <strong>
              {data.activeContext.type === "business"
                ? "another business"
                : "Personal"}
            </strong>
            .
          </p>
          <OrangeButton
            onClick={() => switchActiveIdentity("business", activeBiz.id)}
            className="px-3 py-1 text-xs shrink-0"
          >
            Activate Now
          </OrangeButton>
        </div>
      )}

      <GlowCard glow={isActiveBiz} className="p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--cera-nested-bg)] border border-[#FF6B00]/45 flex items-center justify-center overflow-hidden">
              {activeBiz.logoUrl ? (
                <img
                  src={activeBiz.logoUrl}
                  alt={activeBiz.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Building2 className="w-6 h-6 text-[var(--cera-orange-text)]" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold">{activeBiz.name}</h3>
              <p className="text-xs text-[var(--cera-text-muted)]">
                {activeBiz.industry}
              </p>
            </div>
          </div>
          {isActiveBiz ? (
            <StatusBadge label="Active Context" tone="green" />
          ) : (
            <OrangeButton
              onClick={() => switchActiveIdentity("business", activeBiz.id)}
              className="px-3.5 py-1.5 text-xs"
            >
              <Check className="w-3.5 h-3.5" /> Activate
            </OrangeButton>
          )}
        </div>

        <ProgressBar
          value={activeBiz.completeness}
          label="Business Profile Completeness"
        />

        <div className="grid grid-cols-3 gap-2">
          <OutlineButton
            glow
            onClick={() => openEditBusinessModal(activeBiz)}
            className="py-2 px-2 text-xs whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5 shrink-0 text-[var(--cera-orange-text)]" /> Edit Info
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
            onClick={() => setShareBizModal(true)}
            className="py-2 px-2 text-xs whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0 text-[var(--cera-orange-text)]" /> Share
          </OutlineButton>
        </div>
      </GlowCard>

      <div className="grid grid-cols-4 gap-2">
        {[
          { label: "Products", val: activeBiz.productLines.length },
          { label: "Clients", val: activeBiz.majorClients.length },
          { label: "Team", val: activeBiz.members.length },
          { label: "Locations", val: Math.max(1, activeBiz.officeLocations.length) },
        ].map((st) => (
          <GlowCard key={st.label} className="p-3 text-center">
            <p className="text-base font-bold text-[var(--cera-orange-text)] tabular-nums">
              {st.val}
            </p>
            <p className="text-[10px] text-[var(--cera-text-muted)]">{st.label}</p>
          </GlowCard>
        ))}
      </div>

      <div className="space-y-2.5">
        {[
          {
            title: "Capabilities & Infrastructure",
            sub: `${activeBiz.serviceCategories.length} services • ${activeBiz.equipmentList.length} equipment • ${activeBiz.fteCount} FTEs`,
            icon: Layers,
            screen: "capabilities" as BusinessScreen,
          },
          {
            title: "Portfolio & Compliance Credentials",
            sub: `${activeBiz.portfolio.length} projects • ${activeBiz.credentials.length} credentials`,
            icon: FileBadge2,
            screen: "portfolio" as BusinessScreen,
          },
          {
            title: "Representatives & Access Control",
            sub: `${activeBiz.members.length} team members • Scoped permissions`,
            icon: Users,
            screen: "representatives" as BusinessScreen,
          },
          {
            title: "Business Storage (Versioned)",
            sub: isActiveBiz
              ? `${data.storage.length} company files • Approved locks`
              : "Activate this business to browse its isolated storage",
            icon: HardDrive,
            screen: "storage" as BusinessScreen,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <GlowCard
              key={item.title}
              onClick={() => {
                if (item.screen === "storage" && !isActiveBiz) {
                  switchActiveIdentity("business", activeBiz.id).then(() =>
                    onNavigate("storage")
                  );
                } else {
                  onNavigate(item.screen);
                }
              }}
              className="p-4 flex items-center justify-between gap-3 hover:border-[#FF6B00]/50"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/30 flex items-center justify-center text-[var(--cera-orange-text)]">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold">{item.title}</p>
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    {item.sub}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)]" />
            </GlowCard>
          );
        })}

        <Link href="/explore" className="block">
          <GlowCard className="p-4 space-y-2 hover:border-[#FF6B00]/50">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/30 flex items-center justify-center text-[var(--cera-orange-text)]">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold">Linked Explore Offerings</p>
                  <p className="text-[11px] text-[var(--cera-text-muted)]">
                    {isActiveBiz
                      ? `${data.workspace.listings.length} offering${
                          data.workspace.listings.length === 1 ? "" : "s"
                        } in this business workspace • Open Explore`
                      : "Activate this business to manage linked Explore offerings"}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--cera-text-muted)]" />
            </div>
            {isActiveBiz && data.workspace.listings.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {data.workspace.listings.slice(0, 3).map((listing) => (
                  <span
                    key={listing.id}
                    className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-2.5 py-0.5 text-[10px] font-medium"
                  >
                    {listing.title}
                  </span>
                ))}
              </div>
            )}
          </GlowCard>
        </Link>
      </div>

      {activeBiz.website && (
        <GlowCard className="p-3.5 flex items-center justify-between">
          <span className="text-xs text-[var(--cera-text-muted)] flex items-center gap-2">
            <Globe className="w-4 h-4 text-[var(--cera-orange-text)]" /> {activeBiz.website}
          </span>
          <a
            href={activeBiz.website}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold text-[var(--cera-orange-text)]"
          >
            Visit →
          </a>
        </GlowCard>
      )}

      {/* Edit Existing Business Identity Modal */}
      <ModalSheet
        open={editBizModal}
        onClose={() => setEditBizModal(false)}
        title="Edit Business Identity"
        subtitle="Update company name, logo, industry, description & website."
      >
        <form onSubmit={saveBusinessIdentity} className="space-y-3">
          <input
            required
            value={ebName}
            onChange={(e) => setEbName(e.target.value)}
            placeholder="Company Name"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none"
          />
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] flex items-center justify-center overflow-hidden shrink-0">
              {ebLogoUrl ? (
                <img src={ebLogoUrl} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <Building2 className="w-5 h-5 text-[var(--cera-orange-text)]" />
              )}
            </div>
            <FileUploadButton
              label="Change Logo"
              accept="image/*"
              bucketType="public"
              category="business-logos"
              contextType="business"
              businessId={activeBiz.id}
              onUploaded={(up) => {
                if (up.publicUrl) setEbLogoUrl(up.publicUrl);
                onToast("Logo uploaded");
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={ebIndustry}
              onChange={(e) => setEbIndustry(e.target.value)}
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            >
              {LAUNCH_INDUSTRIES.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.label}
                </option>
              ))}
            </select>
            <select
              value={ebType}
              onChange={(e) =>
                setEbType(e.target.value as "startup" | "sme" | "enterprise" | "other")
              }
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            >
              <option value="startup">Startup</option>
              <option value="sme">SME</option>
              <option value="enterprise">Enterprise</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={ebLocation}
              onChange={(e) => setEbLocation(e.target.value)}
              placeholder="Location"
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
            <input
              value={ebEstYear}
              onChange={(e) => setEbEstYear(e.target.value)}
              placeholder="Est. Year (e.g. 2019)"
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none"
            />
          </div>
          <input
            value={ebWebsite}
            onChange={(e) => setEbWebsite(e.target.value)}
            placeholder="Website (https://...)"
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
          />
          <textarea
            rows={3}
            maxLength={300}
            value={ebDesc}
            onChange={(e) => setEbDesc(e.target.value)}
            placeholder="Short description..."
            className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2 text-xs text-[var(--cera-text)] outline-none"
          />
          <OrangeButton type="submit" className="w-full">
            Save Business Info
          </OrangeButton>
        </form>
      </ModalSheet>

      {/* Share Business Modal */}
      <ModalSheet
        open={shareBizModal}
        onClose={() => setShareBizModal(false)}
        title={`Share ${activeBiz.name}`}
        subtitle="Share this company profile via WhatsApp, Email, Link, or installed apps."
      >
        <ShareChannelBar
          title={`${activeBiz.name} on CERA Circle`}
          message={`Explore ${activeBiz.name} (${activeBiz.industry}) on CERA Circle:`}
          url={`${
            typeof window !== "undefined" ? window.location.origin : ""
          }/b/${activeBiz.slug || activeBiz.id}`}
          onCopied={(msg) => onToast(msg)}
        />
      </ModalSheet>
    </div>
  );
}
