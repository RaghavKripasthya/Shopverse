import { z } from "zod";
import { handler, json, parseQuery } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { isStaff } from "@/lib/auth";
import { listAllOrders, listOrdersForUser } from "@/services/order.service";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  scope: z.enum(["mine", "all"]).default("mine"),
  status: z.enum(["PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]).optional(),
  q: z.string().trim().max(100).optional(),
});

export const GET = handler(async (req: Request) => {
  const session = await requireUser();
  const query = parseQuery(req, querySchema);
  if (query.scope === "all" && isStaff(session.role)) {
    return json(await listAllOrders(query));
  }
  return json(await listOrdersForUser(session.sub, query.page, query.pageSize));
});
