import { describe, expect, it } from "vitest";
import { evaluateCoupon, priceCart, shippingFor, subtotal, type CouponRule, type PricingLine } from "@/lib/pricing";

const opts = { taxRate: 0.18, freeShippingThresholdCents: 99_900, flatShippingCents: 4_900 };

const line = (unit: number, qty = 1): PricingLine => ({ productId: `p${unit}`, name: "Item", unitPriceCents: unit, quantity: qty });

const coupon = (over: Partial<CouponRule> = {}): CouponRule => ({
  code: "TEST",
  type: "PERCENT",
  value: 10,
  minOrderCents: 0,
  maxDiscountCents: null,
  usageLimit: null,
  usedCount: 0,
  startsAt: null,
  expiresAt: null,
  isActive: true,
  ...over,
});

describe("subtotal", () => {
  it("multiplies unit price by quantity and sums lines", () => {
    expect(subtotal([line(10_000, 2), line(5_000, 3)])).toBe(35_000);
  });
  it("is zero for an empty cart", () => {
    expect(subtotal([])).toBe(0);
  });
});

describe("shippingFor", () => {
  it("charges the flat fee below the threshold", () => {
    expect(shippingFor(50_000, opts)).toBe(4_900);
  });
  it("is free at or above the threshold", () => {
    expect(shippingFor(99_900, opts)).toBe(0);
    expect(shippingFor(150_000, opts)).toBe(0);
  });
  it("is free for an empty cart", () => {
    expect(shippingFor(0, opts)).toBe(0);
  });
  it("is free when a free-shipping coupon applies", () => {
    expect(shippingFor(10_000, opts, true)).toBe(0);
  });
});

describe("evaluateCoupon", () => {
  const now = new Date("2026-11-27T10:00:00Z");

  it("applies a percentage discount", () => {
    expect(evaluateCoupon(coupon({ value: 10 }), 100_000, now)).toEqual({ valid: true, discountCents: 10_000, freeShipping: false });
  });
  it("caps a percentage discount at maxDiscountCents", () => {
    const r = evaluateCoupon(coupon({ value: 50, maxDiscountCents: 20_000 }), 100_000, now);
    expect(r.valid && r.discountCents).toBe(20_000);
  });
  it("never discounts more than the subtotal for fixed coupons", () => {
    const r = evaluateCoupon(coupon({ type: "FIXED", value: 50_000 }), 30_000, now);
    expect(r.valid && r.discountCents).toBe(30_000);
  });
  it("rejects inactive coupons", () => {
    expect(evaluateCoupon(coupon({ isActive: false }), 100_000, now).valid).toBe(false);
  });
  it("rejects expired coupons", () => {
    expect(evaluateCoupon(coupon({ expiresAt: new Date("2026-11-01") }), 100_000, now).valid).toBe(false);
  });
  it("rejects coupons that have not started", () => {
    expect(evaluateCoupon(coupon({ startsAt: new Date("2026-12-01") }), 100_000, now).valid).toBe(false);
  });
  it("rejects coupons that hit their usage limit", () => {
    expect(evaluateCoupon(coupon({ usageLimit: 5, usedCount: 5 }), 100_000, now).valid).toBe(false);
  });
  it("explains how much more to add for a minimum order", () => {
    const r = evaluateCoupon(coupon({ minOrderCents: 150_000 }), 100_000, now);
    expect(r.valid).toBe(false);
    if (!r.valid) expect(r.reason).toContain("₹500");
  });
});

describe("priceCart", () => {
  it("computes a full breakdown without a coupon", () => {
    const r = priceCart([line(50_000)], opts);
    expect(r).toMatchObject({
      itemCount: 1,
      subtotalCents: 50_000,
      discountCents: 0,
      shippingCents: 4_900,
      taxCents: 9_000,
      totalCents: 63_900,
      freeShippingRemainingCents: 49_900,
    });
  });

  it("applies tax after the discount", () => {
    const r = priceCart([line(100_000)], opts, coupon({ value: 10 }));
    expect(r.discountCents).toBe(10_000);
    expect(r.taxCents).toBe(16_200);
    expect(r.shippingCents).toBe(4_900); // 90,000 is below the 99,900 threshold after discount
    expect(r.totalCents).toBe(90_000 + 4_900 + 16_200);
  });

  it("reports coupon errors without failing the whole cart", () => {
    const r = priceCart([line(10_000)], opts, coupon({ isActive: false }));
    expect(r.couponCode).toBeNull();
    expect(r.couponError).toBeTruthy();
    expect(r.discountCents).toBe(0);
  });

  it("free shipping coupons zero the shipping fee", () => {
    const r = priceCart([line(10_000)], opts, coupon({ type: "FREE_SHIPPING", value: 0 }));
    expect(r.shippingCents).toBe(0);
    expect(r.freeShippingRemainingCents).toBe(0);
  });

  it("an empty cart costs nothing", () => {
    expect(priceCart([], opts).totalCents).toBe(0);
  });
});
