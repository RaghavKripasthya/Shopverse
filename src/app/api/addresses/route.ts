import { z } from "zod";
import { handler, json, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { addressSchema } from "@/lib/validators";
import { addAddress, deleteAddress, getUserProfile } from "@/services/user.service";

export const dynamic = "force-dynamic";

export const GET = handler(async () => {
  const session = await requireUser();
  const profile = await getUserProfile(session.sub);
  return json({ addresses: profile.addresses });
});

export const POST = handler(async (req: Request) => {
  const session = await requireUser();
  const body = await parseBody(req, addressSchema.extend({ isDefault: z.boolean().optional() }));
  const { isDefault, ...address } = body;
  const created = await addAddress(session.sub, address, isDefault);
  return json({ address: created }, 201);
});

export const DELETE = handler(async (req: Request) => {
  const session = await requireUser();
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return json({ deleted: false }, 400);
  await deleteAddress(session.sub, id);
  return json({ deleted: true });
});
