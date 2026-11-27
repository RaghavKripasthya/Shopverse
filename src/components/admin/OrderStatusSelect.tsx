"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/api-client";

const TRANSITIONS: Record<string, string[]> = {
  PENDING: ["PAID", "PROCESSING", "CANCELLED"],
  PAID: ["PROCESSING", "CANCELLED", "REFUNDED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
};

export function OrderStatusSelect({ orderId, status }: { orderId: string; status: string }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const options = [status, ...(TRANSITIONS[status] ?? [])];

  async function change(next: string) {
    if (next === value) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/api/orders/${orderId}`, { method: "PATCH", json: { status: next } });
      setValue(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <select
        value={value}
        disabled={busy || options.length === 1}
        onChange={(e) => change(e.target.value)}
        className="rounded-md border border-gray-300 px-2 py-1 text-xs"
        aria-label="Order status"
      >
        {options.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
