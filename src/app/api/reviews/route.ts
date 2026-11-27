import { handler, json, parseBody } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { reviewSchema } from "@/lib/validators";
import { upsertReview } from "@/services/review.service";

export const POST = handler(async (req: Request) => {
  const session = await requireUser();
  const input = await parseBody(req, reviewSchema);
  const review = await upsertReview(session.sub, input);
  return json({ review }, 201);
});
