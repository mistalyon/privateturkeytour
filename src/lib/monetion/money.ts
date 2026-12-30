/** Price formatting and JSON-LD validity dates. EUR keeps the site's existing € labels. */

const ISO_DATE = /^(\d{4}-\d{2}-\d{2})/;
const LIVE_DATE_KEYS = ["priceValidUntil", "validUntil", "validThrough", "validTo", "priceUntil"] as const;

export function isoDateUtc(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Rolling fallback: 31 December of next calendar year. Always strictly after today. */
export function rollingPriceValidUntil(now = new Date()): string {
  return `${now.getUTCFullYear() + 1}-12-31`;
}

export function parseIsoDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = value.trim().match(ISO_DATE);
  if (!match) return null;
  const iso = match[1];
  const [year, month, day] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) return null;
  return iso;
}

export function liveValidityDate(data: Record<string, unknown> | undefined | null): string | null {
  if (!data) return null;
  for (const key of LIVE_DATE_KEYS) {
    const parsed = parseIsoDate(data[key]);
    if (parsed) return parsed;
  }
  return null;
}

export function resolvePriceValidUntil(opts?: { liveDate?: unknown; now?: Date }): string {
  const now = opts?.now ?? new Date();
  const today = isoDateUtc(now);
  const candidate = parseIsoDate(opts?.liveDate);
  if (candidate && candidate >= today) return candidate;
  return rollingPriceValidUntil(now);
}

export function normalizeCurrency(value: unknown, fallback = "EUR"): string {
  if (typeof value === "string" && /^[A-Za-z]{3}$/.test(value.trim())) return value.trim().toUpperCase();
  return fallback;
}

/** English storefront label. EUR stays `€1,290` so the current design is unchanged. */
export function formatMoney(amount: number, currency = "EUR", locale = "en"): string {
  const n = Number(amount) || 0;
  const cur = normalizeCurrency(currency);
  if (cur === "EUR" && (locale === "en" || locale === "ar")) return `€${n.toLocaleString("en")}`;
  try {
    return new Intl.NumberFormat(locale === "en" ? "en" : locale, {
      style: "currency",
      currency: cur,
      maximumFractionDigits: n % 1 ? 2 : 0,
    }).format(n);
  } catch {
    return `${n.toLocaleString("en")} ${cur}`;
  }
}

export function currencySymbol(currency = "EUR"): string {
  const cur = normalizeCurrency(currency);
  if (cur === "EUR") return "€";
  if (cur === "USD") return "$";
  if (cur === "GBP") return "£";
  if (cur === "TRY") return "₺";
  return `${cur} `;
}
