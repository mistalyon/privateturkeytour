import {
  MONETION_CACHE_TTL_MS,
  MONETION_FETCH_TIMEOUT_MS,
  monetionContentSyncEnabled,
  monetionPublishBase,
  monetionSiteKey,
} from "./config";
import { normalizeCurrency } from "./money";
import type { LiveSite, MonetionOffer, MonetionSitePayload } from "./types";

type CacheEntry = { etag: string | null; live: LiveSite; storedAt: number };

let memory: CacheEntry | null = null;
let inflight: Promise<LiveSite | null> | null = null;

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function parsePayload(raw: unknown, fetchedAt: string): LiveSite | null {
  const j = asRecord(raw);
  const commerce = asRecord(j.commerce);
  const offersIn = Array.isArray(j.offers) ? j.offers : [];
  const offers: Record<string, MonetionOffer> = {};
  const offersBySiteKey: Record<string, MonetionOffer> = {};
  for (const item of offersIn) {
    const o = asRecord(item);
    if (typeof o.slug !== "string" || !o.slug) continue;
    const offer: MonetionOffer = {
      slug: o.slug,
      status: typeof o.status === "string" ? o.status : "active",
      version: typeof o.version === "number" ? o.version : undefined,
      data: asRecord(o.data),
      siteKey: typeof o.siteKey === "string" ? o.siteKey : null,
      path: typeof o.path === "string" ? o.path : null,
      kind: typeof o.kind === "string" ? o.kind : "tour",
      currency: typeof o.currency === "string" ? o.currency : null,
      priceFrom: typeof o.priceFrom === "number" ? o.priceFrom : null,
    };
    offers[offer.slug] = offer;
    if (offer.siteKey) offersBySiteKey[offer.siteKey] = offer;
  }
  const profile: Record<string, string> = {};
  for (const [k, v] of Object.entries(asRecord(j.profile))) {
    if (typeof v === "string") profile[k] = v;
  }
  const lead = asRecord(j.routing).leadEmail;
  const currency = normalizeCurrency(j.defaultCurrency ?? j.currency ?? asRecord(j.commerce).currency ?? profile.currency, "USD");
  const updatedAt =
    (typeof j.updatedAt === "string" && j.updatedAt) ||
    (typeof j.profileVersion === "number" ? fetchedAt : fetchedAt);
  return {
    commerceActive: commerce.active !== false,
    provider: typeof commerce.provider === "string" ? commerce.provider : null,
    profile,
    leadEmail: typeof lead === "string" && lead.includes("@") ? lead : null,
    currency,
    updatedAt,
    fetchedAt,
    offers,
    offersBySiteKey,
  };
}

async function fetchLive(fetchImpl: FetchLike, previous: CacheEntry | null): Promise<LiveSite | null> {
  const key = monetionSiteKey();
  if (!key) return previous?.live ?? null;
  const headers: Record<string, string> = { Authorization: `Bearer ${key}` };
  if (previous?.etag) headers["If-None-Match"] = previous.etag;
  const res = await fetchImpl(`${monetionPublishBase()}/site`, {
    headers,
    signal: AbortSignal.timeout(MONETION_FETCH_TIMEOUT_MS),
    cache: "no-store",
  });
  if (res.status === 304 && previous) {
    const live = { ...previous.live, fetchedAt: new Date().toISOString() };
    memory = { etag: previous.etag, live, storedAt: Date.now() };
    return live;
  }
  if (!res.ok) return null;
  const json = await res.json();
  const live = parsePayload(json, new Date().toISOString());
  if (!live) return null;
  const etag = res.headers.get("etag");
  memory = { etag, live, storedAt: Date.now() };
  return live;
}

/**
 * Approved commercial layer from MonetionPro.
 * 60s memory cache, ETag/304, stale-if-error. Never throws.
 * Returns null when sync is off, the key is missing, or there is no usable payload.
 */
export async function getLiveSite(opts?: { fetchImpl?: FetchLike; now?: number; bypassCache?: boolean }): Promise<LiveSite | null> {
  try {
    if (!monetionContentSyncEnabled()) return null;
    const now = opts?.now ?? Date.now();
    if (!opts?.bypassCache && memory && now - memory.storedAt < MONETION_CACHE_TTL_MS) return memory.live;
    const fetchImpl = opts?.fetchImpl ?? fetch;
    if (!opts?.fetchImpl && inflight) return inflight;
    const run = (async () => {
      try {
        const live = await fetchLive(fetchImpl, memory);
        if (live) {
          if (memory && memory.live === live) memory = { ...memory, storedAt: Date.now() };
          return live;
        }
        return memory?.live ?? null;
      } catch {
        return memory?.live ?? null;
      } finally {
        inflight = null;
      }
    })();
    if (!opts?.fetchImpl) inflight = run;
    return await run;
  } catch {
    return memory?.live ?? null;
  }
}

export function peekLiveCache(): LiveSite | null {
  return memory?.live ?? null;
}

export function clearLiveCache(): void {
  memory = null;
  inflight = null;
}

/** Test helper: seed a stale cache entry. */
export function seedLiveCache(live: LiveSite, storedAt = Date.now() - MONETION_CACHE_TTL_MS - 1, etag: string | null = '"test"'): void {
  memory = { live, storedAt, etag };
}

export { parsePayload };
