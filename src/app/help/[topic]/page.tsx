import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatMoney } from "@/lib/money";
import { storeConfig } from "@/lib/config";

const TOPICS: Record<string, { title: string; body: string[] }> = {
  shipping: {
    title: "Shipping & delivery",
    body: [
      `Orders above ${formatMoney(storeConfig.freeShippingThresholdCents)} ship free. Smaller orders have a flat ${formatMoney(storeConfig.flatShippingCents)} delivery fee.`,
      "Most orders are dispatched within 24 hours and delivered in 2–5 business days depending on your PIN code.",
      "You'll receive tracking details by email as soon as your order ships.",
    ],
  },
  returns: {
    title: "Returns & refunds",
    body: [
      "You can return most items within 7 days of delivery if they are unused and in original packaging.",
      "Refunds go back to your original payment method within 5–7 business days of the return being picked up.",
      "Cash-on-delivery orders are refunded to your bank account or as store credit — your choice.",
    ],
  },
  contact: {
    title: "Contact us",
    body: [
      "Email: support@shopverse.example — we reply within one business day.",
      "Phone: 1800-000-0000 (toll free), 9am–9pm IST, all days.",
      "For order issues, please include your order number (it starts with SV-).",
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(TOPICS).map((topic) => ({ topic }));
}

export function generateMetadata({ params }: { params: { topic: string } }): Metadata {
  return { title: TOPICS[params.topic]?.title ?? "Help" };
}

export default function HelpPage({ params }: { params: { topic: string } }) {
  const topic = TOPICS[params.topic];
  if (!topic) notFound();
  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="text-2xl font-bold">{topic.title}</h1>
      <div className="mt-4 space-y-3 text-gray-700">
        {topic.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </div>
  );
}
