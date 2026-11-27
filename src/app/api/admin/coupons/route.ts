import { z } from "zod";
import { handler, json, parseBody } from "@/lib/http";
import { requireAdmin, requireStaff } from "@/lib/session";
import { db } from "@/lib/db";
import { ConflictError } from "@/lib/errors";

export const dynamic = "force-dynamic";

const couponSchema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,32}$/),
    type: z.enum(["PERCENT", "FIXED", "FREE_SHIPPING"]),
    value: z.coerce.number().int().min(0),
    minOrderCents: z.coerce.number().int().min(0).default(0),
    maxDiscountCents: z.coerce.number().int().min(0).nullable().optional(),
    usageLimit: z.coerce.number().int().min(1).nullable().optional(),
    startsAt: z.coerce.date().nullable().optional(),
    expiresAt: z.coerce.date().nullable().optional(),
    isActive: z.boolean().default(true),
  })
  .refine((c) => c.type !== "PERCENT" || c.value <= 100, { message: "Percent must be ≤ 100", path: ["value"] })
  .refine((c) => !c.startsAt || !c.expiresAt || c.startsAt < c.expiresAt, {
    message: "Start date must be before expiry",
    path: ["expiresAt"],
  });

export const GET = handler(async () => {
  await requireStaff();
  const coupons = await db.coupon.findMany({ orderBy: { code: "asc" } });
  return json({ coupons });
});

export const POST = handler(async (req: Request) => {
  await requireAdmin();
  const data = await parseBody(req, couponSchema);
  if (await db.coupon.findUnique({ where: { code: data.code } })) {
    throw new ConflictError("A coupon with this code already exists");
  }
  const coupon = await db.coupon.create({ data });
  return json({ coupon }, 201);
});
