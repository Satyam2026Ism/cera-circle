import * as zlib from "zlib";
import { checkBusinessAccess } from "@/lib/session";
import { readStoredObjectBuffer, sanitizeStorageKey } from "@/lib/storage";
import { fetchWebsiteSnippet } from "@/lib/ai/gemini";

export interface UploadedAiFileRef {
  name: string;
  storageKey: string;
  mimeType: string;
  bucketType?: "private" | "public";
}

export interface AiInlinePart {
  inlineData: {
    mimeType: string;
    data: string;
  };
}

export interface ExtractedIntakeContext {
  inlineParts: AiInlinePart[];
  extractedTexts: string[];
  filesAnalyzed: number;
  linksFetched: number;
  analyzedSummary: string[];
}

const MAX_FILES_PER_CALL = 4;
const MAX_INLINE_FILE_BYTES = 6 * 1024 * 1024; // 6 MB per file
const MAX_TOTAL_INLINE_BYTES = 10 * 1024 * 1024; // 10 MB total across parts

interface ZipEntryMeta {
  name: string;
  method: number;
  compressedSize: number;
  localHeaderOffset: number;
}

function parseZipDirectory(buf: Buffer): ZipEntryMeta[] {
  if (buf.length < 22) return [];
  const minOffset = Math.max(0, buf.length - 65558);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= minOffset; i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return [];

  const cdSize = buf.readUInt32LE(eocdOffset + 12);
  let cursor = buf.readUInt32LE(eocdOffset + 16);
  const cdEnd = Math.min(buf.length, cursor + cdSize);
  const entries: ZipEntryMeta[] = [];

  while (cursor + 46 <= cdEnd && entries.length < 80) {
    if (buf.readUInt32LE(cursor) !== 0x02014b50) break;
    const method = buf.readUInt16LE(cursor + 10);
    const compressedSize = buf.readUInt32LE(cursor + 20);
    const nameLen = buf.readUInt16LE(cursor + 28);
    const extraLen = buf.readUInt16LE(cursor + 30);
    const commentLen = buf.readUInt16LE(cursor + 32);
    const localHeaderOffset = buf.readUInt32LE(cursor + 42);
    if (cursor + 46 + nameLen > cdEnd) break;
    const name = buf.subarray(cursor + 46, cursor + 46 + nameLen).toString("utf8");
    entries.push({ name, method, compressedSize, localHeaderOffset });
    cursor += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function inflateZipEntry(buf: Buffer, entry: ZipEntryMeta): Buffer | null {
  const off = entry.localHeaderOffset;
  if (off + 30 > buf.length || buf.readUInt32LE(off) !== 0x04034b50) return null;
  if (entry.compressedSize > 3 * 1024 * 1024) return null;
  const localNameLen = buf.readUInt16LE(off + 26);
  const localExtraLen = buf.readUInt16LE(off + 28);
  const dataStart = off + 30 + localNameLen + localExtraLen;
  const dataEnd = dataStart + entry.compressedSize;
  if (dataEnd > buf.length) return null;
  const slice = buf.subarray(dataStart, dataEnd);
  try {
    if (entry.method === 0) return Buffer.from(slice);
    if (entry.method === 8) return zlib.inflateRawSync(slice);
  } catch {
    return null;
  }
  return null;
}

function xmlToPlainText(xml: string): string {
  return xml
    .replace(/<\/w:p>/g, "\n")
    .replace(/<\/w:tr>/g, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function inferNormalizedMime(fileName: string, mimeType: string): string {
  const lower = fileName.toLowerCase();
  if (mimeType === "application/pdf" || lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png") || mimeType === "image/png") return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg") || mimeType === "image/jpeg") {
    return "image/jpeg";
  }
  if (lower.endsWith(".webp") || mimeType === "image/webp") return "image/webp";
  if (lower.endsWith(".gif") || mimeType === "image/gif") return "image/gif";
  if (lower.endsWith(".docx")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (lower.endsWith(".zip")) return "application/zip";
  if (
    lower.endsWith(".txt") ||
    lower.endsWith(".md") ||
    lower.endsWith(".csv") ||
    lower.endsWith(".json") ||
    mimeType.startsWith("text/")
  ) {
    return "text/plain";
  }
  return mimeType || "application/octet-stream";
}

async function isAuthorizedStorageKey(userId: string, safeKey: string): Promise<boolean> {
  if (safeKey.startsWith(`personal/${userId}/`)) return true;
  const bizMatch = safeKey.match(/^business\/([^/]+)\//);
  if (bizMatch?.[1]) {
    const access = await checkBusinessAccess(userId, bizMatch[1]);
    return access.allowed;
  }
  return false;
}

export async function extractAuthorizedIntakeContext(params: {
  userId: string;
  files: UploadedAiFileRef[];
  links?: string[];
}): Promise<ExtractedIntakeContext> {
  const inlineParts: AiInlinePart[] = [];
  const extractedTexts: string[] = [];
  const analyzedSummary: string[] = [];
  let totalInlineBytes = 0;
  let filesAnalyzed = 0;

  for (const file of params.files.slice(0, MAX_FILES_PER_CALL)) {
    const safeKey = sanitizeStorageKey(file.storageKey);
    const allowed = await isAuthorizedStorageKey(params.userId, safeKey);
    if (!allowed) continue;

    try {
      const buf = await readStoredObjectBuffer(file.bucketType || "private", safeKey);
      const mime = inferNormalizedMime(file.name, file.mimeType);

      if (
        mime === "application/pdf" ||
        mime === "image/png" ||
        mime === "image/jpeg" ||
        mime === "image/webp" ||
        mime === "image/gif"
      ) {
        if (
          buf.length <= MAX_INLINE_FILE_BYTES &&
          totalInlineBytes + buf.length <= MAX_TOTAL_INLINE_BYTES
        ) {
          inlineParts.push({
            inlineData: {
              mimeType: mime,
              data: buf.toString("base64"),
            },
          });
          totalInlineBytes += buf.length;
          filesAnalyzed += 1;
          analyzedSummary.push(`${file.name} (${mime === "application/pdf" ? "PDF read" : "image inspected"})`);
        } else {
          extractedTexts.push(`[File "${file.name}" attached (${Math.round(buf.length / 1024)} KB) — exceeded inline limit]`);
        }
        continue;
      }

      if (mime === "text/plain") {
        const snippet = buf.toString("utf8").replace(/\s+/g, " ").trim().slice(0, 5500);
        if (snippet) {
          extractedTexts.push(`Content of "${file.name}":\n${snippet}`);
          filesAnalyzed += 1;
          analyzedSummary.push(`${file.name} (text read)`);
        }
        continue;
      }

      if (
        mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        mime === "application/zip"
      ) {
        const entries = parseZipDirectory(buf);
        if (file.name.toLowerCase().endsWith(".docx")) {
          const docEntry = entries.find((e) => e.name === "word/document.xml");
          const docBuf = docEntry ? inflateZipEntry(buf, docEntry) : null;
          const plain = docBuf ? xmlToPlainText(docBuf.toString("utf8")).slice(0, 6000) : "";
          if (plain) {
            extractedTexts.push(`Resume / Document "${file.name}":\n${plain}`);
            filesAnalyzed += 1;
            analyzedSummary.push(`${file.name} (DOCX read)`);
          }
        } else if (entries.length > 0) {
          const entryNames = entries
            .filter((e) => !e.name.endsWith("/") && !e.name.startsWith("__MACOSX/"))
            .slice(0, 25)
            .map((e) => e.name);
          extractedTexts.push(
            `Archive "${file.name}" contains ${entries.length} entries: ${entryNames.join(", ")}`
          );
          // Read up to 2 text files or 1 small PDF inside the ZIP
          let zipExtras = 0;
          for (const e of entries) {
            if (zipExtras >= 2) break;
            if (e.name.startsWith("__MACOSX/")) continue;
            const lower = e.name.toLowerCase();
            if (lower.endsWith(".txt") || lower.endsWith(".md") || lower.endsWith(".csv")) {
              const inner = inflateZipEntry(buf, e);
              if (inner) {
                extractedTexts.push(
                  `From "${file.name}/${e.name}": ${inner.toString("utf8").slice(0, 2200)}`
                );
                zipExtras += 1;
              }
            } else if (
              (lower.endsWith(".pdf") || lower.endsWith(".jpg") || lower.endsWith(".png")) &&
              totalInlineBytes < MAX_TOTAL_INLINE_BYTES - 2_000_000
            ) {
              const inner = inflateZipEntry(buf, e);
              if (inner && inner.length <= 3 * 1024 * 1024) {
                const innerMime = inferNormalizedMime(e.name, "");
                inlineParts.push({
                  inlineData: { mimeType: innerMime, data: inner.toString("base64") },
                });
                totalInlineBytes += inner.length;
                zipExtras += 1;
              }
            }
          }
          filesAnalyzed += 1;
          analyzedSummary.push(`${file.name} (ZIP unpacked)`);
        }
      }
    } catch {
      extractedTexts.push(`[Uploaded file "${file.name}" stored cleanly in workspace]`);
    }
  }

  let linksFetched = 0;
  const cleanLinks = (params.links || []).map((l) => l.trim()).filter(Boolean).slice(0, 3);
  if (cleanLinks.length > 0) {
    const snippets = await Promise.all(
      cleanLinks.map(async (url) => {
        const text = await fetchWebsiteSnippet(url);
        if (text) {
          linksFetched += 1;
          analyzedSummary.push(`Link read: ${url}`);
          return `Live Content from "${url}":\n${text.slice(0, 2500)}`;
        }
        return `Portfolio Link provided (live crawl unavailable/bot-protected): ${url}`;
      })
    );
    extractedTexts.push(...snippets);
  }

  return {
    inlineParts,
    extractedTexts,
    filesAnalyzed,
    linksFetched,
    analyzedSummary,
  };
}
