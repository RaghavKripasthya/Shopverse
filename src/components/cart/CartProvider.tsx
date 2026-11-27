"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, ApiClientError } from "@/lib/api-client";
import type { CartSummary } from "@/services/cart.service";

type CartContextValue = {
  cart: CartSummary | null;
  loading: boolean;
  error: string | null;
  count: number;
  refresh: () => Promise<void>;
  add: (productId: string, quantity?: number, variantId?: string | null) => Promise<boolean>;
  setQuantity: (itemId: string, quantity: number) => Promise<void>;
  remove: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<string | null>;
  removeCoupon: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ loggedIn, children }: { loggedIn: boolean; children: React.ReactNode }) {
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (fn: () => Promise<{ cart: CartSummary }>) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fn();
      setCart(res.cart);
      return true;
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Something went wrong");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!loggedIn) return;
    await run(() => api<{ cart: CartSummary }>("/api/cart"));
  }, [loggedIn, run]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const add = useCallback(
    async (productId: string, quantity = 1, variantId: string | null = null) => {
      if (!loggedIn) {
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
        return false;
      }
      return run(() => api("/api/cart", { method: "POST", json: { productId, variantId, quantity } }));
    },
    [loggedIn, run],
  );

  const setQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      await run(() => api(`/api/cart/items/${itemId}`, { method: "PATCH", json: { quantity } }));
    },
    [run],
  );

  const remove = useCallback(
    async (itemId: string) => {
      await run(() => api(`/api/cart/items/${itemId}`, { method: "DELETE" }));
    },
    [run],
  );

  const applyCoupon = useCallback(async (code: string) => {
    try {
      const res = await api<{ cart: CartSummary }>("/api/cart", { method: "PUT", json: { code } });
      setCart(res.cart);
      return null;
    } catch (err) {
      return err instanceof ApiClientError ? err.message : "Could not apply coupon";
    }
  }, []);

  const removeCoupon = useCallback(async () => {
    await run(() => api("/api/cart", { method: "DELETE" }));
  }, [run]);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      loading,
      error,
      count: cart?.pricing.itemCount ?? 0,
      refresh,
      add,
      setQuantity,
      remove,
      applyCoupon,
      removeCoupon,
    }),
    [cart, loading, error, refresh, add, setQuantity, remove, applyCoupon, removeCoupon],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
