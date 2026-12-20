import { NextRequest, NextResponse } from "next/server";
import { checkBusinessAccess, getAuthenticatedContext } from "@/lib/session";
import { BucketType, sanitizeStorageKey, writeLocalObject } from "@/lib/storage";

export async function PUT(req: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bucketParam = req.nextUrl.searchParams.get("bucket");
  const keyParam = req.nextUrl.searchParams.get("key");
  if (!keyParam || (bucketParam !== "private" && bucketParam !== "public")) {
    return NextResponse.json(
      { error: "Invalid local upload parameters" },
      { status: 400 }
    );
  }

  const safeKey = sanitizeStorageKey(keyParam);
  // Enforce path prefix matches caller's personal userId or authorised businessId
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

  const arrayBuffer = await req.arrayBuffer();
  if (arrayBuffer.byteLength > 25 * 1024 * 1024) {
    return NextResponse.json(
      { error: "File exceeds 25 MB limit" },
      { status: 413 }
    );
  }

  await writeLocalObject(
    bucketParam as BucketType,
    safeKey,
    Buffer.from(arrayBuffer)
  );

  return NextResponse.json({ ok: true, key: safeKey });
}
