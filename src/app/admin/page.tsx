import Link from "next/link";
import { dashboardStats, dailyRevenue } from "@/services/stats.service";
import { formatMoney } from "@/lib/money";
import { Badge, ORDER_STATUS_TONE } from "@/components/ui/misc";
import { RevenueChart } from "@/components/admin/RevenueChart";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const [stats, daily] = await Promise.all([dashboardStats(30), dailyRevenue(14)]);

  const tiles = [
    { label: "Revenue (30 days)", value: formatMoney(stats.revenueCents) },
    { label: "Orders", value: stats.orderCount.toLocaleString("en-IN") },
    { label: "Average order", value: formatMoney(stats.averageOrderCents) },
    { label: "New customers", value: stats.newCustomers.toLocaleString("en-IN") },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-xs text-gray-500">{t.label}</p>
            <p className="mt-1 text-2xl font-bold">{t.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="mb-3 font-semibold">Revenue, last 14 days</h2>
        <RevenueChart data={daily} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm text-brand-700 hover:underline">
              View all
            </Link>
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-100">
              {stats.recentOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-2">
                    <Link href={`/orders/${o.id}`} className="font-medium hover:text-brand-700">
                      {o.number}
                    </Link>
                    <p className="text-xs text-gray-500">{o.user.email}</p>
                  </td>
                  <td>
                    <Badge tone={ORDER_STATUS_TONE[o.status]}>{o.status}</Badge>
                  </td>
                  <td className="text-right font-medium">{formatMoney(o.totalCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="mb-3 font-semibold">Top sellers</h2>
            <ol className="space-y-2 text-sm">
              {stats.topProducts.map((p, i) => (
                <li key={p.productId} className="flex justify-between">
                  <span>
                    {i + 1}. {p.name}
                  </span>
                  <span className="text-gray-500">{p.unitsSold} sold</span>
                </li>
              ))}
              {stats.topProducts.length === 0 && <li className="text-gray-500">No sales yet in this period.</li>}
            </ol>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="mb-3 font-semibold">Low stock</h2>
            <ul className="space-y-2 text-sm">
              {stats.lowStock.map((p) => (
                <li key={p.id} className="flex justify-between">
                  <Link href={`/admin/products/${p.id}`} className="hover:text-brand-700">
                    {p.name}
                  </Link>
                  <Badge tone={p.stock === 0 ? "red" : "yellow"}>{p.stock} left</Badge>
                </li>
              ))}
              {stats.lowStock.length === 0 && <li className="text-gray-500">All products are well stocked.</li>}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
