import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { listAllOrders } from "@/services/order.service";
import { formatMoney } from "@/lib/money";
import { Pagination } from "@/components/ui/misc";
import { OrderStatusSelect } from "@/components/admin/OrderStatusSelect";

export const dynamic = "force-dynamic";

const STATUSES: OrderStatus[] = ["PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];

export default async function AdminOrdersPage({ searchParams }: { searchParams: { page?: string; status?: string; q?: string } }) {
  const page = Math.max(Number(searchParams.page) || 1, 1);
  const status = STATUSES.includes(searchParams.status as OrderStatus) ? (searchParams.status as OrderStatus) : undefined;
  const q = searchParams.q?.trim() || undefined;
  const orders = await listAllOrders({ page, pageSize: 25, status, q });

  const qs = (p: number) => {
    const s = new URLSearchParams({ page: String(p) });
    if (status) s.set("status", status);
    if (q) s.set("q", q);
    return `/admin/orders?${s}`;
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Orders</h1>
        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Order # or email" className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          <select name="status" defaultValue={status ?? ""} className="rounded-lg border border-gray-300 px-2 py-2 text-sm">
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button className="rounded-lg bg-gray-900 px-3 py-2 text-sm text-white">Filter</button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.items.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-2">
                  <Link href={`/orders/${o.id}`} className="font-medium hover:text-brand-700">
                    {o.number}
                  </Link>
                </td>
                <td className="px-4 py-2">
                  {o.user.name}
                  <p className="text-xs text-gray-500">{o.user.email}</p>
                </td>
                <td className="px-4 py-2 text-gray-600">{o.createdAt.toLocaleDateString("en-IN")}</td>
                <td className="px-4 py-2 text-xs">{o.payment?.status ?? "—"}</td>
                <td className="px-4 py-2 text-right font-medium">{formatMoney(o.totalCents)}</td>
                <td className="px-4 py-2">
                  <OrderStatusSelect orderId={o.id} status={o.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={orders.page} totalPages={orders.totalPages} hrefFor={qs} />
    </div>
  );
}
