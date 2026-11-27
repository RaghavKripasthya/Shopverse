import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getCartSummary } from "@/services/cart.service";
import { getUserProfile } from "@/services/user.service";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { CartTotals } from "@/components/cart/CartTotals";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const session = await requireUser().catch(() => null);
  if (!session) redirect("/login?next=/checkout");

  const [cart, profile] = await Promise.all([getCartSummary(session.sub), getUserProfile(session.sub)]);
  if (cart.items.length === 0) redirect("/cart");

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-2xl font-bold">Checkout</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <CheckoutForm
          savedAddresses={profile.addresses.map((a) => ({
            id: a.id,
            fullName: a.fullName,
            line1: a.line1,
            line2: a.line2 ?? "",
            city: a.city,
            state: a.state,
            postalCode: a.postalCode,
            country: a.country,
            phone: a.phone,
            isDefault: a.isDefault,
          }))}
          totalLabel={formatMoney(cart.pricing.totalCents)}
        />
        <aside className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="mb-3 font-semibold">Items</h2>
            <ul className="space-y-2 text-sm">
              {cart.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4">
                  <span className="line-clamp-2">
                    {i.quantity} × {i.product.name}
                    {i.variant ? ` (${i.variant.label})` : ""}
                  </span>
                  <span className="shrink-0">{formatMoney(i.unitPriceCents * i.quantity)}</span>
                </li>
              ))}
            </ul>
          </div>
          <CartTotals pricing={cart.pricing} />
        </aside>
      </div>
    </div>
  );
}
