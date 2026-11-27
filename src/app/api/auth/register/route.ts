import { handler, json, parseBody } from "@/lib/http";
import { registerSchema } from "@/lib/validators";
import { authLimiter, clientKey } from "@/lib/rate-limit";
import { registerUser, toSession } from "@/services/user.service";
import { startSession } from "@/lib/session";

export const POST = handler(async (req: Request) => {
  authLimiter.enforce(clientKey(req, "register"));
  const input = await parseBody(req, registerSchema);
  const user = await registerUser(input);
  await startSession(toSession(user));
  return json({ user }, 201);
});
