import { db } from "@/lib/db";
import { NotFoundError, OutOfStockError, ValidationError } from "@/lib/errors";
import { storeConfig } from "@/lib/config";
import { priceCart, type CouponRule, type PricingLine } from "@/lib/pricing";

const cartInclude = {
  items: {
    orderBy: { id: "asc" as const },
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          name: true,
          brand: true,
          priceCents: true,
          mrpCents: true,
          stock: true,
          isActive: true,
          images: { select: { url: true, alt: true }, orderBy: { position: "asc" as const }, take: 1 },
        },
      },
      variant: { select: { id: true, label: true, priceCents: true, stock: true } },
    },
  },
};

export async function getOrCreateCart(userId: string) {
  const existing = await db.cart.findUnique({ where: { userId }, include: cartInclude });
  if (existing) return existing;
  return db.cart.create({ data: { userId }, include: cartInclude });
}

export type CartWithItems = Awaited<ReturnType<typeof getOrCreateCart>>;

export function cartLines(cart: CartWithItems): PricingLine[] {
  return cart.items
    .filter((i) => i.product.isActive)
    .map((i) => ({
      productId: i.productId,
      variantId: i.variantId,
      name: i.variant ? `${i.product.name} (${i.variant.label})` : i.product.name,
      unitPriceCents: i.variant?.priceCents ?? i.product.priceCents,
      quantity: i.quantity,
    }));
}

export async function loadCoupon(code: string | null | undefined): Promise<CouponRule | null> {
  if (!code) return null;
  const coupon = await db.coupon.findUnique({ where: { code } });
  return coupon;
}

export async function getCartSummary(userId: string) {
  const cart = await getOrCreateCart(userId);
  const coupon = await loadCoupon(cart.couponCode);
  const pricing = priceCart(cartLines(cart), storeConfig, coupon);
  return {
    id: cart.id,
    items: cart.items.map((i) => ({
      id: i.id,
      quantity: i.quantity,
      product: i.product,
      variant: i.variant,
      unitPriceCents: i.variant?.priceCents ?? i.product.priceCents,
      available: i.variant?.stock ?? i.product.stock,
    })),
    pricing,
  };
}

export type CartSummary = Awaited<ReturnType<typeof getCartSummary>>;

function availableStock(product: { stock: number }, variant: { stock: number } | null): number {
  return variant ? variant.stock : product.stock;
}

export async function addToCart(userId: string, productId: string, variantId: string | null, quantity: number) {
  const product = await db.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) throw new NotFoundError("Product");

  let variant = null;
  if (variantId) {
    variant = await db.productVariant.findFirst({ where: { id: variantId, productId } });
    if (!variant) throw new NotFoundError("Variant");
  }

  const cart = await getOrCreateCart(userId);
  const existing = cart.items.find((i) => i.productId === productId && (i.variantId ?? null) === variantId);
  const newQty = (existing?.quantity ?? 0) + quantity;

  if (newQty > storeConfig.maxQuantityPerItem) {
    throw new ValidationError(`You can buy at most ${storeConfig.maxQuantityPerItem} of this item`);
  }
  const stock = availableStock(product, variant);
  if (newQty > stock) throw new OutOfStockError(product.name, stock);

  if (existing) {
    await db.cartItem.update({ where: { id: existing.id }, data: { quantity: newQty } });
  } else {
    await db.cartItem.create({ data: { cartId: cart.id, productId, variantId, quantity } });
  }
  return getCartSummary(userId);
}

export async function updateCartItem(userId: string, itemId: string, quantity: number) {
  const cart = await getOrCreateCart(userId);
  const item = cart.items.find((i) => i.id === itemId);
  if (!item) throw new NotFoundError("Cart item");

  if (quantity === 0) {
    await db.cartItem.delete({ where: { id: itemId } });
  } else {
    const stock = availableStock(item.product, item.variant);
    if (quantity > stock) throw new OutOfStockError(item.product.name, stock);
    await db.cartItem.update({ where: { id: itemId }, data: { quantity } });
  }
  return getCartSummary(userId);
}

export async function removeCartItem(userId: string, itemId: string) {
  return updateCartItem(userId, itemId, 0);
}

export async function applyCoupon(userId: string, code: string) {
  const coupon = await loadCoupon(code);
  if (!coupon) throw new ValidationError("That coupon code doesn't exist");
  const cart = await getOrCreateCart(userId);
  const pricing = priceCart(cartLines(cart), storeConfig, coupon);
  if (pricing.couponError) throw new ValidationError(pricing.couponError);
  await db.cart.update({ where: { id: cart.id }, data: { couponCode: coupon.code } });
  return getCartSummary(userId);
}

export async function removeCoupon(userId: string) {
  const cart = await getOrCreateCart(userId);
  await db.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
  return getCartSummary(userId);
}

export async function clearCart(cartId: string) {
  await db.cartItem.deleteMany({ where: { cartId } });
  await db.cart.update({ where: { id: cartId }, data: { couponCode: null } });
}
