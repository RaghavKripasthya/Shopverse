import { handler, json, parseBody } from "@/lib/http";
import { productUpsertSchema } from "@/lib/validators";
import { archiveProduct, getProductBySlug, updateProduct } from "@/services/product.service";
import { requireStaff } from "@/lib/session";
import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";

type Ctx = { params: { id: string } };

/** GET accepts either the product id or its slug. */
export const GET = handler(async (_req: Request, { params }: Ctx) => {
  const byId = await db.product.findUnique({ where: { id: params.id }, select: { slug: true } });
  const product = await getProductBySlug(byId?.slug ?? params.id).catch(() => null);
  if (!product) throw new NotFoundError("Product");
  return json({ product });
});

export const PUT = handler(async (req: Request, { params }: Ctx) => {
  await requireStaff();
  const input = await parseBody(req, productUpsertSchema);
  const product = await updateProduct(params.id, input);
  return json({ product });
});

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  await requireStaff();
  await archiveProduct(params.id);
  return json({ archived: true });
});
