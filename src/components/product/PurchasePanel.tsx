"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AddToCartButton } from "./AddToCartButton";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/components/cart/CartProvider";
import { formatMoney } from "@/lib/money";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/cn";

type Variant = { id: string; label: string; priceCents: number; stock: number };

export function PurchasePanel({
  productId,
  stock,
  variants,
  loggedIn,
}: {
  productId: string;
  stock: number;
  variants: Variant[];
  loggedIn: boolean;
}) {
  const router = useRouter();
  const { add } = useCart();
  const [variantId, setVariantId] = useState<string | null>(variants[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const [buying, setBuying] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  const variant = variants.find((v) => v.id === variantId) ?? null;
  const available = variant ? variant.stock : stock;
  const maxQty = Math.min(available, 10);

  async function buyNow() {
    setBuying(true);
    const ok = await add(productId, qty, variantId);
    setBuying(false);
    if (ok) router.push("/checkout");
  }

  async function toggleWishlist() {
    if (!loggedIn) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    const res = await api<{ wishlisted: boolean }>("/api/wishlist", { method: "POST", json: { productId } });
    setWishlisted(res.wishlisted);
  }

  return (
    <div className="mt-6 space-y-4">
      {variants.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-medium">Choose an option</p>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                onClick={() => {
                  setVariantId(v.id);
                  setQty(1);
                }}
                disabled={v.stock === 0}
                className={cn(
                  "rounded-lg border px-3 py-2 text-sm transition",
                  v.id === variantId ? "border-brand-600 bg-brand-50 text-brand-800" : "border-gray-300 hover:border-gray-400",
                  v.stock === 0 && "cursor-not-allowed opacity-40 line-through",
                )}
              >
                {v.label}
                <span className="ml-2 text-xs text-gray-500">{formatMoney(v.priceCents)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium" htmlFor="qty">
          Quantity
        </label>
        <select
          id="qty"
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          disabled={available === 0}
          className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
        >
          {Array.from({ length: Math.max(maxQty, 1) }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <span className={cn("text-sm", available > 5 ? "text-green-700" : available > 0 ? "text-orange-600" : "text-red-600")}>
          {available > 5 ? "In stock" : available > 0 ? `Only ${available} left` : "Out of stock"}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <AddToCartButton productId={productId} variantId={variantId} quantity={qty} disabled={available === 0} size="lg" />
        <Button variant="secondary" size="lg" onClick={buyNow} loading={buying} disabled={available === 0} fullWidth>
          Buy now
        </Button>
      </div>
      <button onClick={toggleWishlist} className="text-sm font-medium text-gray-600 hover:text-brand-700">
        {wishlisted ? "♥ Saved to wishlist" : "♡ Add to wishlist"}
      </button>
    </div>
  );
}
