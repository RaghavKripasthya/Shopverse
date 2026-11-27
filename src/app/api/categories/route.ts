import { handler, json } from "@/lib/http";
import { listCategories } from "@/services/product.service";

export const dynamic = "force-dynamic";

export const GET = handler(async () => {
  return json({ categories: await listCategories() });
});
