import { handler, json, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { cartUpdateSchema } from "@/lib/validators";
import { removeCartItem, updateCartItem } from "@/services/cart.service";

type Ctx = { params: { id: string } };

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  const session = await requireUser();
  const { quantity } = await parseBody(req, cartUpdateSchema);
  return json({ cart: await updateCartItem(session.sub, params.id, quantity) });
});

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  const session = await requireUser();
  return json({ cart: await removeCartItem(session.sub, params.id) });
});
