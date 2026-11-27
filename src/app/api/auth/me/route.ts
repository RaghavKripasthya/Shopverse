import { z } from "zod";
import { handler, json, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { changePassword, getUserProfile, updateProfile } from "@/services/user.service";
import { passwordProblems } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const GET = handler(async () => {
  const session = await requireUser();
  return json({ user: await getUserProfile(session.sub) });
});

const patchSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    phone: z.string().trim().regex(/^(\+91)?[6-9][0-9]{9}$/).nullable().optional(),
    currentPassword: z.string().optional(),
    newPassword: z.string().max(128).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.newPassword) {
      if (!v.currentPassword) {
        ctx.addIssue({ code: "custom", path: ["currentPassword"], message: "Enter your current password" });
      }
      const problems = passwordProblems(v.newPassword);
      if (problems.length) {
        ctx.addIssue({ code: "custom", path: ["newPassword"], message: `Password needs ${problems.join(", ")}` });
      }
    }
  });

export const PATCH = handler(async (req: Request) => {
  const session = await requireUser();
  const body = await parseBody(req, patchSchema);
  if (body.newPassword && body.currentPassword) {
    await changePassword(session.sub, body.currentPassword, body.newPassword);
  }
  const user = await updateProfile(session.sub, { name: body.name, phone: body.phone });
  return json({ user });
});
