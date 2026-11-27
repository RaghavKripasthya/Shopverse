"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api-client";
import { Badge } from "@/components/ui/misc";

type AddressView = { id: string; fullName: string; summary: string; phone: string; isDefault: boolean };

export function AddressList({ addresses }: { addresses: AddressView[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function remove(id: string) {
    setBusy(id);
    try {
      await api(`/api/addresses?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="text-lg font-semibold">Saved addresses</h2>
      {addresses.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">You'll be able to save an address during checkout.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {addresses.map((a) => (
            <li key={a.id} className="rounded-lg border border-gray-200 p-3 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-medium">
                  {a.fullName} {a.isDefault && <Badge tone="blue">Default</Badge>}
                </p>
                <button onClick={() => remove(a.id)} disabled={busy === a.id} className="text-xs text-red-600 hover:underline disabled:opacity-50">
                  {busy === a.id ? "Removing…" : "Remove"}
                </button>
              </div>
              <p className="text-gray-600">{a.summary}</p>
              <p className="text-gray-500">📞 {a.phone}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
