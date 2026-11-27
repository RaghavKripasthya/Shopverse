import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { listOrdersForUser } from "@/services/order.service";
import { formatMoney } from "@/lib/money";
import { Badge, EmptyState, ORDER_STATUS_TONE, Pagination } from "@/components/ui/misc";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My orders" };

export default async function OrdersPage({ searchParams }: { searchParams: { page?: string } }) {
  const session = await getSession();
  if (!session) redirect("/login?next=/orders");
  const page = Math.max(Number(searchParams.page) || 1, 1);
  const orders = await listOrdersForUser(session.sub, page, 10);

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-2xl font-bold">My orders</h1>
      {orders.items.length === 0 ? (
        <EmptyState title="No orders yet" message="When you place an order it will show up here." actionHref="/products" actionLabel="Start shopping" />
      ) : (
        <ul className="space-y-4">
          {orders.items.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="block rounded-xl border border-gray-200 bg-white p-4 transition hover:shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">Order {o.number}</p>
                    <p className="text-xs text-gray-500">
                      Placed {o.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium" })} · {o.items.length} item(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={ORDER_STATUS_TONE[o.status]}>{o.status}</Badge>
                    <span className="font-semibold">{formatMoney(o.totalCents)}</span>
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-gray-600">{o.items.map((i) => i.name).join(", ")}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={orders.page} totalPages={orders.totalPages} hrefFor={(p) => `/orders?page=${p}`} />
    </div>
  );
}
