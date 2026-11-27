import { handler, json, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { checkoutSchema } from "@/lib/validators";
import { placeOrder } from "@/services/order.service";
import { apiLimiter, clientKey } from "@/lib/rate-limit";

export const POST = handler(async (req: Request) => {
  const session = await requireUser();
  apiLimiter.enforce(clientKey(req, `checkout:${session.sub}`));
  const { address, paymentMethod } = await parseBody(req, checkoutSchema);
  const result = await placeOrder({ id: session.sub, email: session.email }, address, paymentMethod);
  return json(result, 201);
});
