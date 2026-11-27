"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/components/cart/CartProvider";

export function AddToCartButton({
  productId,
  variantId = null,
  quantity = 1,
  disabled,
  size = "md",
  fullWidth = true,
}: {
  productId: string;
  variantId?: string | null;
  quantity?: number;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
}) {
  const { add, error } = useCart();
  const [state, setState] = useState<"idle" | "loading" | "added" | "error">("idle");

  async function onClick() {
    setState("loading");
    const ok = await add(productId, quantity, variantId);
    setState(ok ? "added" : "error");
    if (ok) setTimeout(() => setState("idle"), 1800);
  }

  return (
    <div className="space-y-1">
      <Button
        onClick={onClick}
        loading={state === "loading"}
        disabled={disabled}
        size={size}
        fullWidth={fullWidth}
        variant={state === "added" ? "secondary" : "primary"}
      >
        {disabled ? "Out of stock" : state === "added" ? "✓ Added to cart" : "Add to cart"}
      </Button>
      {state === "error" && error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
