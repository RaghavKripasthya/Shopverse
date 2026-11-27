import { describe, expect, it } from "vitest";
import { discountPercent, formatMoney, toCents } from "@/lib/money";
import { orderNumber, slugify, uniqueSlug } from "@/lib/slug";
import { RateLimiter } from "@/lib/rate-limit";
import { passwordProblems, signSession, verifySession } from "@/lib/auth";
import { verifySignature, __test } from "@/lib/payments";
import { addressSchema, productUpsertSchema, registerSchema } from "@/lib/validators";
import { canTransition } from "@/services/order.service";
import { newAverage } from "@/services/review.service";
import { bucketByDay } from "@/services/stats.service";
import { formatCell, fromInputValue, resolveSort, toInputValue, type FieldDef } from "@/lib/resource-kit";

describe("money", () => {
  it("formats paise as Indian rupees", () => {
    expect(formatMoney(129_900)).toBe("₹1,299");
    expect(formatMoney(1_00_00_000_00)).toBe("₹1,00,00,000");
  });
  it("converts to cents without float drift", () => {
    expect(toCents(19.99)).toBe(1999);
  });
  it("computes whole-number discount percentages", () => {
    expect(discountPercent(7_500, 10_000)).toBe(25);
    expect(discountPercent(10_000, 10_000)).toBe(0);
    expect(discountPercent(12_000, 10_000)).toBe(0);
  });
});

describe("slug helpers", () => {
  it("slugifies text", () => {
    expect(slugify("  Café & Bar — Mumbai! ")).toBe("cafe-and-bar-mumbai");
  });
  it("makes slugs unique", () => {
    expect(uniqueSlug("Shoes", new Set(["shoes", "shoes-2"]))).toBe("shoes-3");
  });
  it("creates readable order numbers", () => {
    const n = orderNumber(new Date("2026-11-27T00:00:00Z"), () => 0);
    expect(n).toBe("SV-20261127-AAAAA");
  });
});

describe("RateLimiter", () => {
  it("blocks after the limit and resets after the window", () => {
    let now = 0;
    const rl = new RateLimiter(2, 1000, () => now);
    expect(rl.hit("k").allowed).toBe(true);
    expect(rl.hit("k").allowed).toBe(true);
    expect(rl.hit("k").allowed).toBe(false);
    now = 1001;
    expect(rl.hit("k").allowed).toBe(true);
  });
  it("tracks keys independently", () => {
    const rl = new RateLimiter(1, 1000, () => 0);
    expect(rl.hit("a").allowed).toBe(true);
    expect(rl.hit("b").allowed).toBe(true);
  });
});

describe("auth", () => {
  it("lists missing password requirements", () => {
    expect(passwordProblems("abc")).toEqual(["at least 8 characters", "an uppercase letter", "a number"]);
    expect(passwordProblems("Str0ngPass")).toEqual([]);
  });
  it("round-trips a session token", async () => {
    const token = await signSession({ sub: "u1", email: "a@b.com", name: "A", role: "ADMIN" });
    expect(await verifySession(token)).toEqual({ sub: "u1", email: "a@b.com", name: "A", role: "ADMIN" });
  });
  it("rejects a tampered token", async () => {
    const token = await signSession({ sub: "u1", email: "a@b.com", name: "A", role: "CUSTOMER" });
    expect(await verifySession(`${token}x`)).toBeNull();
    expect(await verifySession(undefined)).toBeNull();
  });
});

describe("payment webhooks", () => {
  it("accepts a correctly signed payload and rejects others", () => {
    const body = JSON.stringify({ type: "payment.captured" });
    const sig = __test.signPayload(body, "secret");
    expect(verifySignature(body, sig, "secret")).toBe(true);
    expect(verifySignature(body, sig, "other")).toBe(false);
    expect(verifySignature(body, null, "secret")).toBe(false);
    expect(verifySignature(body, "zz", "secret")).toBe(false);
  });
});

describe("validators", () => {
  it("validates Indian addresses", () => {
    const ok = addressSchema.safeParse({
      fullName: "Priya Sharma",
      line1: "12 MG Road",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560001",
      phone: "9876543210",
    });
    expect(ok.success).toBe(true);
    expect(addressSchema.safeParse({ ...(ok.success ? ok.data : {}), postalCode: "012345" }).success).toBe(false);
    expect(addressSchema.safeParse({ ...(ok.success ? ok.data : {}), phone: "12345" }).success).toBe(false);
  });
  it("enforces password strength on registration", () => {
    expect(registerSchema.safeParse({ name: "Ab", email: "a@b.com", password: "weak" }).success).toBe(false);
    expect(registerSchema.safeParse({ name: "Ab", email: "A@B.com", password: "Str0ngPass" }).success).toBe(true);
  });
  it("rejects a selling price above MRP", () => {
    const r = productUpsertSchema.safeParse({
      name: "Thing",
      brand: "Brand",
      sku: "ABC-123",
      description: "A long enough description",
      priceCents: 200,
      mrpCents: 100,
      stock: 1,
      categoryId: "c1",
    });
    expect(r.success).toBe(false);
  });
});

describe("order transitions", () => {
  it("allows the happy path", () => {
    expect(canTransition("PENDING", "PAID")).toBe(true);
    expect(canTransition("PAID", "PROCESSING")).toBe(true);
    expect(canTransition("PROCESSING", "SHIPPED")).toBe(true);
    expect(canTransition("SHIPPED", "DELIVERED")).toBe(true);
  });
  it("blocks impossible moves", () => {
    expect(canTransition("DELIVERED", "PENDING")).toBe(false);
    expect(canTransition("SHIPPED", "CANCELLED")).toBe(false);
    expect(canTransition("CANCELLED", "PAID")).toBe(false);
  });
});

describe("reviews and stats", () => {
  it("computes a running average", () => {
    expect(newAverage(4, 3, 5)).toBe(4.3);
    expect(newAverage(0, 0, 3)).toBe(3);
  });
  it("buckets orders by day including empty days", () => {
    const today = new Date("2026-11-27T12:00:00Z");
    const rows = bucketByDay(
      [
        { createdAt: new Date("2026-11-27T01:00:00Z"), totalCents: 100 },
        { createdAt: new Date("2026-11-27T05:00:00Z"), totalCents: 50 },
        { createdAt: new Date("2026-11-25T05:00:00Z"), totalCents: 70 },
      ],
      3,
      today,
    );
    expect(rows).toEqual([
      { date: "2026-11-25", revenueCents: 70, orders: 1 },
      { date: "2026-11-26", revenueCents: 0, orders: 0 },
      { date: "2026-11-27", revenueCents: 150, orders: 2 },
    ]);
  });
});

describe("resource kit", () => {
  const money: FieldDef = { name: "price", label: "Price", type: "money", required: true };
  const date: FieldDef = { name: "on", label: "On", type: "date", required: false };
  it("converts money between rupees and paise", () => {
    expect(toInputValue(money, 12_345)).toBe("123.45");
    expect(fromInputValue(money, "123.45")).toBe(12_345);
    expect(formatCell(money, 12_300)).toBe("₹123");
  });
  it("turns blank optional inputs into null", () => {
    expect(fromInputValue(date, "")).toBeNull();
    expect(toInputValue(date, "2026-11-27T00:00:00.000Z")).toBe("2026-11-27");
  });
  it("only sorts by whitelisted fields", () => {
    const def = { sortFields: ["name"], defaultSort: { field: "createdAt", direction: "desc" as const } };
    expect(resolveSort(def, "name", "asc")).toEqual({ field: "name", direction: "asc" });
    expect(resolveSort(def, "passwordHash", "asc")).toEqual({ field: "createdAt", direction: "desc" });
  });
});
