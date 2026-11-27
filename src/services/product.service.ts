import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { NotFoundError, ConflictError } from "@/lib/errors";
import { slugify } from "@/lib/slug";
import type { ProductQuery } from "@/lib/validators";
import type { z } from "zod";
import type { productUpsertSchema } from "@/lib/validators";

export const productCardSelect = {
  id: true,
  slug: true,
  name: true,
  brand: true,
  priceCents: true,
  mrpCents: true,
  stock: true,
  ratingAvg: true,
  ratingCount: true,
  isFeatured: true,
  images: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 1 },
  category: { select: { slug: true, name: true } },
} satisfies Prisma.ProductSelect;

export type ProductCard = Prisma.ProductGetPayload<{ select: typeof productCardSelect }>;

export function buildProductWhere(query: Partial<ProductQuery>): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { isActive: true };
  const and: Prisma.ProductWhereInput[] = [];

  if (query.q) {
    const terms = query.q.split(/\s+/).filter(Boolean).slice(0, 6);
    for (const term of terms) {
      and.push({
        OR: [
          { name: { contains: term, mode: "insensitive" } },
          { brand: { contains: term, mode: "insensitive" } },
          { tags: { has: term.toLowerCase() } },
        ],
      });
    }
  }
  if (query.category) {
    and.push({
      OR: [{ category: { slug: query.category } }, { category: { parent: { slug: query.category } } }],
    });
  }
  if (query.brand) {
    const brands = Array.isArray(query.brand) ? query.brand : [query.brand];
    and.push({ brand: { in: brands } });
  }
  if (query.minPrice != null || query.maxPrice != null) {
    and.push({
      priceCents: {
        ...(query.minPrice != null ? { gte: query.minPrice * 100 } : {}),
        ...(query.maxPrice != null ? { lte: query.maxPrice * 100 } : {}),
      },
    });
  }
  if (query.rating) and.push({ ratingAvg: { gte: query.rating } });
  if (query.inStock) and.push({ stock: { gt: 0 } });

  if (and.length) where.AND = and;
  return where;
}

export function buildProductOrder(sort: ProductQuery["sort"] | undefined): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price_asc":
      return [{ priceCents: "asc" }];
    case "price_desc":
      return [{ priceCents: "desc" }];
    case "rating":
      return [{ ratingAvg: "desc" }, { ratingCount: "desc" }];
    case "newest":
      return [{ createdAt: "desc" }];
    default:
      return [{ isFeatured: "desc" }, { ratingCount: "desc" }];
  }
}

export async function listProducts(query: ProductQuery) {
  const where = buildProductWhere(query);
  const [items, total] = await Promise.all([
    db.product.findMany({
      where,
      select: productCardSelect,
      orderBy: buildProductOrder(query.sort),
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    db.product.count({ where }),
  ]);
  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(Math.ceil(total / query.pageSize), 1),
  };
}

export async function getBrandFacets(query: Partial<ProductQuery>) {
  const { brand: _ignored, ...rest } = query;
  const rows = await db.product.groupBy({
    by: ["brand"],
    where: buildProductWhere(rest),
    _count: { _all: true },
    orderBy: { brand: "asc" },
  });
  return rows.map((r) => ({ brand: r.brand, count: r._count._all }));
}

export async function getProductBySlug(slug: string) {
  const product = await db.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: { priceCents: "asc" } },
      specs: true,
      category: { include: { parent: true } },
      reviews: {
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { user: { select: { name: true } } },
      },
    },
  });
  if (!product || !product.isActive) throw new NotFoundError("Product");
  return product;
}

export async function getRelatedProducts(productId: string, categoryId: string, take = 8) {
  return db.product.findMany({
    where: { categoryId, isActive: true, id: { not: productId } },
    select: productCardSelect,
    orderBy: { ratingAvg: "desc" },
    take,
  });
}

export async function getFeaturedProducts(take = 12) {
  return db.product.findMany({
    where: { isActive: true, isFeatured: true },
    select: productCardSelect,
    orderBy: { ratingCount: "desc" },
    take,
  });
}

export async function getDeals(take = 12) {
  // Products with the largest absolute discount
  const rows = await db.product.findMany({
    where: { isActive: true, stock: { gt: 0 } },
    select: productCardSelect,
    take: 200,
    orderBy: { mrpCents: "desc" },
  });
  return rows
    .map((p) => ({ p, off: (p.mrpCents - p.priceCents) / Math.max(p.mrpCents, 1) }))
    .sort((a, b) => b.off - a.off)
    .slice(0, take)
    .map((r) => r.p);
}

type UpsertInput = z.infer<typeof productUpsertSchema>;

export async function createProduct(input: UpsertInput) {
  const existing = await db.product.findUnique({ where: { sku: input.sku } });
  if (existing) throw new ConflictError(`A product with SKU ${input.sku} already exists`);

  let slug = slugify(`${input.brand} ${input.name}`);
  if (await db.product.findUnique({ where: { slug } })) slug = `${slug}-${input.sku.toLowerCase()}`;

  return db.product.create({
    data: {
      slug,
      sku: input.sku,
      name: input.name,
      brand: input.brand,
      description: input.description,
      priceCents: input.priceCents,
      mrpCents: input.mrpCents,
      stock: input.stock,
      categoryId: input.categoryId,
      tags: input.tags.map((t) => t.toLowerCase()),
      isActive: input.isActive,
      isFeatured: input.isFeatured,
      images: { create: input.images.map((img, i) => ({ ...img, position: i })) },
      specs: { create: input.specs },
    },
  });
}

export async function updateProduct(id: string, input: UpsertInput) {
  const product = await db.product.findUnique({ where: { id } });
  if (!product) throw new NotFoundError("Product");
  return db.$transaction(async (tx) => {
    await tx.productImage.deleteMany({ where: { productId: id } });
    await tx.productSpec.deleteMany({ where: { productId: id } });
    return tx.product.update({
      where: { id },
      data: {
        sku: input.sku,
        name: input.name,
        brand: input.brand,
        description: input.description,
        priceCents: input.priceCents,
        mrpCents: input.mrpCents,
        stock: input.stock,
        categoryId: input.categoryId,
        tags: input.tags.map((t) => t.toLowerCase()),
        isActive: input.isActive,
        isFeatured: input.isFeatured,
        images: { create: input.images.map((img, i) => ({ ...img, position: i })) },
        specs: { create: input.specs },
      },
    });
  });
}

export async function archiveProduct(id: string) {
  const product = await db.product.findUnique({ where: { id } });
  if (!product) throw new NotFoundError("Product");
  return db.product.update({ where: { id }, data: { isActive: false } });
}

export async function listCategories() {
  return db.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    include: { children: { orderBy: { sortOrder: "asc" } } },
  });
}

export async function getCategoryBySlug(slug: string) {
  const category = await db.category.findUnique({
    where: { slug },
    include: { parent: true, children: { orderBy: { sortOrder: "asc" } } },
  });
  if (!category) throw new NotFoundError("Category");
  return category;
}
