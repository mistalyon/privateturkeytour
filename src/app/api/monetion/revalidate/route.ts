import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import { clearLiveCache } from "@/lib/monetion/client";
import { monetionWebhookSecret } from "@/lib/monetion/config";
import { verifyMonetionSignature } from "@/lib/monetion/signature";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** MonetionPro webhook: HMAC-SHA256 over `timestamp.rawBody`. 401 on any signature failure. */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const check = verifyMonetionSignature({
    secret: monetionWebhookSecret(),
    rawBody,
    signature: req.headers.get("x-monetion-signature"),
    timestamp: req.headers.get("x-monetion-timestamp"),
  });
  if (!check.ok) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });

  clearLiveCache();
  // Refresh every page under the root layout. All routes allow on-demand params (no dynamicParams=false).
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, revalidated: true }, { headers: { "Cache-Control": "no-store" } });
}
