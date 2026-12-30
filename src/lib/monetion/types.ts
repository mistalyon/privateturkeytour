export type MonetionOffer = {
  slug: string;
  status: string;
  version?: number;
  data: Record<string, unknown>;
  siteKey?: string | null;
  path?: string | null;
  kind?: string;
  /** Resolved by Monetion: offer currency, else site default currency. */
  currency?: string | null;
  priceFrom?: number | null;
};

export type MonetionSitePayload = {
  domain?: string;
  profileVersion?: number;
  commerce: { active: boolean; provider: string | null };
  profile: Record<string, string>;
  routing?: { leadEmail?: string | null };
  offers: MonetionOffer[];
  currency?: string;
  defaultCurrency?: string;
  updatedAt?: string;
};

export type LiveSite = {
  commerceActive: boolean;
  provider: string | null;
  profile: Record<string, string>;
  leadEmail: string | null;
  currency: string;
  updatedAt: string;
  fetchedAt: string;
  offers: Record<string, MonetionOffer>;
  offersBySiteKey: Record<string, MonetionOffer>;
};

export type LiveTourFields = {
  priceCurrency?: string;
  priceUnit?: "person" | "group";
  priceNote?: string;
  priceValidUntil?: string;
  unavailable?: boolean;
  contentUpdatedAt?: string;
  cancelPolicy?: string;
  compareAt?: number;
};
