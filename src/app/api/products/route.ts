import { handler, json, parseBody, parseQuery } from "@/lib/http";
import { productQuerySchema, productUpsertSchema } from "@/lib/validators";
import { createProduct, getBrandFacets, listProducts } from "@/services/product.service";
import { requireStaff } from "@/lib/session";
import { apiLimiter, clientKey } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export const GET = handler(async (req: Request) => {
  apiLimiter.enforce(clientKey(req, "products"));
  const query = parseQuery(req, productQuerySchema);
  const [result, brands] = await Promise.all([listProducts(query), getBrandFacets(query)]);
  return json({ ...result, facets: { brands } });
});

export const POST = handler(async (req: Request) => {
  await requireStaff();
  const input = await parseBody(req, productUpsertSchema);
  const product = await createProduct(input);
  return json({ product }, 201);
});
