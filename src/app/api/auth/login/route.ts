import { handler, json, parseBody } from "@/lib/http";
import { loginSchema } from "@/lib/validators";
import { authLimiter, clientKey } from "@/lib/rate-limit";
import { authenticate, toSession } from "@/services/user.service";
import { startSession } from "@/lib/session";

export const POST = handler(async (req: Request) => {
  authLimiter.enforce(clientKey(req, "login"));
  const { email, password } = await parseBody(req, loginSchema);
  const user = await authenticate(email, password);
  await startSession(toSession(user));
  return json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});
