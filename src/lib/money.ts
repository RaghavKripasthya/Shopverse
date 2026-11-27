/**
 * All money is stored as integer minor units (paise for INR) to avoid
 * floating-point rounding errors. These helpers convert and format.
 */
export const DEFAULT_CURRENCY = process.env.STORE_CURRENCY ?? "INR";

const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter(currency: string, locale: string): Intl.NumberFormat {
  const key = `${locale}:${currency}`;
  let fmt = formatterCache.get(key);
  if (!fmt) {
    fmt = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    formatterCache.set(key, fmt);
  }
  return fmt;
}

export function formatMoney(cents: number, currency = DEFAULT_CURRENCY, locale = "en-IN"): string {
  return getFormatter(currency, locale).format(cents / 100);
}

export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

/** Percentage off MRP, rounded down to a whole number. */
export function discountPercent(priceCents: number, mrpCents: number): number {
  if (mrpCents <= 0 || priceCents >= mrpCents) return 0;
  return Math.floor(((mrpCents - priceCents) / mrpCents) * 100);
}

/** Multiply a cents amount by a rate using banker-safe rounding to nearest paisa. */
export function applyRate(cents: number, rate: number): number {
  return Math.round(cents * rate);
}

export function sumCents(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0);
}
