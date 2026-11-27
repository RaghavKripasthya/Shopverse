import { handler, json } from "@/lib/http";
import { endSession } from "@/lib/session";

export const POST = handler(async () => {
  endSession();
  return json({ loggedOut: true });
});
