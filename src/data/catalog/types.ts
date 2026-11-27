import { z } from "zod";

/**
 * Shape of the seed catalog under src/data/catalog/<department>/<subcategory>.ts.
 * Those files are produced by scripts/generate.mjs and loaded by prisma/seed.ts.
 */
export const catalogProductSchema = z
  .object({
    sku: z.string().regex(/^[A-Z0-9-]{4,40}$/),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    name: z.string().min(2).max(160),
    brand: z.string().min(1).max(80),
    description: z.string().min(10),
    priceCents: z.number().int().positive(),
    mrpCents: z.number().int().positive(),
    stock: z.number().int().min(0),
    ratingAvg: z.number().min(0).max(5),
    ratingCount: z.number().int().min(0),
    isFeatured: z.boolean(),
    tags: z.array(z.string().min(1)).max(20),
    images: z.array(z.object({ url: z.string().url(), alt: z.string() })).min(1),
    specs: z.array(z.object({ key: z.string().min(1), value: z.string().min(1) })),
    variants: z.array(
      z.object({
        sku: z.string().regex(/^[A-Z0-9-]{4,48}$/),
        label: z.string().min(1),
        priceCents: z.number().int().positive(),
        stock: z.number().int().min(0),
      }),
    ),
  })
  .refine((p) => p.priceCents <= p.mrpCents, { message: "price must not exceed MRP" });

export type CatalogProduct = z.infer<typeof catalogProductSchema>;

export type CatalogSubcategory = {
  slug: string;
  name: string;
  description: string;
  products: CatalogProduct[];
};

export type CatalogDepartment = {
  slug: string;
  name: string;
  description: string;
  subcategories: { slug: string; name: string; load: () => Promise<CatalogSubcategory> }[];
};
