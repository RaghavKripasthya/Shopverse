"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { api, ApiClientError } from "@/lib/api-client";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setLoading(true);
    setError(null);
    try {
      await api(`/api/orders/${orderId}`, { method: "POST", json: { action: "cancel" } });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not cancel the order");
    } finally {
      setLoading(false);
      setConfirming(false);
    }
  }

  if (!confirming) {
    return (
      <Button variant="outline" fullWidth onClick={() => setConfirming(true)}>
        Cancel order
      </Button>
    );
  }
  return (
    <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-3">
      <p className="text-sm text-red-800">Cancel this order? Any payment will be refunded within 5–7 days.</p>
      <div className="flex gap-2">
        <Button variant="danger" size="sm" onClick={cancel} loading={loading}>
          Yes, cancel
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
          Keep order
        </Button>
      </div>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
