"use client";

import React, { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeftRight, Download, FileText, Loader2, Upload } from "lucide-react";
import {
  convertFileClientSide,
  formatMatchesAccept,
  getAvailableTargetFormats,
  getFileExtension,
  type TargetFormatId,
} from "@/lib/file-converter";

export function FileConverterModal({
  open,
  onClose,
  accept,
  onUploadConverted,
}: {
  open: boolean;
  onClose: () => void;
  accept?: string;
  onUploadConverted: (file: File) => Promise<void>;
}) {
  const pickerRef = useRef<HTMLInputElement>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [target, setTarget] = useState<TargetFormatId | null>(null);
  const [pdfAllPagesAsZip, setPdfAllPagesAsZip] = useState(true);
  const [busyMode, setBusyMode] = useState<"upload" | "download" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const targets = useMemo(() => {
    if (!sourceFile) return [];
    return getAvailableTargetFormats(sourceFile.name, sourceFile.type);
  }, [sourceFile]);

  const sourceExt = sourceFile ? getFileExtension(sourceFile.name) : "";
  const isPdfToImage =
    sourceExt === "pdf" && (target === "png" || target === "jpg" || target === "webp");

  function handleSelectFile(f: File | null) {
    if (!f) return;
    setSourceFile(f);
    setError(null);
    setStatusNote(null);
    const available = getAvailableTargetFormats(f.name, f.type);
    const preferred =
      available.find((opt) => formatMatchesAccept(opt.ext, opt.mimeType, accept)) ||
      available[0] ||
      null;
    setTarget(preferred?.id || null);
  }

  async function runConversion(action: "upload" | "download") {
    if (!sourceFile || !target) return;
    setBusyMode(action);
    setError(null);
    setStatusNote(null);
    try {
      const result = await convertFileClientSide({
        file: sourceFile,
        target,
        pdfAllPagesAsZip,
      });

      if (action === "download") {
        const url = URL.createObjectURL(result.file);
        const a = document.createElement("a");
        a.href = url;
        a.download = result.file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setStatusNote(`${result.note} — downloaded ${result.file.name}`);
      } else {
        setStatusNote(`${result.note} — uploading...`);
        await onUploadConverted(result.file);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Conversion failed");
    } finally {
      setBusyMode(null);
    }
  }

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[var(--cera-surface)] text-[var(--cera-text)] border border-[var(--cera-border)] shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--cera-border)]">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-[#FF6B00]" />
              Built-in Document &amp; File Converter
            </h3>
            <p className="text-xs text-[var(--cera-text-muted)] mt-0.5">
              Convert locally in your browser (PDF, DOCX, XLSX, CSV, JSON, TXT, HTML, MD, PNG/JPG/WEBP, ZIP) before uploading or downloading.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-1 rounded-lg hover:bg-[var(--cera-surface-elevated)] text-xs text-[var(--cera-text-muted)] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <input
            ref={pickerRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              handleSelectFile(e.target.files?.[0] || null);
              if (pickerRef.current) pickerRef.current.value = "";
            }}
          />

          <button
            type="button"
            onClick={() => pickerRef.current?.click()}
            className="w-full rounded-xl border border-dashed border-[#FF6B00]/60 bg-[#FF6B00]/8 px-4 py-4 text-center hover:bg-[#FF6B00]/14 transition-colors cursor-pointer"
          >
            <FileText className="w-5 h-5 text-[#FF6B00] mx-auto mb-1.5" />
            <p className="text-xs font-bold text-[var(--cera-text)]">
              {sourceFile ? sourceFile.name : "Choose a file to convert"}
            </p>
            <p className="text-[11px] text-[var(--cera-text-muted)] mt-0.5">
              {sourceFile
                ? `${(sourceFile.size / 1024).toFixed(1)} KB • Click to pick a different file`
                : "Supports Images, PDF, DOCX, XLSX/XLS, CSV, JSON, TXT, MD, HTML, ZIP"}
            </p>
          </button>

          {sourceFile && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold">Convert To Format</p>
                {accept && (
                  <span className="text-[10px] text-[var(--cera-text-muted)]">
                    Highlighted options match this upload field
                  </span>
                )}
              </div>

              {targets.length === 0 ? (
                <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-300">
                  No browser conversions available for this file format.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {targets.map((opt) => {
                    const active = target === opt.id;
                    const recommended = formatMatchesAccept(opt.ext, opt.mimeType, accept);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTarget(opt.id)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs transition-all cursor-pointer ${
                          active
                            ? "border-[#FF6B00] bg-[#FF6B00]/16 font-bold text-[var(--cera-text)]"
                            : recommended
                            ? "border-emerald-500/45 bg-emerald-500/8 text-[var(--cera-text)] hover:border-[#FF6B00]/60"
                            : "border-[var(--cera-border)] bg-[var(--cera-nested-bg)] text-[var(--cera-text-muted)] hover:border-[#FF6B00]/50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="truncate">{opt.label}</span>
                          {recommended && (
                            <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300 shrink-0">
                              Ready
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {isPdfToImage && (
                <label className="flex items-center gap-2 rounded-xl border border-[var(--cera-border)] bg-[var(--cera-nested-bg)] px-3 py-2 text-xs text-[var(--cera-text-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pdfAllPagesAsZip}
                    onChange={(e) => setPdfAllPagesAsZip(e.target.checked)}
                    className="accent-[#FF6B00]"
                  />
                  Multi-page PDFs: export all pages (up to 10) inside a .zip (uncheck for Page 1 only)
                </label>
              )}
            </div>
          )}

          {statusNote && (
            <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-3 py-2 text-xs text-emerald-300">
              {statusNote}
            </p>
          )}
          {error && (
            <p className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={!sourceFile || !target || busyMode !== null}
              onClick={() => runConversion("download")}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--cera-border)] bg-[var(--cera-surface-elevated)] px-4 py-2 text-xs font-semibold text-[var(--cera-text)] hover:border-[#FF6B00]/65 disabled:opacity-45 cursor-pointer"
            >
              {busyMode === "download" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              Convert &amp; Download
            </button>
            <button
              type="button"
              disabled={!sourceFile || !target || busyMode !== null}
              onClick={() => runConversion("upload")}
              className="cera-btn-orange flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              {busyMode === "upload" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              Convert &amp; Upload
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
