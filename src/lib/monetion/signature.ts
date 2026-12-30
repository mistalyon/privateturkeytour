import { createHmac, timingSafeEqual } from "node:crypto";

export const MONETION_TIMESTAMP_SKEW_MS = 5 * 60_000;

/** HMAC-SHA256 hex of `${timestamp}.${rawBody}` — matches X-Monetion-Signature. */
export function signMonetionPayload(secret: string, timestamp: string, rawBody: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
}

function hexEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function normalizeSignature(value: string): string {
  return value.trim().replace(/^sha256=/i, "").toLowerCase();
}

export type SignatureCheck =
  | { ok: true }
  | { ok: false; reason: "missing" | "bad_timestamp" | "skew" | "bad_signature" | "no_secret" };

/**
 * Verify X-Monetion-Signature over the raw body and X-Monetion-Timestamp.
 * Timestamp may be unix seconds or milliseconds. Skew window is 5 minutes.
 */
export function verifyMonetionSignature(opts: {
  secret: string;
  rawBody: string;
  signature: string | null;
  timestamp: string | null;
  now?: number;
}): SignatureCheck {
  if (!opts.secret) return { ok: false, reason: "no_secret" };
  const signature = opts.signature?.trim() || "";
  const timestamp = opts.timestamp?.trim() || "";
  if (!signature || !timestamp) return { ok: false, reason: "missing" };
  if (!/^\d{10,13}$/.test(timestamp)) return { ok: false, reason: "bad_timestamp" };
  const tsNum = Number(timestamp);
  const tsMs = timestamp.length <= 10 ? tsNum * 1000 : tsNum;
  const now = opts.now ?? Date.now();
  if (!Number.isFinite(tsMs) || Math.abs(now - tsMs) > MONETION_TIMESTAMP_SKEW_MS) {
    return { ok: false, reason: "skew" };
  }
  const expected = signMonetionPayload(opts.secret, timestamp, opts.rawBody);
  if (!hexEqual(normalizeSignature(signature), expected)) return { ok: false, reason: "bad_signature" };
  return { ok: true };
}
