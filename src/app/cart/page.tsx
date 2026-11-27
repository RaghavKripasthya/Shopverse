"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { CartTotals } from "@/components/cart/CartTotals";
import { EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { formatMoney } from "@/lib/money";

export default function CartPage() {
  const { cart, loading, error, setQuantity, remove, applyCoupon, removeCoupon } = useCart();
  const [code, setCode] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);

  if (!cart) {
    return (
      <div className="container-page flex justify-center py-20">
        {loading ? <Spinner className="h-8 w-8 text-brand-600" /> : (
          <EmptyState title="Sign in to see your cart" actionHref="/login?next=/cart" actionLabel="Sign in" />
        )}
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="container-page py-12">
        <EmptyState title="Your cart is empty" message="Looks like you haven't added anything yet." actionHref="/products" actionLabel="Start shopping" />
      </div>
    );
  }

  async function onApply(e: React.FormEvent) {
    e.preventDefault();
    setCouponError(await applyCoupon(code));
  }

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-2xl font-bold">Shopping cart</h1>
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
          {cart.items.map((item) => {
            const img = item.product.images[0];
            return (
              <li key={item.id} className="flex gap-4 p-4">
                <Link href={`/products/${item.product.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                  {img && <Image src={img.url} alt={img.alt || item.product.name} fill sizes="96px" className="object-cover" />}
                </Link>
                <div className="flex flex-1 flex-col">
                  <p className="text-xs uppercase text-gray-500">{item.product.brand}</p>
                  <Link href={`/products/${item.product.slug}`} className="font-medium hover:text-brand-700">
                    {item.product.name}
                  </Link>
                  {item.variant && <p className="text-sm text-gray-500">{item.variant.label}</p>}
                  {!item.product.isActive && <p className="text-sm text-red-600">No longer available</p>}
                  <div className="mt-auto flex items-center gap-3 pt-2">
                    <select
                      value={item.quantity}
                      onChange={(e) => setQuantity(item.id, Number(e.target.value))}
                      className="rounded-lg border border-gray-300 px-2 py-1 text-sm"
                      aria-label="Quantity"
                    >
                      {Array.from({ length: Math.max(Math.min(item.available, 10), item.quantity) }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          Qty {n}
                        </option>
                      ))}
                    </select>
                    <button onClick={() => remove(item.id)} className="text-sm text-gray-500 hover:text-red-600">
                      Remove
                    </button>
                  </div>
                </div>
                <p className="font-semibold">{formatMoney(item.unitPriceCents * item.quantity)}</p>
              </li>
            );
          })}
        </ul>

        <aside className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            {cart.pricing.couponCode ? (
              <div className="flex items-center justify-between text-sm">
                <span>
                  Coupon <strong>{cart.pricing.couponCode}</strong> applied
                </span>
                <button onClick={removeCoupon} className="text-red-600 hover:underline">
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={onApply} className="flex gap-2">
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm uppercase"
                  aria-label="Coupon code"
                />
                <Button type="submit" variant="outline" disabled={!code}>
                  Apply
                </Button>
              </form>
            )}
            {couponError && <p className="mt-2 text-xs text-red-600">{couponError}</p>}
          </div>
          <CartTotals pricing={cart.pricing} />
          <Link href="/checkout" className="block rounded-lg bg-brand-600 py-3 text-center font-semibold text-white hover:bg-brand-700">
            Proceed to checkout
          </Link>
        </aside>
      </div>
    </div>
  );
}
