"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { api, ApiClientError } from "@/lib/api-client";
import { useCart } from "@/components/cart/CartProvider";
import { INDIAN_STATES } from "@/lib/geo";
import { cn } from "@/lib/cn";

type Address = {
  id?: string;
  fullName: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault?: boolean;
};

const EMPTY: Address = { fullName: "", line1: "", line2: "", city: "", state: "", postalCode: "", country: "IN", phone: "" };

const METHODS = [
  { id: "upi", label: "UPI", hint: "Google Pay, PhonePe, Paytm" },
  { id: "card", label: "Credit / Debit card", hint: "Visa, Mastercard, RuPay" },
  { id: "netbanking", label: "Net banking", hint: "All major banks" },
  { id: "cod", label: "Cash on delivery", hint: "Pay when you receive" },
] as const;

export function CheckoutForm({ savedAddresses, totalLabel }: { savedAddresses: Address[]; totalLabel: string }) {
  const router = useRouter();
  const { refresh } = useCart();
  const defaultAddr = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];
  const [selectedId, setSelectedId] = useState<string | "new">(defaultAddr?.id ?? "new");
  const [address, setAddress] = useState<Address>(defaultAddr ?? EMPTY);
  const [saveAddress, setSaveAddress] = useState(true);
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("upi");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);

  function pick(id: string | "new") {
    setSelectedId(id);
    setAddress(id === "new" ? EMPTY : savedAddresses.find((a) => a.id === id) ?? EMPTY);
    setErrors({});
  }

  function field<K extends keyof Address>(key: K) {
    return {
      value: address[key] as string,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        setAddress((a) => ({ ...a, [key]: e.target.value })),
      error: errors[key as string],
      disabled: selectedId !== "new",
    };
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setPlacing(true);
    setErrors({});
    setFormError(null);
    const { id: _id, isDefault: _d, ...payload } = address;
    try {
      if (selectedId === "new" && saveAddress) {
        await api("/api/addresses", { method: "POST", json: payload }).catch(() => undefined);
      }
      const res = await api<{ orderId: string; number: string; redirectUrl: string | null }>("/api/checkout", {
        method: "POST",
        json: { address: payload, paymentMethod: method },
      });
      await refresh();
      if (res.redirectUrl) window.location.href = res.redirectUrl;
      else router.push(`/orders/${res.orderId}?placed=1`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        const d = err.details as { fieldErrors?: Record<string, string[]> } | undefined;
        // Nested address errors come back as "address" – re-validate client side for field hints
        if (d?.fieldErrors?.address) setFormError("Please check your delivery address details.");
        else setFormError(err.message);
      } else {
        setFormError("Could not place your order. Please try again.");
      }
    } finally {
      setPlacing(false);
    }
  }

  return (
    <form onSubmit={placeOrder} className="space-y-6">
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 text-lg font-semibold">1. Delivery address</h2>
        {savedAddresses.length > 0 && (
          <div className="mb-4 grid gap-2 sm:grid-cols-2">
            {savedAddresses.map((a) => (
              <button
                type="button"
                key={a.id}
                onClick={() => pick(a.id!)}
                className={cn(
                  "rounded-lg border p-3 text-left text-sm",
                  selectedId === a.id ? "border-brand-600 bg-brand-50" : "border-gray-200 hover:border-gray-300",
                )}
              >
                <p className="font-medium">{a.fullName}</p>
                <p className="text-gray-600">
                  {a.line1}, {a.city}, {a.state} {a.postalCode}
                </p>
              </button>
            ))}
            <button
              type="button"
              onClick={() => pick("new")}
              className={cn(
                "rounded-lg border border-dashed p-3 text-left text-sm",
                selectedId === "new" ? "border-brand-600 bg-brand-50" : "border-gray-300",
              )}
            >
              + Use a new address
            </button>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" {...field("fullName")} required />
          <Input label="Mobile number" inputMode="tel" {...field("phone")} required />
          <div className="sm:col-span-2">
            <Input label="Address line 1" {...field("line1")} required />
          </div>
          <div className="sm:col-span-2">
            <Input label="Address line 2 (optional)" {...field("line2")} />
          </div>
          <Input label="City" {...field("city")} required />
          <Select label="State" {...field("state")} required>
            <option value="">Select state</option>
            {INDIAN_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Input label="PIN code" inputMode="numeric" maxLength={6} {...field("postalCode")} required />
        </div>
        {selectedId === "new" && (
          <label className="mt-4 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
            Save this address for next time
          </label>
        )}
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 text-lg font-semibold">2. Payment method</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {METHODS.map((m) => (
            <label
              key={m.id}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm",
                method === m.id ? "border-brand-600 bg-brand-50" : "border-gray-200",
              )}
            >
              <input type="radio" name="method" checked={method === m.id} onChange={() => setMethod(m.id)} className="mt-1" />
              <span>
                <span className="block font-medium">{m.label}</span>
                <span className="text-gray-500">{m.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      {formError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{formError}</p>}

      <Button type="submit" size="lg" fullWidth loading={placing}>
        Place order · {totalLabel}
      </Button>
      <p className="text-center text-xs text-gray-500">
        By placing your order you agree to ShopVerse's terms of sale and privacy policy.
      </p>
    </form>
  );
}
