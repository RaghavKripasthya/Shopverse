import { z } from "zod";
import { passwordProblems } from "./auth";

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);

export const registerSchema = z
  .object({
    name: trimmed(2, 80),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().max(128),
  })
  .superRefine((val, ctx) => {
    const problems = passwordProblems(val.password);
    if (problems.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["password"],
        message: `Password needs ${problems.join(", ")}`,
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});

export const addressSchema = z.object({
  fullName: trimmed(2, 80),
  line1: trimmed(3, 120),
  line2: z.string().trim().max(120).optional().or(z.literal("")),
  city: trimmed(2, 60),
  state: trimmed(2, 60),
  postalCode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code"),
  country: z.string().trim().length(2).default("IN"),
  phone: z.string().trim().regex(/^(\+91)?[6-9][0-9]{9}$/, "Enter a valid 10-digit mobile number"),
});

export const cartAddSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1).nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
});

export const cartUpdateSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(10),
});

export const couponApplySchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(32),
});

export const checkoutSchema = z.object({
  address: addressSchema,
  paymentMethod: z.enum(["card", "upi", "netbanking", "cod"]),
  notes: z.string().max(500).optional(),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  title: trimmed(3, 100),
  body: trimmed(10, 2000),
});

export const productQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  brand: z.union([z.string(), z.array(z.string())]).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  rating: z.coerce.number().min(0).max(5).optional(),
  inStock: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  sort: z.enum(["relevance", "price_asc", "price_desc", "rating", "newest"]).default("relevance"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
});

export type ProductQuery = z.infer<typeof productQuerySchema>;

export const productUpsertSchema = z.object({
  name: trimmed(2, 160),
  brand: trimmed(1, 80),
  sku: z.string().trim().regex(/^[A-Z0-9-]{4,40}$/, "SKU must be uppercase letters, digits or dashes"),
  description: trimmed(10, 5000),
  priceCents: z.coerce.number().int().min(0),
  mrpCents: z.coerce.number().int().min(0),
  stock: z.coerce.number().int().min(0),
  categoryId: z.string().min(1),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  images: z
    .array(z.object({ url: z.string().url(), alt: z.string().max(160).default("") }))
    .max(10)
    .default([]),
  specs: z.array(z.object({ key: trimmed(1, 60), value: trimmed(1, 200) })).max(40).default([]),
}).refine((p) => p.priceCents <= p.mrpCents, {
  message: "Selling price cannot be higher than MRP",
  path: ["priceCents"],
});

export const orderStatusSchema = z.object({
  status: z.enum(["PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
});
