/**
 * One-off import of the site's current tours into MonetionPro.
 * Dry-run by default. Pass --apply to write. Never overwrites existing Monetion offers.
 *
 *   npx tsx scripts/monetion-import.ts
 *   npx tsx scripts/monetion-import.ts --apply
 */
import { buildImportPayload, summarizeImportDiff } from "../src/lib/monetion/import-map";
import { monetionPublishBase, monetionSiteKey } from "../src/lib/monetion/config";

async function main() {
  const apply = process.argv.includes("--apply");
  const payload = buildImportPayload();
  const key = monetionSiteKey();
  console.log(`Prepared ${payload.offers.length} offers from the site catalogue.`);
  if (!key) {
    console.log("MONETION_SITE_KEY is not set — printing the local payload summary only (no request).");
    console.log(payload.offers.map((o) => `  ${o.kind} ${o.slug}  ${o.price}  ${o.path}`).join("\n"));
    process.exit(apply ? 1 : 0);
  }
  const url = `${monetionPublishBase()}/import${apply ? "" : "?dryRun=true"}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30_000),
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    console.error(`Import request failed (${res.status}): ${text.slice(0, 400)}`);
    process.exit(1);
  }
  if (!res.ok) {
    console.error(`Import request failed (${res.status}): ${text.slice(0, 800)}`);
    process.exit(1);
  }
  console.log(summarizeImportDiff(payload, json as Parameters<typeof summarizeImportDiff>[1]));
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
