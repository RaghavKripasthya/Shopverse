import { z } from "zod";
import { handler, json, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { listWishlist, toggleWishlist } from "@/services/wishlist.service";

export const dynamic = "force-dynamic";

export const GET = handler(async () => {
  const session = await requireUser();
  return json({ items: await listWishlist(session.sub) });
});

export const POST = handler(async (req: Request) => {
  const session = await requireUser();
  const { productId } = await parseBody(req, z.object({ productId: z.string().min(1) }));
  return json(await toggleWishlist(session.sub, productId));
});
