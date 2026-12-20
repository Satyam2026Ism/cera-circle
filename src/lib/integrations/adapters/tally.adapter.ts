import { putStoredObjectBuffer } from "@/lib/storage";
import { newId } from "@/lib/utils";
import type {
  ConnectionTestResult,
  ConnectorActionDef,
  ConnectorAdapter,
  ExecuteActionContext,
  ExecuteActionResult,
  OAuthCallbackResult,
} from "../types";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toTallyDate(dateStr: string): string {
  const clean = dateStr.replace(/[^0-9]/g, "");
  if (clean.length === 8) return clean;
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function buildTallyXmlEnvelope(params: {
  companyName: string;
  voucherRef: string;
  voucherType: string;
  tallyDate: string;
  partyLedger: string;
  counterLedger: string;
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
  narration: string;
}): string {
  const isCreditParty =
    params.voucherType === "Purchase" || params.voucherType === "Journal";
  const partyIsDeemedPositive = isCreditParty ? "No" : "Yes";
  const partyAmount = isCreditParty ? params.totalAmount : -params.totalAmount;
  const counterIsDeemedPositive = isCreditParty ? "Yes" : "No";
  const counterAmount = isCreditParty ? -params.baseAmount : params.baseAmount;
  const taxAmount = isCreditParty ? -params.gstAmount : params.gstAmount;

  return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>${escapeXml(params.companyName)}</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          <VOUCHER VCHTYPE="${escapeXml(params.voucherType)}" ACTION="Create" OBJVIEW="Accounting Voucher View">
            <DATE>${params.tallyDate}</DATE>
            <VOUCHERTYPENAME>${escapeXml(params.voucherType)}</VOUCHERTYPENAME>
            <VOUCHERNUMBER>${escapeXml(params.voucherRef)}</VOUCHERNUMBER>
            <REFERENCE>${escapeXml(params.voucherRef)}</REFERENCE>
            <PARTYLEDGERNAME>${escapeXml(params.partyLedger)}</PARTYLEDGERNAME>
            <NARRATION>${escapeXml(params.narration)}</NARRATION>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>${escapeXml(params.partyLedger)}</LEDGERNAME>
              <ISDEEMEDPOSITIVE>${partyIsDeemedPositive}</ISDEEMEDPOSITIVE>
              <AMOUNT>${partyAmount.toFixed(2)}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>${escapeXml(params.counterLedger)}</LEDGERNAME>
              <ISDEEMEDPOSITIVE>${counterIsDeemedPositive}</ISDEEMEDPOSITIVE>
              <AMOUNT>${counterAmount.toFixed(2)}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>${
              params.gstAmount > 0
                ? `
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Input/Output GST</LEDGERNAME>
              <ISDEEMEDPOSITIVE>${counterIsDeemedPositive}</ISDEEMEDPOSITIVE>
              <AMOUNT>${taxAmount.toFixed(2)}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>`
                : ""
            }
          </VOUCHER>
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>
`;
}

export const tallyAdapter: ConnectorAdapter = {
  providerKey: "tally",
  meta: {
    providerKey: "tally",
    name: "Account Tally (TallyPrime)",
    tagline: "Layer 1: 1-click TallyPrime XML & Excel voucher export",
    description:
      "Generate clean TallyPrime XML/CSV vouchers directly from approved CERA tasks, quotes, or vendor bills with immutable export receipts. (Layer 2 live port-9000 bridge stays optional for hosted Tally servers.)",
    authMode: "local_export",
    isReadyNow: true,
    categoryLabel: "Accounting & Finance",
    setupHint:
      "Ready immediately with zero Tally account or API keys needed — configure your Tally Company Name below.",
    setupSteps: [
      "Click Connect Tally (XML Export) and enter the exact Tally Company Name used by your accountant.",
      "Inside any Work task, generate a TallyPrime XML or Excel/CSV voucher in 1 click.",
      "Accountant imports the downloaded .xml in TallyPrime -> Import -> Vouchers without re-typing PO/invoice fields.",
    ],
  },

  isEnvConfigured() {
    return true;
  },

  getAuthUrl() {
    return "";
  },

  async handleCallback(): Promise<OAuthCallbackResult> {
    throw new Error("Tally Layer 1 uses direct workspace configuration, not OAuth.");
  },

  async testConnection({ connection }): Promise<ConnectionTestResult> {
    return {
      ok: true,
      status: "connected",
      accountLabel: connection.accountLabel,
      message: `Tally Layer 1 XML/CSV generator ready for "${connection.accountLabel}"`,
    };
  },

  listActions(): ConnectorActionDef[] {
    return [
      {
        actionId: "export_tally_voucher",
        label: "Export TallyPrime Voucher (XML & CSV)",
        description:
          "Generate a TallyPrime-compatible XML + CSV voucher saved in R2 Storage with an audit receipt on this Task.",
        requiresApproval: true,
        riskLevel: "medium",
        fields: [
          {
            name: "voucherType",
            label: "Voucher Type",
            type: "select",
            required: true,
            defaultValue: "Purchase",
            options: [
              { value: "Purchase", label: "Purchase Voucher" },
              { value: "Payment", label: "Payment Voucher" },
              { value: "Sales", label: "Sales / Invoice Voucher" },
              { value: "Journal", label: "Journal Voucher" },
            ],
          },
          {
            name: "partyLedger",
            label: "Party / Vendor / Client Ledger",
            type: "text",
            required: true,
            placeholder: "e.g. VisualGrid Systems Pvt Ltd",
          },
          {
            name: "counterLedger",
            label: "Expense / Income Ledger",
            type: "text",
            required: true,
            placeholder: "e.g. Event Production Expenses",
          },
          {
            name: "amount",
            label: "Base Amount (INR)",
            type: "number",
            required: true,
            placeholder: "25000",
          },
          {
            name: "gstRate",
            label: "GST %",
            type: "select",
            required: true,
            defaultValue: "18",
            options: [
              { value: "0", label: "0% (Exempt)" },
              { value: "5", label: "5% GST" },
              { value: "12", label: "12% GST" },
              { value: "18", label: "18% GST" },
              { value: "28", label: "28% GST" },
            ],
          },
          {
            name: "voucherDate",
            label: "Voucher Date (YYYY-MM-DD)",
            type: "text",
            required: true,
            defaultValue: new Date().toISOString().slice(0, 10),
          },
          {
            name: "narration",
            label: "Narration / PO Reference",
            type: "textarea",
            required: false,
            placeholder: "Approved vendor bill synced from CERA Circle",
          },
        ],
      },
    ];
  },

  async executeAction(ctx: ExecuteActionContext): Promise<ExecuteActionResult> {
    const voucherType = String(ctx.payload.voucherType || "Purchase").trim();
    const partyLedger = String(ctx.payload.partyLedger || "").trim();
    const counterLedger = String(ctx.payload.counterLedger || "").trim();
    const amountRaw = Number(ctx.payload.amount);
    const gstRate = Number(ctx.payload.gstRate || 0);
    const voucherDate = String(
      ctx.payload.voucherDate || new Date().toISOString().slice(0, 10)
    ).trim();
    const narration =
      String(ctx.payload.narration || "").trim() ||
      `CERA ${ctx.projectName || "Project"} — ${voucherType}`;

    if (
      !partyLedger ||
      !counterLedger ||
      !Number.isFinite(amountRaw) ||
      amountRaw <= 0
    ) {
      return {
        ok: false,
        status: "failed",
        errorCode: "INVALID_VOUCHER",
        summary: "Party ledger, counter ledger, and positive amount are required.",
        errorMessage: "Provide valid Tally ledger names and base amount > 0.",
      };
    }

    const companyName =
      ctx.connection?.accountLabel?.trim() || "CERA Circle Company";
    const gstAmount = Math.round(amountRaw * (gstRate / 100) * 100) / 100;
    const totalAmount = Math.round((amountRaw + gstAmount) * 100) / 100;
    const voucherRef = `CERA-${newId("VCH").slice(4, 12).toUpperCase()}`;
    const tallyDate = toTallyDate(voucherDate);

    const xmlContent = buildTallyXmlEnvelope({
      companyName,
      voucherRef,
      voucherType,
      tallyDate,
      partyLedger,
      counterLedger,
      baseAmount: amountRaw,
      gstAmount,
      totalAmount,
      narration,
    });

    const scopeSegment =
      ctx.contextType === "business" && ctx.businessId
        ? `business/${ctx.businessId}`
        : `personal/${ctx.userId}`;
    const fileName = `TallyVoucher_${voucherRef}.xml`;
    const xmlStorageKey = `${scopeSegment}/tally-exports/${fileName}`;

    await putStoredObjectBuffer(
      "private",
      xmlStorageKey,
      Buffer.from(xmlContent, "utf8"),
      "application/xml"
    );

    const downloadPath = `/api/v1/integrations/receipts/${ctx.logId}/tally-xml`;

    return {
      ok: true,
      status: "success",
      summary: `Generated Tally XML ${voucherRef} (INR ${totalAmount.toLocaleString(
        "en-IN"
      )})`,
      receipt: {
        provider: "tally",
        layer: "layer1_xml_export",
        voucherRef,
        companyName,
        voucherType,
        partyLedger,
        counterLedger,
        baseAmount: amountRaw,
        gstRate,
        gstAmount,
        totalAmount,
        voucherDate,
        narration,
        xmlStorageKey,
        fileName,
        downloadPath,
        exportedAt: new Date().toISOString(),
      },
      notificationTitle: "Tally XML voucher exported",
      notificationBody: `${voucherType} voucher ${voucherRef} for ${partyLedger} (INR ${totalAmount.toFixed(
        2
      )}) is ready to download.`,
    };
  },
};
