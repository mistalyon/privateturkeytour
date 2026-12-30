import Link from "next/link";
import { ArrowRight } from "lucide-react";

import type { LivePrice } from "@/lib/monetion/apply";
import { formatMoney } from "@/lib/monetion/money";

/** Entered panel price + currency, otherwise "Price on request" with an inquiry link. */
export function TourPrice({ price }: { price?: LivePrice }) {
  const hasPrice = !!price && price.price != null && price.price > 0;
  return (
    <section className="px-5 pb-4 sm:px-8 lg:px-12" data-monetion-price={hasPrice ? "set" : "request"}>
      <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-4 border border-black/10 bg-[#efe9df] px-6 py-5">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-black/45">Price</p>
          {hasPrice ? (
            <p className="mt-2 font-heading text-3xl tracking-[-0.03em]">
              From {formatMoney(price!.price as number, price!.currency)}
              <span className="ml-2 text-base text-black/55">{price!.priceUnit === "group" ? "per group" : "per person"}</span>
            </p>
          ) : (
            <p className="mt-2 font-heading text-3xl tracking-[-0.03em]">Price on request</p>
          )}
          {price?.priceNote ? <p className="mt-1 text-sm text-black/60">{price.priceNote}</p> : null}
        </div>
        <Link href="/plan-your-trip" className="inline-flex items-center gap-2 text-sm underline underline-offset-4 hover:text-black">
          {hasPrice ? "Enquire about this tour" : "Ask for a price"}
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
