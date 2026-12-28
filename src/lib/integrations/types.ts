import type { integrationConnections } from "@/db";

export type ProviderKey =
  | "gmail"
  | "slack"
  | "youtube"
  | "tally"
  | "whatsapp"
  | "instagram"
  | "linkedin"
  | "x"
  | "facebook"
  | "crm";

export interface ConnectorFieldDef {
  name: string;
  label: string;
  type: "text" | "email" | "textarea" | "number" | "select" | "file_version";
  required?: boolean;
  placeholder?: string;
  defaultValue?: string;
  options?: Array<{ value: string; label: string }>;
  hint?: string;
}

export interface ConnectorActionDef {
  actionId: string;
  label: string;
  description: string;
  requiresApproval: boolean;
  riskLevel: "low" | "medium" | "high";
  fields: ConnectorFieldDef[];
}

export interface ConnectorMetadata {
  providerKey: ProviderKey;
  name: string;
  tagline: string;
  description: string;
  authMode: "oauth" | "local_export" | "phase2_stub";
  isReadyNow: boolean;
  categoryLabel: string;
  setupHint: string;
  setupSteps: string[];
}

export interface OAuthCallbackResult {
  accountLabel: string;
  tokens: Record<string, unknown>;
  scopes: string[];
  metadata?: Record<string, unknown>;
}

export interface ResolvedFileVersion {
  versionId: string;
  fileId: string;
  fileName: string;
  versionLabel: string;
  isApproved: boolean;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  bucketType: "private" | "public";
  buffer: Buffer;
}

export interface ExecuteActionContext {
  connection: typeof integrationConnections.$inferSelect | null;
  decryptedTokens: Record<string, unknown>;
  actionId: string;
  payload: Record<string, unknown>;
  idempotencyKey: string;
  logId: string;
  baseUrl: string;
  userId: string;
  contextType: "personal" | "business";
  businessId: string | null;
  taskId?: string | null;
  projectName?: string | null;
  resolveFileVersion: (versionId: string) => Promise<ResolvedFileVersion | null>;
  onTokensRefreshed?: (nextTokens: Record<string, unknown>) => Promise<void>;
}

export interface ExecuteActionResult {
  ok: boolean;
  status: "success" | "failed" | "unknown";
  summary: string;
  receipt?: Record<string, unknown>;
  errorCode?: string;
  errorMessage?: string;
  updatedMetadata?: Record<string, unknown>;
  notificationTitle?: string;
  notificationBody?: string;
  markTaskApprovalPending?: boolean;
}

export interface ConnectionTestResult {
  ok: boolean;
  status: "connected" | "expired" | "revoked" | "error";
  accountLabel?: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface ConnectorAdapter {
  providerKey: ProviderKey;
  meta: ConnectorMetadata;
  isEnvConfigured(): boolean;
  getAuthUrl(params: { state: string; baseUrl: string }): string;
  handleCallback(params: {
    code: string;
    baseUrl: string;
  }): Promise<OAuthCallbackResult>;
  testConnection(params: {
    connection: typeof integrationConnections.$inferSelect;
    decryptedTokens: Record<string, unknown>;
    onTokensRefreshed?: (nextTokens: Record<string, unknown>) => Promise<void>;
  }): Promise<ConnectionTestResult>;
  listActions(): ConnectorActionDef[];
  executeAction(ctx: ExecuteActionContext): Promise<ExecuteActionResult>;
}
