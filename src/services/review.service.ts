import { db } from "@/lib/db";
import { ForbiddenError, NotFoundError } from "@/lib/errors";

export function newAverage(oldAvg: number, oldCount: number, rating: number): number {
  return Math.round(((oldAvg * oldCount + rating) / (oldCount + 1)) * 10) / 10;
}

export async function hasPurchased(userId: string, productId: string): Promise<boolean> {
  const count = await db.orderItem.count({
    where: { productId, order: { userId, status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } } },
  });
  return count > 0;
}

export async function upsertReview(
  userId: string,
  input: { productId: string; rating: number; title: string; body: string },
) {
  const product = await db.product.findUnique({ where: { id: input.productId } });
  if (!product) throw new NotFoundError("Product");
  if (!(await hasPurchased(userId, input.productId))) {
    throw new ForbiddenError("Only customers who bought this product can review it");
  }

  return db.$transaction(async (tx) => {
    const review = await tx.review.upsert({
      where: { productId_userId: { productId: input.productId, userId } },
      create: { ...input, userId },
      update: { rating: input.rating, title: input.title, body: input.body },
    });
    const agg = await tx.review.aggregate({
      where: { productId: input.productId },
      _avg: { rating: true },
      _count: { _all: true },
    });
    await tx.product.update({
      where: { id: input.productId },
      data: {
        ratingAvg: Math.round((agg._avg.rating ?? 0) * 10) / 10,
        ratingCount: agg._count._all,
      },
    });
    return review;
  });
}

export async function ratingDistribution(productId: string) {
  const rows = await db.review.groupBy({
    by: ["rating"],
    where: { productId },
    _count: { _all: true },
  });
  const dist: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of rows) dist[r.rating as 1 | 2 | 3 | 4 | 5] = r._count._all;
  return dist;
}
