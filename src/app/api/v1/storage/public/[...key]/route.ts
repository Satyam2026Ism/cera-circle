import { NextRequest, NextResponse } from "next/server";
import { readLocalObject, sanitizeStorageKey } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key } = await context.params;
  const safeKey = sanitizeStorageKey(key.join("/"));

  try {
    const data = await readLocalObject("public", safeKey);
    const ext = safeKey.split(".").pop()?.toLowerCase() || "";
    const contentTypeMap: Record<string, string> = {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      svg: "image/svg+xml",
      mp4: "video/mp4",
      pdf: "application/pdf",
    };

    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": contentTypeMap[ext] || "application/octet-stream",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
