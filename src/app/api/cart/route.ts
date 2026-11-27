import { handler, json, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { cartAddSchema, couponApplySchema } from "@/lib/validators";
import { addToCart, applyCoupon, getCartSummary, removeCoupon } from "@/services/cart.service";

export const dynamic = "force-dynamic";

export const GET = handler(async () => {
  const session = await requireUser();
  return json({ cart: await getCartSummary(session.sub) });
});

/** Add an item to the cart. */
export const POST = handler(async (req: Request) => {
  const session = await requireUser();
  const { productId, variantId, quantity } = await parseBody(req, cartAddSchema);
  const cart = await addToCart(session.sub, productId, variantId ?? null, quantity);
  return json({ cart }, 201);
});

/** Apply a coupon code to the cart. */
export const PUT = handler(async (req: Request) => {
  const session = await requireUser();
  const { code } = await parseBody(req, couponApplySchema);
  return json({ cart: await applyCoupon(session.sub, code) });
});

/** Remove the applied coupon. */
export const DELETE = handler(async () => {
  const session = await requireUser();
  return json({ cart: await removeCoupon(session.sub) });
});
