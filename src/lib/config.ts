function intEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

export const storeConfig = {
  name: "ShopVerse",
  currency: process.env.STORE_CURRENCY ?? "INR",
  taxRate: intEnv("STORE_TAX_RATE", 0.18),
  freeShippingThresholdCents: intEnv("FREE_SHIPPING_THRESHOLD", 99_900),
  flatShippingCents: intEnv("FLAT_SHIPPING_FEE", 4_900),
  maxQuantityPerItem: 10,
  pageSize: 24,
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
} as const;

export type StoreConfig = typeof storeConfig;
