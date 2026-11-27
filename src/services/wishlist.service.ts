import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { productCardSelect } from "./product.service";

export async function listWishlist(userId: string) {
  const rows = await db.wishlistItem.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { product: { select: productCardSelect } },
  });
  return rows.map((r) => r.product);
}

export async function toggleWishlist(userId: string, productId: string): Promise<{ wishlisted: boolean }> {
  const product = await db.product.findUnique({ where: { id: productId }, select: { id: true } });
  if (!product) throw new NotFoundError("Product");
  const existing = await db.wishlistItem.findUnique({ where: { userId_productId: { userId, productId } } });
  if (existing) {
    await db.wishlistItem.delete({ where: { id: existing.id } });
    return { wishlisted: false };
  }
  await db.wishlistItem.create({ data: { userId, productId } });
  return { wishlisted: true };
}

export async function wishlistIds(userId: string): Promise<Set<string>> {
  const rows = await db.wishlistItem.findMany({ where: { userId }, select: { productId: true } });
  return new Set(rows.map((r) => r.productId));
}
