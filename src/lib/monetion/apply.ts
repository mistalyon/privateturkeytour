import type { Experience, Itinerary } from "@/content/types";
import { normalizeCurrency } from "./money";
import type { LiveSite, MonetionOffer } from "./types";

/** Panel-editable price shown on tour pages. price null => "Price on request". */
export type LivePrice = {
  price: number | null;
  currency: string;
  priceUnit: "person" | "group";
  priceNote: string | null;
};

export type LiveItinerary = Itinerary & { livePrice?: LivePrice };
export type LiveExperience = Experience & { livePrice?: LivePrice };

/** Stored at import because Monetion requires a cancellation text; never rendered unless the panel changes it. */
export const IMPORTED_CANCEL = "Cancellation terms are confirmed in writing with your private Turkey tour proposal.";

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() && Number.isFinite(Number(v))) return Number(v);
  return null;
}

function list(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null;
  const out = v.filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.trim());
  return out.length ? out : null;
}

export function findOffer(live: LiveSite, siteKey: string, slug: string): MonetionOffer | undefined {
  return live.offersBySiteKey[siteKey] || live.offers[slug];
}

function livePrice(offer: MonetionOffer, live: LiveSite): LivePrice {
  const d = offer.data;
  const p = num(offer.priceFrom) ?? num(d.price);
  return {
    price: p != null && p > 0 && offer.status !== "paused" ? p : null,
    currency: normalizeCurrency(offer.currency ?? d.currency, live.currency || "USD"),
    priceUnit: d.priceUnit === "group" ? "group" : "person",
    priceNote: str(d.priceNote),
  };
}

type Step = { day?: number; time?: string; title?: string; text?: string };

function steps(raw: unknown): Step[] | null {
  if (!Array.isArray(raw) || !raw.length) return null;
  return raw.map((x) => (x && typeof x === "object" ? (x as Step) : {}));
}

/**
 * Itinerary day outline. Imported steps keep the site's own day label ("Days 2–3") while the
 * stored title and text are still exactly the site's; a panel edit is rendered as-is.
 */
export function applyLiveItinerary(base: Itinerary, live: LiveSite | null): LiveItinerary {
  if (!live) return base;
  const offer = findOffer(live, `itineraries/${base.slug}`, base.slug);
  if (!offer) return base;
  const d = offer.data;
  const out: LiveItinerary = { ...base, livePrice: livePrice(offer, live) };
  const title = str(d.title);
  if (title) out.title = title;
  const short = str(d.short);
  if (short) out.name = short;
  const description = str(d.description);
  if (description) out.description = description;
  const includes = list(d.includes);
  if (includes) out.includes = includes;
  const st = steps(d.itinerary);
  if (st) {
    out.daysOutline = st.map((s, i) => {
      const local = base.daysOutline[i];
      const t = typeof s.title === "string" ? s.title.trim() : "";
      const text = typeof s.text === "string" ? s.text.trim() : "";
      const unchanged = !!local && t === local.title.trim() && text === local.body.trim();
      return {
        day: unchanged ? local.day : str(s.time) || local?.day || `Day ${i + 1}`,
        title: t || (unchanged ? local.title : ""),
        body: text,
      };
    });
  }
  return out;
}

/** Experience sections imported as steps (heading -> title, body -> text). */
export function applyLiveExperience(base: Experience, live: LiveSite | null): LiveExperience {
  if (!live) return base;
  const offer = findOffer(live, `experiences/${base.slug}`, base.slug);
  if (!offer) return base;
  const d = offer.data;
  const out: LiveExperience = { ...base, livePrice: livePrice(offer, live) };
  const title = str(d.title);
  if (title) out.title = title;
  const short = str(d.short);
  if (short) out.name = short;
  const description = str(d.description);
  if (description) out.description = description;
  const duration = str(d.duration);
  if (duration) out.duration = duration;
  const st = steps(d.itinerary);
  if (st) {
    out.sections = st.map((s) => ({
      heading: typeof s.title === "string" ? s.title.trim() : "",
      body: typeof s.text === "string" ? s.text.trim() : "",
    }));
  }
  return out;
}
