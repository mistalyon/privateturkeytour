/**
 * MonetionPro publish API configuration.
 * Content overlay is opt-in: MONETION_CONTENT_SYNC=on. Leads/events send whenever MONETION_SITE_KEY is set.
 */

export const MONETION_CACHE_TTL_MS = 60_000;
export const MONETION_FETCH_TIMEOUT_MS = 3_000;
export const MONETION_OUTBOUND_TIMEOUT_MS = 4_000;
export const MONETION_CACHE_TAG = "monetion";

export function monetionApiOrigin(): string {
  const raw = (process.env.MONETION_API_URL || "https://monetionpro.com").trim().replace(/\/+$/, "");
  return raw || "https://monetionpro.com";
}

export function monetionPublishBase(): string {
  return `${monetionApiOrigin()}/api/publish/v1`;
}

export function monetionSiteKey(): string {
  return (process.env.MONETION_SITE_KEY || "").trim();
}

export function monetionWebhookSecret(): string {
  return (process.env.MONETION_WEBHOOK_SECRET || "").trim();
}

/** Content sync is on only when explicitly enabled and a site key is present. */
export function monetionContentSyncEnabled(): boolean {
  return process.env.MONETION_CONTENT_SYNC === "on" && !!monetionSiteKey();
}

export function monetionOutboundEnabled(): boolean {
  return !!monetionSiteKey();
}
