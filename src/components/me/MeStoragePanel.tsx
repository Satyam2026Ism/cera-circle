"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  FolderOpen,
  Lock,
  Pencil,
  Share2,
  Trash2,
  Upload,
} from "lucide-react";
import {
  FileUploadButton,
  GlowCard,
  ModalSheet,
  OutlineButton,
  StatusBadge,
  SubScreenHeader,
} from "@/components/ui/Primitives";
import { StorageFileRecord } from "@/types/cera";
import { formatBytes, formatShortDate } from "@/lib/utils";

export function MeStoragePanel({
  files,
  contextType,
  businessId,
  businessName,
  storageProvider,
  onBack,
  onRefresh,
  onToast,
}: {
  files: StorageFileRecord[];
  contextType: "personal" | "business";
  businessId: string | null;
  businessName?: string | null;
  storageProvider: "r2" | "local";
  onBack?: () => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [folder, setFolder] = useState("General");
  const [selectedFile, setSelectedFile] = useState<StorageFileRecord | null>(
    null
  );
  const [renamingFile, setRenamingFile] = useState<StorageFileRecord | null>(
    null
  );
  const [newName, setNewName] = useState("");
  const [changeNote, setChangeNote] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const folders = ["All", "General", "Proposals", "Credentials", "Media", "SOPs"];
  const [activeFolder, setActiveFolder] = useState("All");

  const visibleFiles =
    activeFolder === "All"
      ? files
      : files.filter((f) => f.folder.toLowerCase() === activeFolder.toLowerCase());

  async function handleCommitNewFile(uploaded: {
    storageKey: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
  }) {
    const res = await fetch("/api/v1/storage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "commit",
        name: uploaded.fileName,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        folder,
        bucketType: "private",
        contextType,
        businessId,
        storageKey: uploaded.storageKey,
        changeNote: "Initial upload",
      }),
    });
    if (res.ok) {
      await onRefresh();
      onToast(`${uploaded.fileName} saved as v1.0`);
    }
  }

  async function handleCommitNewVersion(
    targetFile: StorageFileRecord,
    uploaded: {
      storageKey: string;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
    }
  ) {
    const res = await fetch("/api/v1/storage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "commit",
        fileId: targetFile.id,
        name: targetFile.name,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        folder: targetFile.folder,
        bucketType: "private",
        contextType,
        businessId,
        storageKey: uploaded.storageKey,
        changeNote: changeNote.trim() || "Updated revision",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setChangeNote("");
      await onRefresh();
      onToast(`Uploaded ${data.versionLabel} for ${targetFile.name}`);
    }
  }

  async function handleApproveVersion(versionId: string) {
    setBusyId(versionId);
    try {
      const res = await fetch("/api/v1/storage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve_version", versionId }),
      });
      if (res.ok) {
        await onRefresh();
        onToast("Version approved & locked (immutable audit protection)");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDownload(versionId: string) {
    const res = await fetch("/api/v1/storage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "download_url", versionId }),
    });
    if (res.ok) {
      const { url } = await res.json();
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }

  async function handleRename() {
    if (!renamingFile || !newName.trim()) return;
    await fetch("/api/v1/storage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "rename",
        fileId: renamingFile.id,
        name: newName.trim(),
      }),
    });
    setRenamingFile(null);
    setNewName("");
    await onRefresh();
    onToast("File renamed");
  }

  async function handleToggleShare(file: StorageFileRecord) {
    await fetch("/api/v1/storage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_share",
        fileId: file.id,
        isShared: !file.isShared,
      }),
    });
    await onRefresh();
    onToast(!file.isShared ? "File marked shared within context" : "File set to private");
  }

  async function handleDelete(file: StorageFileRecord) {
    const res = await fetch("/api/v1/storage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_file", fileId: file.id }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      onToast(err.error || "Could not delete file");
      return;
    }
    setSelectedFile(null);
    await onRefresh();
    onToast("File deleted");
  }

  return (
    <div className="space-y-4">
      <SubScreenHeader
        title="My Storage & File Versioning"
        subtitle={
          contextType === "business"
            ? `Isolated Business Storage for ${businessName || "Company"} • Approved versions cannot be silently overwritten.`
            : "Private Personal Storage • Files stay strictly separate from Business records."
        }
        onBack={onBack}
        rightSlot={
          <StatusBadge
            label={storageProvider === "r2" ? "Cloudflare R2" : "Local Safe Store"}
            tone={storageProvider === "r2" ? "green" : "amber"}
          />
        }
      />

      {/* Upload Box */}
      <GlowCard glow className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold">Upload to Authoritative Library</p>
            <p className="text-xs text-[var(--cera-text-muted)]">
              Starts cleanly at v1.0; new uploads create new version history.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={folder}
              onChange={(e) => setFolder(e.target.value)}
              className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
            >
              <option value="General">General</option>
              <option value="Proposals">Proposals</option>
              <option value="Credentials">Credentials</option>
              <option value="Media">Media</option>
              <option value="SOPs">SOPs</option>
            </select>
            <FileUploadButton
              label="Upload File"
              bucketType="private"
              category="my-storage"
              contextType={contextType}
              businessId={businessId}
              onUploaded={handleCommitNewFile}
            />
          </div>
        </div>
      </GlowCard>

      {/* Folder Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {folders.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setActiveFolder(f)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
              activeFolder === f
                ? "bg-[#FF6B00] border-[#FF8C24] text-white"
                : "bg-[var(--cera-surface)] border-[var(--cera-border)] text-[var(--cera-text-muted)]"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* File List */}
      {visibleFiles.length === 0 ? (
        <GlowCard className="p-8 text-center space-y-2">
          <FolderOpen className="w-8 h-8 text-[var(--cera-orange-text)] mx-auto opacity-80" />
          <p className="text-sm font-semibold">No files in this folder yet</p>
          <p className="text-xs text-[var(--cera-text-muted)]">
            Upload a file above to track versions (v1.0, v2.0) and approval locks.
          </p>
        </GlowCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleFiles.map((file) => {
            const latest = file.versions[0];
            const hasApproved = file.versions.some((v) => v.isApproved);
            return (
              <GlowCard key={file.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/35 flex items-center justify-center shrink-0 text-[var(--cera-orange-text)]">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{file.name}</p>
                      <p className="text-[11px] text-[var(--cera-text-muted)]">
                        {file.folder} • {latest?.versionLabel || "v1.0"} •{" "}
                        {formatBytes(latest?.sizeBytes || 0)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {hasApproved && <StatusBadge label="Approved Lock" tone="green" />}
                    {file.isShared && <StatusBadge label="Shared" tone="orange" />}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {latest && (
                    <OutlineButton
                      onClick={() => handleDownload(latest.id)}
                      className="px-3 py-1.5 text-xs"
                    >
                      <Download className="w-3.5 h-3.5" /> Open
                    </OutlineButton>
                  )}
                  <OutlineButton
                    onClick={() => setSelectedFile(file)}
                    className="px-3 py-1.5 text-xs"
                  >
                    <Upload className="w-3.5 h-3.5" /> Versions ({file.versions.length})
                  </OutlineButton>
                  <OutlineButton
                    onClick={() => {
                      setRenamingFile(file);
                      setNewName(file.name);
                    }}
                    className="px-2.5 py-1.5 text-xs"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </OutlineButton>
                  <OutlineButton
                    onClick={() => handleToggleShare(file)}
                    className="px-2.5 py-1.5 text-xs"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </OutlineButton>
                </div>
              </GlowCard>
            );
          })}
        </div>
      )}

      {/* Version History & Protected Approval Modal */}
      <ModalSheet
        open={Boolean(selectedFile)}
        onClose={() => setSelectedFile(null)}
        title={selectedFile?.name || "File Versions"}
        subtitle="Approved versions are immutable. New uploads automatically create the next version."
      >
        {selectedFile && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3.5 space-y-2.5">
              <p className="text-xs font-bold">Upload New Version</p>
              <input
                type="text"
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
                placeholder="Change note (e.g. Updated client scope & pricing)"
                className="w-full rounded-lg border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3 py-2 text-xs text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
              />
              <FileUploadButton
                label="Upload Next Version"
                bucketType="private"
                category="my-storage"
                contextType={contextType}
                businessId={businessId}
                onUploaded={(up) => handleCommitNewVersion(selectedFile, up)}
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--cera-text-muted)] uppercase tracking-wider">
                Version History
              </p>
              {(
                files.find((f) => f.id === selectedFile.id)?.versions ||
                selectedFile.versions
              ).map((ver) => (
                <div
                  key={ver.id}
                  className="rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[var(--cera-orange-text)]">
                        {ver.versionLabel}
                      </span>
                      {ver.isApproved ? (
                        <StatusBadge label="Approved & Locked" tone="green" />
                      ) : (
                        <StatusBadge label="Draft Version" tone="neutral" />
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
                      {ver.changeNote} • {formatBytes(ver.sizeBytes)} •{" "}
                      {formatShortDate(ver.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownload(ver.id)}
                      className="p-1.5 rounded-lg border border-[var(--cera-border)] hover:border-[#FF6B00] text-xs cursor-pointer"
                      title="Download version"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    {!ver.isApproved && (
                      <button
                        type="button"
                        disabled={busyId === ver.id}
                        onClick={() => handleApproveVersion(ver.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        <Lock className="w-3 h-3" /> Approve
                      </button>
                    )}
                    {ver.isApproved && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 ml-1" />
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end border-t border-[var(--cera-border)]">
              <button
                type="button"
                onClick={() => handleDelete(selectedFile)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete File (if unapproved)
              </button>
            </div>
          </div>
        )}
      </ModalSheet>

      {/* Rename Modal */}
      <ModalSheet
        open={Boolean(renamingFile)}
        onClose={() => setRenamingFile(null)}
        title="Rename File"
      >
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="w-full rounded-xl border border-[var(--cera-border)] bg-[var(--cera-input-bg)] px-3.5 py-2.5 text-sm text-[var(--cera-text)] outline-none focus:border-[#FF6B00]"
        />
        <div className="flex justify-end gap-2">
          <OutlineButton onClick={() => setRenamingFile(null)}>Cancel</OutlineButton>
          <button
            type="button"
            onClick={handleRename}
            className="cera-btn-orange rounded-full px-5 py-2 text-xs font-semibold cursor-pointer"
          >
            Save Name
          </button>
        </div>
      </ModalSheet>
    </div>
  );
}
