import { z } from "zod";
import { handler, json, parseBody } from "@/lib/http";
import { requireStaff, requireUser } from "@/lib/session";
import { isStaff } from "@/lib/auth";
import { orderStatusSchema } from "@/lib/validators";
import { cancelOrder, getOrderForUser, updateOrderStatus } from "@/services/order.service";

type Ctx = { params: { id: string } };

export const GET = handler(async (_req: Request, { params }: Ctx) => {
  const session = await requireUser();
  const order = await getOrderForUser(params.id, session.sub, isStaff(session.role));
  return json({ order });
});

/** Staff: change status. */
export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  await requireStaff();
  const { status } = await parseBody(req, orderStatusSchema);
  return json({ order: await updateOrderStatus(params.id, status) });
});

/** Customer: cancel their own order while it is still cancellable. */
export const POST = handler(async (req: Request, { params }: Ctx) => {
  const session = await requireUser();
  await parseBody(req, z.object({ action: z.literal("cancel") }));
  await getOrderForUser(params.id, session.sub, false); // ownership check
  return json({ order: await cancelOrder(params.id, "customer_request") });
});
