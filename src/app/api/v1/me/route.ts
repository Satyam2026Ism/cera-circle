import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/session";
import { buildMePayload } from "@/lib/me-loader";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ctx = await getAuthenticatedContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const payload = await buildMePayload(ctx);
    return NextResponse.json(payload);
  } catch (error) {
    console.error("GET /api/v1/me error:", error);
    return NextResponse.json(
      { error: "Failed to load ME workspace" },
      { status: 500 }
    );
  }
}
