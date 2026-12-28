"use client";

export type ConverterCategory =
  | "image"
  | "pdf"
  | "docx"
  | "legacy-doc"
  | "spreadsheet"
  | "text"
  | "archive"
  | "other";

export type TargetFormatId =
  | "pdf"
  | "png"
  | "jpg"
  | "webp"
  | "txt"
  | "html"
  | "md"
  | "csv"
  | "json"
  | "xlsx"
  | "zip";

export interface TargetFormatOption {
  id: TargetFormatId;
  ext: string;
  label: string;
  mimeType: string;
  note?: string;
}

const FORMAT_META: Record<TargetFormatId, TargetFormatOption> = {
  pdf: { id: "pdf", ext: "pdf", label: "PDF Document (.pdf)", mimeType: "application/pdf" },
  png: { id: "png", ext: "png", label: "PNG Image (.png)", mimeType: "image/png" },
  jpg: { id: "jpg", ext: "jpg", label: "JPEG Image (.jpg)", mimeType: "image/jpeg" },
  webp: { id: "webp", ext: "webp", label: "WebP Image (.webp)", mimeType: "image/webp" },
  txt: { id: "txt", ext: "txt", label: "Plain Text (.txt)", mimeType: "text/plain" },
  html: { id: "html", ext: "html", label: "HTML Web Page (.html)", mimeType: "text/html" },
  md: { id: "md", ext: "md", label: "Markdown (.md)", mimeType: "text/markdown" },
  csv: { id: "csv", ext: "csv", label: "CSV Table (.csv)", mimeType: "text/csv" },
  json: { id: "json", ext: "json", label: "JSON Data (.json)", mimeType: "application/json" },
  xlsx: {
    id: "xlsx",
    ext: "xlsx",
    label: "Excel Workbook (.xlsx)",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  },
  zip: { id: "zip", ext: "zip", label: "ZIP Archive (.zip)", mimeType: "application/zip" },
};

export function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  if (idx < 0) return "";
  return fileName.slice(idx + 1).toLowerCase();
}

export function stripExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  return idx > 0 ? fileName.slice(0, idx) : fileName;
}

export function detectSourceCategory(fileName: string, mimeType: string): ConverterCategory {
  const ext = getFileExtension(fileName);
  if (
    ["png", "jpg", "jpeg", "webp", "gif", "bmp", "svg", "avif"].includes(ext) ||
    mimeType.startsWith("image/")
  ) {
    return "image";
  }
  if (ext === "pdf" || mimeType === "application/pdf") return "pdf";
  if (
    ext === "docx" ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "docx";
  }
  if (ext === "doc" || mimeType === "application/msword") return "legacy-doc";
  if (
    ["xlsx", "xls", "ods", "csv", "tsv"].includes(ext) ||
    mimeType === "text/csv" ||
    mimeType.includes("spreadsheet") ||
    mimeType.includes("excel")
  ) {
    return "spreadsheet";
  }
  if (
    ["txt", "md", "markdown", "html", "htm", "json", "xml", "yaml", "yml", "log"].includes(ext) ||
    mimeType.startsWith("text/") ||
    mimeType === "application/json"
  ) {
    return "text";
  }
  if (ext === "zip" || mimeType === "application/zip") return "archive";
  return "other";
}

export function getAvailableTargetFormats(
  fileName: string,
  mimeType: string
): TargetFormatOption[] {
  const ext = getFileExtension(fileName);
  const cat = detectSourceCategory(fileName, mimeType);

  let ids: TargetFormatId[] = [];
  switch (cat) {
    case "image":
      ids = ["pdf", "png", "jpg", "webp", "zip"];
      break;
    case "pdf":
      ids = ["png", "jpg", "webp", "txt", "html", "zip"];
      break;
    case "docx":
      ids = ["pdf", "txt", "html", "md", "zip"];
      break;
    case "spreadsheet":
      ids = ["pdf", "csv", "xlsx", "json", "html", "txt", "zip"];
      break;
    case "text":
      ids =
        ext === "json"
          ? ["pdf", "csv", "xlsx", "txt", "html", "md", "zip"]
          : ["pdf", "txt", "html", "md", "json", "zip"];
      break;
    case "archive":
      ids = ["txt", "zip"];
      break;
    case "legacy-doc":
      ids = ["zip"];
      break;
    default:
      ids = ["zip"];
      break;
  }

  return ids
    .filter((id) => id !== ext && !(id === "jpg" && ext === "jpeg"))
    .map((id) => FORMAT_META[id]);
}

export function formatMatchesAccept(ext: string, mimeType: string, accept?: string): boolean {
  if (!accept || !accept.trim()) return true;
  const tokens = accept
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  for (const tok of tokens) {
    if (tok === "*/*") return true;
    if (tok.startsWith(".") && tok.slice(1) === ext.toLowerCase()) return true;
    if (tok.endsWith("/*")) {
      const prefix = tok.slice(0, -1);
      if (mimeType.toLowerCase().startsWith(prefix)) return true;
    } else if (tok === mimeType.toLowerCase()) {
      return true;
    }
  }
  return false;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapHtmlDocument(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; max-width: 820px; margin: 40px auto; padding: 0 20px; line-height: 1.6; color: #18181b; }
    h1,h2,h3 { color: #09090b; }
    table { border-collapse: collapse; width: 100%; margin: 16px 0; font-size: 13px; }
    th, td { border: 1px solid #d4d4d8; padding: 6px 10px; text-align: left; }
    th { background: #f4f4f5; }
    pre { background: #f4f4f5; padding: 14px; border-radius: 8px; overflow-x: auto; white-space: pre-wrap; }
  </style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

function htmlToPlainText(html: string): string {
  if (typeof window !== "undefined" && typeof DOMParser !== "undefined") {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return (doc.body.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
  }
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function htmlToMarkdown(html: string): string {
  return html
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, "# $1\n\n")
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, "## $1\n\n")
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, "### $1\n\n")
    .replace(/<li[^>]*>(.*?)<\/li>/gi, "- $1\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, "**$1**")
    .replace(/<b[^>]*>(.*?)<\/b>/gi, "**$1**")
    .replace(/<em[^>]*>(.*?)<\/em>/gi, "*$1*")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function createTextPdfFile(baseName: string, title: string, plainText: string): Promise<File> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;

  let y = 52;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  const titleLines = doc.splitTextToSize(title, maxWidth) as string[];
  for (const line of titleLines) {
    doc.text(line, margin, y);
    y += 18;
  }

  y += 6;
  doc.setDrawColor(220, 220, 220);
  doc.line(margin, y, pageWidth - margin, y);
  y += 18;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);

  const paragraphs = (plainText || "(Empty document)").split(/\r?\n/);
  for (const para of paragraphs) {
    if (!para.trim()) {
      y += 9;
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      continue;
    }
    const wrapped = doc.splitTextToSize(para, maxWidth) as string[];
    for (const line of wrapped) {
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += 14.5;
    }
  }

  const blob = doc.output("blob");
  return new File([blob], `${baseName}.pdf`, { type: "application/pdf" });
}

async function loadImageElement(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Could not decode image file"));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function convertImageFile(
  file: File,
  target: "png" | "jpg" | "webp" | "pdf"
): Promise<File> {
  const baseName = stripExtension(file.name);
  const img = await loadImageElement(file);
  const width = Math.max(1, img.naturalWidth || img.width || 1200);
  const height = Math.max(1, img.naturalHeight || img.height || 800);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  if (target === "jpg" || target === "pdf") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  if (target === "pdf") {
    const { jsPDF } = await import("jspdf");
    const orientation = width > height ? "landscape" : "portrait";
    const doc = new jsPDF({ orientation, unit: "pt", format: "a4" });
    const pw = doc.internal.pageSize.getWidth() - 40;
    const ph = doc.internal.pageSize.getHeight() - 40;
    const ratio = Math.min(pw / width, ph / height);
    const drawW = width * ratio;
    const drawH = height * ratio;
    const x = (doc.internal.pageSize.getWidth() - drawW) / 2;
    const y = (doc.internal.pageSize.getHeight() - drawH) / 2;
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    doc.addImage(dataUrl, "JPEG", x, y, drawW, drawH);
    const blob = doc.output("blob");
    return new File([blob], `${baseName}.pdf`, { type: "application/pdf" });
  }

  const outMime = FORMAT_META[target].mimeType;
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error(`Failed to encode ${target.toUpperCase()}`))),
      outMime,
      0.92
    );
  });
  return new File([blob], `${baseName}.${target}`, { type: outMime });
}

export interface ConvertFileResult {
  file: File;
  note: string;
}

export async function convertFileClientSide(params: {
  file: File;
  target: TargetFormatId;
  pdfAllPagesAsZip?: boolean;
}): Promise<ConvertFileResult> {
  const { file, target, pdfAllPagesAsZip = true } = params;
  const baseName = stripExtension(file.name);
  const ext = getFileExtension(file.name);
  const cat = detectSourceCategory(file.name, file.type);

  if (cat === "legacy-doc" && target !== "zip") {
    throw new Error(
      "Legacy binary .doc files require Word or LibreOffice. Save as .docx or .pdf first, or archive as .zip."
    );
  }

  // Any file -> ZIP
  if (target === "zip") {
    const JSZip = (await import("jszip")).default;
    const zip = new JSZip();
    zip.file(file.name, await file.arrayBuffer());
    const blob = await zip.generateAsync({ type: "blob" });
    return {
      file: new File([blob], `${baseName}.zip`, { type: "application/zip" }),
      note: `Compressed ${file.name} into ${baseName}.zip`,
    };
  }

  // Image conversions
  if (cat === "image") {
    if (target === "png" || target === "jpg" || target === "webp" || target === "pdf") {
      const converted = await convertImageFile(file, target);
      return {
        file: converted,
        note: `Converted image to ${target.toUpperCase()}`,
      };
    }
  }

  // PDF conversions
  if (cat === "pdf") {
    const pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const data = new Uint8Array(await file.arrayBuffer());
    const pdfDoc = await pdfjsLib.getDocument({ data }).promise;
    const totalPages = pdfDoc.numPages;

    if (target === "txt" || target === "html") {
      const chunks: string[] = [];
      const limit = Math.min(totalPages, 30);
      for (let i = 1; i <= limit; i += 1) {
        const page = await pdfDoc.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        if (pageText) chunks.push(`--- Page ${i} ---\n${pageText}`);
      }
      const joined = chunks.join("\n\n") || "(No extractable text found in PDF)";
      if (target === "txt") {
        return {
          file: new File([joined], `${baseName}.txt`, { type: "text/plain" }),
          note: `Extracted text from ${limit} PDF page(s)`,
        };
      }
      const html = wrapHtmlDocument(
        baseName,
        `<h1>${escapeHtml(baseName)}</h1><pre>${escapeHtml(joined)}</pre>`
      );
      return {
        file: new File([html], `${baseName}.html`, { type: "text/html" }),
        note: `Converted ${limit} PDF page(s) to HTML`,
      };
    }

    if (target === "png" || target === "jpg" || target === "webp") {
      const outMime = FORMAT_META[target].mimeType;
      const pagesToRender = pdfAllPagesAsZip && totalPages > 1 ? Math.min(totalPages, 10) : 1;

      const renderPageBlob = async (pageNum: number): Promise<Blob> => {
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: 1.75 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas context unavailable");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        return await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("PDF page render failed"))),
            outMime,
            0.92
          );
        });
      };

      if (pagesToRender === 1) {
        const blob = await renderPageBlob(1);
        return {
          file: new File([blob], `${baseName}.${target}`, { type: outMime }),
          note:
            totalPages > 1
              ? `Rendered page 1 of ${totalPages} as ${target.toUpperCase()}`
              : `Rendered PDF as ${target.toUpperCase()}`,
        };
      }

      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      for (let i = 1; i <= pagesToRender; i += 1) {
        zip.file(`${baseName}-page-${i}.${target}`, await renderPageBlob(i));
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      return {
        file: new File([zipBlob], `${baseName}-pages-${target}.zip`, {
          type: "application/zip",
        }),
        note: `Rendered ${pagesToRender} PDF pages as ${target.toUpperCase()} inside a ZIP`,
      };
    }
  }

  // DOCX conversions
  if (cat === "docx") {
    const mammoth = await import("mammoth");
    const arrayBuffer = await file.arrayBuffer();
    const [{ value: bodyHtml }, { value: rawText }] = await Promise.all([
      mammoth.convertToHtml({ arrayBuffer }),
      mammoth.extractRawText({ arrayBuffer }),
    ]);

    if (target === "txt") {
      return {
        file: new File([rawText.trim()], `${baseName}.txt`, { type: "text/plain" }),
        note: `Extracted text from ${file.name}`,
      };
    }
    if (target === "html") {
      const html = wrapHtmlDocument(baseName, bodyHtml);
      return {
        file: new File([html], `${baseName}.html`, { type: "text/html" }),
        note: `Converted ${file.name} to HTML`,
      };
    }
    if (target === "md") {
      const md = htmlToMarkdown(bodyHtml) || rawText.trim();
      return {
        file: new File([md], `${baseName}.md`, { type: "text/markdown" }),
        note: `Converted ${file.name} to Markdown`,
      };
    }
    if (target === "pdf") {
      const pdfFile = await createTextPdfFile(baseName, baseName, rawText.trim());
      return {
        file: pdfFile,
        note: `Converted ${file.name} to text PDF`,
      };
    }
  }

  // Spreadsheet conversions (XLSX / XLS / ODS / CSV / TSV)
  if (cat === "spreadsheet") {
    const XLSX = await import("xlsx");
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: "array" });
    const firstSheetName = wb.SheetNames[0];
    if (!firstSheetName) throw new Error("Spreadsheet has no sheets");
    const sheet = wb.Sheets[firstSheetName];

    if (target === "csv") {
      const csv = XLSX.utils.sheet_to_csv(sheet);
      return {
        file: new File([csv], `${baseName}.csv`, { type: "text/csv" }),
        note: `Exported "${firstSheetName}" as CSV`,
      };
    }
    if (target === "json") {
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
      return {
        file: new File([JSON.stringify(rows, null, 2)], `${baseName}.json`, {
          type: "application/json",
        }),
        note: `Exported ${rows.length} row(s) as JSON`,
      };
    }
    if (target === "xlsx") {
      const out = XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
      return {
        file: new File([out], `${baseName}.xlsx`, {
          type: FORMAT_META.xlsx.mimeType,
        }),
        note: `Converted ${file.name} to Excel (.xlsx)`,
      };
    }
    if (target === "html") {
      const tableHtml = XLSX.utils.sheet_to_html(sheet);
      const html = wrapHtmlDocument(baseName, `<h1>${escapeHtml(baseName)}</h1>${tableHtml}`);
      return {
        file: new File([html], `${baseName}.html`, { type: "text/html" }),
        note: `Exported "${firstSheetName}" as HTML table`,
      };
    }
    if (target === "txt" || target === "pdf") {
      const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: "" });
      const lines = rows
        .map((r) => r.map((c) => String(c ?? "").trim()).join(" | "))
        .filter((l) => l.replace(/\|/g, "").trim().length > 0)
        .join("\n");
      if (target === "txt") {
        return {
          file: new File([lines], `${baseName}.txt`, { type: "text/plain" }),
          note: `Exported "${firstSheetName}" as plain text`,
        };
      }
      const pdfFile = await createTextPdfFile(baseName, `${baseName} — ${firstSheetName}`, lines);
      return {
        file: pdfFile,
        note: `Converted "${firstSheetName}" to PDF`,
      };
    }
  }

  // Archive inspect -> TXT summary
  if (cat === "archive" && target === "txt") {
    const JSZip = (await import("jszip")).default;
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const entries = Object.values(zip.files).filter((entry) => !entry.dir);
    const parts: string[] = [
      `Archive: ${file.name} (${entries.length} files)`,
      entries.map((e) => `- ${e.name}`).join("\n"),
    ];
    for (const entry of entries.slice(0, 6)) {
      const lower = entry.name.toLowerCase();
      if (
        lower.endsWith(".txt") ||
        lower.endsWith(".md") ||
        lower.endsWith(".csv") ||
        lower.endsWith(".json")
      ) {
        const text = await entry.async("string");
        parts.push(`\n=== ${entry.name} ===\n${text.slice(0, 4000)}`);
      }
    }
    return {
      file: new File([parts.join("\n\n")], `${baseName}-contents.txt`, {
        type: "text/plain",
      }),
      note: `Extracted manifest & text contents from ${file.name}`,
    };
  }

  // Text / Markdown / HTML / JSON
  if (cat === "text") {
    const raw = await file.text();
    const isHtml = ext === "html" || ext === "htm";

    if (ext === "json" && (target === "csv" || target === "xlsx")) {
      const parsed = JSON.parse(raw);
      const rows = Array.isArray(parsed) ? parsed : [parsed];
      const XLSX = await import("xlsx");
      const sheet = XLSX.utils.json_to_sheet(rows);
      if (target === "csv") {
        return {
          file: new File([XLSX.utils.sheet_to_csv(sheet)], `${baseName}.csv`, {
            type: "text/csv",
          }),
          note: `Converted JSON (${rows.length} row(s)) to CSV`,
        };
      }
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, sheet, "Data");
      const out = XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
      return {
        file: new File([out], `${baseName}.xlsx`, { type: FORMAT_META.xlsx.mimeType }),
        note: `Converted JSON (${rows.length} row(s)) to Excel (.xlsx)`,
      };
    }

    if (target === "txt") {
      const plain = isHtml ? htmlToPlainText(raw) : raw;
      return {
        file: new File([plain], `${baseName}.txt`, { type: "text/plain" }),
        note: `Converted ${file.name} to TXT`,
      };
    }
    if (target === "md") {
      const md = isHtml ? htmlToMarkdown(raw) : raw;
      return {
        file: new File([md], `${baseName}.md`, { type: "text/markdown" }),
        note: `Converted ${file.name} to Markdown`,
      };
    }
    if (target === "json") {
      const payload = {
        fileName: file.name,
        lines: raw.split(/\r?\n/),
        text: raw,
      };
      return {
        file: new File([JSON.stringify(payload, null, 2)], `${baseName}.json`, {
          type: "application/json",
        }),
        note: `Wrapped ${file.name} as structured JSON`,
      };
    }
    if (target === "html") {
      const body = isHtml ? raw : `<pre>${escapeHtml(raw)}</pre>`;
      const out = isHtml ? raw : wrapHtmlDocument(baseName, `<h1>${escapeHtml(baseName)}</h1>${body}`);
      return {
        file: new File([out], `${baseName}.html`, { type: "text/html" }),
        note: `Converted ${file.name} to HTML`,
      };
    }
    if (target === "pdf") {
      const plain = isHtml ? htmlToPlainText(raw) : raw;
      const pdfFile = await createTextPdfFile(baseName, baseName, plain);
      return {
        file: pdfFile,
        note: `Converted ${file.name} to PDF`,
      };
    }
  }

  throw new Error(`Conversion from .${ext || "unknown"} to .${target} is not supported in browser.`);
}
