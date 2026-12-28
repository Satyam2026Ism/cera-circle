import { gmailAdapter } from "./adapters/gmail.adapter";
import { slackAdapter } from "./adapters/slack.adapter";
import { youtubeAdapter } from "./adapters/youtube.adapter";
import { tallyAdapter } from "./adapters/tally.adapter";
import {
  crmAdapter,
  facebookAdapter,
  instagramAdapter,
  linkedinAdapter,
  whatsappAdapter,
  xAdapter,
} from "./adapters/stub-adapters";
import type { ConnectorAdapter, ProviderKey } from "./types";

const ADAPTER_LIST: ConnectorAdapter[] = [
  gmailAdapter,
  slackAdapter,
  youtubeAdapter,
  tallyAdapter,
  crmAdapter,
  whatsappAdapter,
  instagramAdapter,
  linkedinAdapter,
  xAdapter,
  facebookAdapter,
];

const ADAPTER_MAP = new Map<ProviderKey, ConnectorAdapter>(
  ADAPTER_LIST.map((adapter) => [adapter.providerKey, adapter])
);

export function getConnectorAdapter(
  providerKey: string
): ConnectorAdapter | null {
  return ADAPTER_MAP.get(providerKey as ProviderKey) || null;
}

export function listConnectorAdapters(): ConnectorAdapter[] {
  return ADAPTER_LIST;
}
