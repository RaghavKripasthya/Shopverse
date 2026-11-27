import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { isStaff } from "@/lib/auth";
import { getOrderForUser, canTransition } from "@/services/order.service";
import { NotFoundError } from "@/lib/errors";
import { formatMoney } from "@/lib/money";
import { Badge, ORDER_STATUS_TONE } from "@/components/ui/misc";
import { CancelOrderButton } from "@/components/checkout/CancelOrderButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order details" };

const STEPS = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

export default async function OrderPage({ params, searchParams }: { params: { id: string }; searchParams: { placed?: string } }) {
  const session = await getSession();
  if (!session) redirect(`/login?next=/orders/${params.id}`);

  let order;
  try {
    order = await getOrderForUser(params.id, session.sub, isStaff(session.role));
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }

  const stepIndex = STEPS.indexOf(order.status as (typeof STEPS)[number]);

  return (
    <div className="container-page max-w-4xl py-8">
      {searchParams.placed && (
        <div className="mb-6 rounded-xl bg-green-50 p-4 text-green-800">
          <p className="font-semibold">🎉 Thank you! Your order has been placed.</p>
          <p className="text-sm">We'll email you at {order.user.email} when it ships.</p>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Order {order.number}</h1>
          <p className="text-sm text-gray-500">Placed on {order.createdAt.toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}</p>
        </div>
        <Badge tone={ORDER_STATUS_TONE[order.status]} className="text-sm">
          {order.status}
        </Badge>
      </div>

      {stepIndex >= 0 && (
        <ol className="mt-6 grid grid-cols-4 gap-2 text-center text-xs">
          {STEPS.map((s, i) => (
            <li key={s}>
              <div className={`h-2 rounded-full ${i <= stepIndex ? "bg-brand-600" : "bg-gray-200"}`} />
              <p className={`mt-1 ${i <= stepIndex ? "font-medium text-gray-900" : "text-gray-400"}`}>{s.charAt(0) + s.slice(1).toLowerCase()}</p>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_280px]">
        <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 p-4 text-sm">
              <div>
                <Link href={`/products/${item.product.slug}`} className="font-medium hover:text-brand-700">
                  {item.name}
                </Link>
                <p className="text-gray-500">
                  {item.quantity} × {formatMoney(item.unitPriceCents)}
                </p>
              </div>
              <p className="font-semibold">{formatMoney(item.unitPriceCents * item.quantity)}</p>
            </li>
          ))}
        </ul>

        <aside className="space-y-4 text-sm">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="mb-2 font-semibold">Delivering to</h2>
            <p>{order.shippingName}</p>
            <p className="text-gray-600">
              {order.shippingLine1}
              {order.shippingLine2 ? `, ${order.shippingLine2}` : ""}
              <br />
              {order.shippingCity}, {order.shippingState} {order.shippingPostal}
              <br />
              📞 {order.shippingPhone}
            </p>
          </div>
          <div className="space-y-1 rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="mb-2 font-semibold">Payment</h2>
            <Line label="Subtotal" value={formatMoney(order.subtotalCents)} />
            {order.discountCents > 0 && <Line label={`Discount (${order.couponCode})`} value={`− ${formatMoney(order.discountCents)}`} />}
            <Line label="Shipping" value={order.shippingCents ? formatMoney(order.shippingCents) : "FREE"} />
            <Line label="GST" value={formatMoney(order.taxCents)} />
            <div className="border-t border-gray-200 pt-1 font-bold">
              <Line label="Total" value={formatMoney(order.totalCents)} />
            </div>
            {order.payment && (
              <p className="pt-2 text-xs text-gray-500">
                {order.payment.provider} · {order.payment.status}
              </p>
            )}
          </div>
          {order.userId === session.sub && canTransition(order.status, "CANCELLED") && <CancelOrderButton orderId={order.id} />}
        </aside>
      </div>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
