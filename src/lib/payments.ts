import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

/**
 * Payment provider abstraction. The default "mock" provider immediately
 * authorizes card/UPI/netbanking payments so the full checkout flow works
 * locally. Implement `PaymentProvider` for a real gateway (Razorpay, Stripe…).
 */
export type PaymentMethod = "card" | "upi" | "netbanking" | "cod";

export type CreatePaymentInput = {
  orderId: string;
  orderNumber: string;
  amountCents: number;
  currency: string;
  method: PaymentMethod;
  customerEmail: string;
};

export type CreatePaymentResult = {
  providerRef: string;
  status: "PENDING" | "AUTHORIZED" | "CAPTURED" | "FAILED";
  redirectUrl?: string;
};

export interface PaymentProvider {
  readonly name: string;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  refund(providerRef: string, amountCents: number): Promise<{ ok: boolean }>;
  verifyWebhook(rawBody: string, signature: string | null): boolean;
}

function signPayload(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function verifySignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = Buffer.from(signPayload(rawBody, secret), "hex");
  let given: Buffer;
  try {
    given = Buffer.from(signature, "hex");
  } catch {
    return false;
  }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

class MockProvider implements PaymentProvider {
  readonly name = "mock";

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const providerRef = `mock_${randomUUID()}`;
    if (input.method === "cod") return { providerRef, status: "PENDING" };
    if (input.amountCents <= 0) return { providerRef, status: "FAILED" };
    return { providerRef, status: "CAPTURED" };
  }

  async refund(): Promise<{ ok: boolean }> {
    return { ok: true };
  }

  verifyWebhook(rawBody: string, signature: string | null): boolean {
    return verifySignature(rawBody, signature, process.env.PAYMENT_WEBHOOK_SECRET ?? "whsec_change_me");
  }
}

let provider: PaymentProvider | null = null;

export function getPaymentProvider(): PaymentProvider {
  if (provider) return provider;
  const name = process.env.PAYMENT_PROVIDER ?? "mock";
  switch (name) {
    case "mock":
      provider = new MockProvider();
      break;
    default:
      console.warn(`[payments] provider "${name}" not implemented, falling back to mock`);
      provider = new MockProvider();
  }
  return provider;
}

export const __test = { signPayload };
