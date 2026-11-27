/**
 * Pure pricing engine. No database access here so the rules are easy to unit test.
 * Order of operations:
 *   subtotal -> coupon discount -> shipping -> tax on (subtotal - discount) -> total
 */
import { applyRate, sumCents } from "./money";

export type PricingLine = {
  productId: string;
  variantId?: string | null;
  name: string;
  unitPriceCents: number;
  quantity: number;
};

export type CouponRule = {
  code: string;
  type: "PERCENT" | "FIXED" | "FREE_SHIPPING";
  value: number;
  minOrderCents: number;
  maxDiscountCents?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  startsAt?: Date | null;
  expiresAt?: Date | null;
  isActive: boolean;
};

export type PricingOptions = {
  taxRate: number;
  freeShippingThresholdCents: number;
  flatShippingCents: number;
  now?: Date;
};

export type CouponResult =
  | { valid: true; discountCents: number; freeShipping: boolean }
  | { valid: false; reason: string };

export type PriceBreakdown = {
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  couponCode: string | null;
  couponError: string | null;
  freeShippingRemainingCents: number;
};

export function lineTotal(line: PricingLine): number {
  return line.unitPriceCents * line.quantity;
}

export function subtotal(lines: PricingLine[]): number {
  return sumCents(lines.map(lineTotal));
}

export function evaluateCoupon(
  coupon: CouponRule,
  subtotalCents: number,
  now: Date = new Date(),
): CouponResult {
  if (!coupon.isActive) return { valid: false, reason: "This coupon is no longer active" };
  if (coupon.startsAt && now < coupon.startsAt) {
    return { valid: false, reason: "This coupon is not active yet" };
  }
  if (coupon.expiresAt && now > coupon.expiresAt) {
    return { valid: false, reason: "This coupon has expired" };
  }
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, reason: "This coupon has reached its usage limit" };
  }
  if (subtotalCents < coupon.minOrderCents) {
    return {
      valid: false,
      reason: `Add items worth ₹${Math.ceil((coupon.minOrderCents - subtotalCents) / 100)} more to use this coupon`,
    };
  }

  switch (coupon.type) {
    case "PERCENT": {
      const pct = Math.min(Math.max(coupon.value, 0), 100);
      let discount = Math.floor((subtotalCents * pct) / 100);
      if (coupon.maxDiscountCents != null) discount = Math.min(discount, coupon.maxDiscountCents);
      return { valid: true, discountCents: discount, freeShipping: false };
    }
    case "FIXED": {
      const discount = Math.min(Math.max(coupon.value, 0), subtotalCents);
      return { valid: true, discountCents: discount, freeShipping: false };
    }
    case "FREE_SHIPPING":
      return { valid: true, discountCents: 0, freeShipping: true };
    default:
      return { valid: false, reason: "Unknown coupon type" };
  }
}

export function shippingFor(
  discountedSubtotalCents: number,
  opts: Pick<PricingOptions, "freeShippingThresholdCents" | "flatShippingCents">,
  freeShipping = false,
): number {
  if (discountedSubtotalCents <= 0) return 0;
  if (freeShipping) return 0;
  return discountedSubtotalCents >= opts.freeShippingThresholdCents ? 0 : opts.flatShippingCents;
}

export function priceCart(
  lines: PricingLine[],
  opts: PricingOptions,
  coupon?: CouponRule | null,
): PriceBreakdown {
  const sub = subtotal(lines);
  const itemCount = lines.reduce((acc, l) => acc + l.quantity, 0);

  let discountCents = 0;
  let freeShipping = false;
  let couponCode: string | null = null;
  let couponError: string | null = null;

  if (coupon) {
    const result = evaluateCoupon(coupon, sub, opts.now);
    if (result.valid) {
      discountCents = result.discountCents;
      freeShipping = result.freeShipping;
      couponCode = coupon.code;
    } else {
      couponError = result.reason;
    }
  }

  const discounted = Math.max(sub - discountCents, 0);
  const shippingCents = shippingFor(discounted, opts, freeShipping);
  const taxCents = applyRate(discounted, opts.taxRate);
  const totalCents = discounted + shippingCents + taxCents;
  const freeShippingRemainingCents =
    freeShipping || discounted === 0 ? 0 : Math.max(opts.freeShippingThresholdCents - discounted, 0);

  return {
    itemCount,
    subtotalCents: sub,
    discountCents,
    shippingCents,
    taxCents,
    totalCents,
    couponCode,
    couponError,
    freeShippingRemainingCents,
  };
}
