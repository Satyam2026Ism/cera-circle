import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, integrationExecutionLogs } from "@/db";
import { checkBusinessAccess, getAuthenticatedContext } from "@/lib/session";
import { readStoredObjectBuffer } from "@/lib/storage";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ logId: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { logId } = await context.params;
  const [log] = await db
    .select()
    .from(integrationExecutionLogs)
    .where(eq(integrationExecutionLogs.id, logId))
    .limit(1);

  if (!log || log.providerKey !== "tally") {
    return NextResponse.json({ error: "Tally receipt not found" }, { status: 404 });
  }

  if (log.contextType === "business" && log.businessId) {
    const access = await checkBusinessAccess(ctx.user.id, log.businessId);
    if (!access.allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else if (log.userId !== ctx.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const receipt = (log.receiptJson || {}) as {
    voucherRef?: string;
    companyName?: string;
    voucherType?: string;
    partyLedger?: string;
    counterLedger?: string;
    baseAmount?: number;
    gstRate?: number;
    gstAmount?: number;
    totalAmount?: number;
    voucherDate?: string;
    narration?: string;
    xmlStorageKey?: string;
    fileName?: string;
  };

  const format = req.nextUrl.searchParams.get("format");
  const ref = (receipt.voucherRef || log.id).replace(/[^a-zA-Z0-9_-]/g, "_");

  if (format === "csv") {
    const escapeCsv = (v: unknown) =>
      `"${String(v ?? "").replace(/"/g, '""')}"`;
    const headers = [
      "VoucherRef",
      "CompanyName",
      "Date",
      "VoucherType",
      "PartyLedger",
      "CounterLedger",
      "BaseAmount",
      "GSTRatePct",
      "GSTAmount",
      "TotalAmount",
      "Narration",
    ];
    const row = [
      receipt.voucherRef,
      receipt.companyName,
      receipt.voucherDate,
      receipt.voucherType,
      receipt.partyLedger,
      receipt.counterLedger,
      receipt.baseAmount,
      receipt.gstRate,
      receipt.gstAmount,
      receipt.totalAmount,
      receipt.narration,
    ].map(escapeCsv);
    const csv = `${headers.join(",")}\r\n${row.join(",")}\r\n`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="TallyVoucher_${ref}.csv"`,
      },
    });
  }

  if (!receipt.xmlStorageKey) {
    return NextResponse.json(
      { error: "No XML file stored for this voucher receipt" },
      { status: 404 }
    );
  }

  const buf = await readStoredObjectBuffer("private", receipt.xmlStorageKey);
  const safeFile = (receipt.fileName || `TallyVoucher_${ref}.xml`).replace(
    /[^a-zA-Z0-9._-]/g,
    "_"
  );

  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeFile}"`,
    },
  });
}
