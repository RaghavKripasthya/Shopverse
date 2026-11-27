import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { Badge } from "@/components/ui/misc";
import { CouponForm } from "@/components/admin/CouponForm";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  const coupons = await db.coupon.findMany({ orderBy: { code: "asc" } });
  const now = new Date();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Coupons</h1>
      <CouponForm />
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Min order</th>
              <th className="px-4 py-3">Usage</th>
              <th className="px-4 py-3">Expires</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {coupons.map((c) => {
              const expired = c.expiresAt ? c.expiresAt < now : false;
              return (
                <tr key={c.id}>
                  <td className="px-4 py-2 font-mono font-semibold">{c.code}</td>
                  <td className="px-4 py-2">
                    {c.type === "PERCENT"
                      ? `${c.value}%${c.maxDiscountCents ? ` (max ${formatMoney(c.maxDiscountCents)})` : ""}`
                      : c.type === "FIXED"
                        ? formatMoney(c.value)
                        : "Free shipping"}
                  </td>
                  <td className="px-4 py-2">{c.minOrderCents ? formatMoney(c.minOrderCents) : "—"}</td>
                  <td className="px-4 py-2">
                    {c.usedCount}
                    {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                  </td>
                  <td className="px-4 py-2">{c.expiresAt ? c.expiresAt.toLocaleDateString("en-IN") : "Never"}</td>
                  <td className="px-4 py-2">
                    {!c.isActive ? <Badge>Disabled</Badge> : expired ? <Badge tone="red">Expired</Badge> : <Badge tone="green">Active</Badge>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
