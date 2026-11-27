import { z } from "zod";
import { handler, json, parseQuery } from "@/lib/http";
import { db } from "@/lib/db";
import { apiLimiter, clientKey } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const schema = z.object({ q: z.string().trim().min(2).max(60) });

export const GET = handler(async (req: Request) => {
  apiLimiter.enforce(clientKey(req, "suggest"));
  const { q } = parseQuery(req, schema);
  const [products, categories] = await Promise.all([
    db.product.findMany({
      where: { isActive: true, name: { contains: q, mode: "insensitive" } },
      select: { slug: true, name: true, brand: true, priceCents: true },
      orderBy: { ratingCount: "desc" },
      take: 6,
    }),
    db.category.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      select: { slug: true, name: true },
      take: 3,
    }),
  ]);
  return json({ products, categories });
});
