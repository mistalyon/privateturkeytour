import { experiences } from "@/content/experiences";
import { itineraries } from "@/content/itineraries";
import { IMPORTED_CANCEL } from "./apply";

export type ImportOffer = Record<string, unknown> & { slug: string; siteKey: string; path: string; kind: string };

function full(value: string | undefined): string {
  return (value || "").trim();
}

/**
 * Full-fidelity import: titles, names and descriptions are stored untruncated.
 * No price is imported: the site publishes none, so the panel shows an empty price ("Price on request").
 */
export function buildImportPayload() {
  const offers: ImportOffer[] = [];
  for (const t of itineraries) {
    offers.push({
      slug: t.slug,
      siteKey: `itineraries/${t.slug}`,
      path: `/itineraries/${t.slug}`,
      kind: "package",
      priceUnit: "person",
      duration: `${t.days} days`.slice(0, 40),
      itinerary: t.daysOutline.map((d) => ({ time: d.day.slice(0, 40), title: full(d.title), text: full(d.body) || full(d.title) })),
      includes: t.includes.slice(0, 40),
      cancel: IMPORTED_CANCEL,
      title: full(t.title),
      short: full(t.name),
      description: full(t.description),
    });
  }
  for (const e of experiences) {
    offers.push({
      slug: e.slug,
      siteKey: `experiences/${e.slug}`,
      path: `/experiences/${e.slug}`,
      kind: "tour",
      priceUnit: "person",
      ...(full(e.duration).length <= 40 ? { duration: full(e.duration) } : {}),
      itinerary: e.sections.map((s, i) => ({ time: `Section ${i + 1}`, title: full(s.heading), text: full(s.body) || full(s.heading) })),
      cancel: IMPORTED_CANCEL,
      title: full(e.title),
      short: full(e.name),
      description: full(e.description),
    });
  }
  return { offers };
}

export function summarizeImportDiff(payload: ReturnType<typeof buildImportPayload>, remote: {
  created?: { slug: string; siteKey?: string | null }[];
  skipped?: { slug: string; reason?: string }[];
  errors?: { slug?: string | null; errors?: string[] }[];
  dryRun?: boolean;
}) {
  const lines = [
    `Mode: ${remote.dryRun === false ? "APPLY" : "DRY-RUN"}`,
    `Local offers prepared: ${payload.offers.length}`,
    `Would add: ${(remote.created || []).length}  skip (already in Monetion): ${(remote.skipped || []).length}  invalid: ${(remote.errors || []).length}`,
  ];
  for (const c of remote.created || []) lines.push(`  + ${c.slug}${c.siteKey ? ` (${c.siteKey})` : ""}`);
  for (const s of remote.skipped || []) lines.push(`  = ${s.slug}${s.reason ? ` [${s.reason}]` : ""}`);
  for (const e of remote.errors || []) lines.push(`  ! ${e.slug || "?"} ${(e.errors || []).join("; ")}`);
  return lines.join("\n");
}
