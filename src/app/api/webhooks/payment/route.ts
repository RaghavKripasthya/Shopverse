import { z } from "zod";
import { NextResponse } from "next/server";
import { getPaymentProvider } from "@/lib/payments";
import { markPaymentFromWebhook } from "@/services/order.service";
import { toErrorResponse } from "@/lib/http";

const eventSchema = z.object({
  type: z.enum(["payment.captured", "payment.failed"]),
  data: z.object({ providerRef: z.string().min(1) }),
});

export async function POST(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get("x-signature");
  if (!getPaymentProvider().verifyWebhook(raw, signature)) {
    return NextResponse.json({ ok: false, error: { code: "BAD_SIGNATURE", message: "Invalid signature" } }, { status: 400 });
  }
  try {
    const event = eventSchema.parse(JSON.parse(raw));
    await markPaymentFromWebhook(
      event.data.providerRef,
      event.type === "payment.captured" ? "CAPTURED" : "FAILED",
    );
    return NextResponse.json({ ok: true, data: { received: true } });
  } catch (err) {
    return toErrorResponse(err);
  }
}
