import { NextRequest, NextResponse } from "next/server";
import { checkBusinessAccess, getAuthenticatedContext } from "@/lib/session";
import { BucketType, readLocalObject, sanitizeStorageKey } from "@/lib/storage";

export async function GET(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bucketParam = req.nextUrl.searchParams.get("bucket");
  const keyParam = req.nextUrl.searchParams.get("key");
  if (!keyParam || (bucketParam !== "private" && bucketParam !== "public")) {
    return NextResponse.json({ error: "Invalid file request" }, { status: 400 });
  }

  const safeKey = sanitizeStorageKey(keyParam);
  const parts = safeKey.split("/");
  if (parts[0] === "personal") {
    if (parts[1] !== ctx.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else if (parts[0] === "business") {
    const access = await checkBusinessAccess(ctx.user.id, parts[1] || "");
    if (!access.allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const data = await readLocalObject(bucketParam as BucketType, safeKey);
    const ext = safeKey.split(".").pop()?.toLowerCase() || "";
    const contentTypeMap: Record<string, string> = {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      svg: "image/svg+xml",
      pdf: "application/pdf",
      mp4: "video/mp4",
      txt: "text/plain",
      json: "application/json",
    };

    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": contentTypeMap[ext] || "application/octet-stream",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
