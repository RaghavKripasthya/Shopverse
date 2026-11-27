"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { api, ApiClientError } from "@/lib/api-client";

export function CouponForm() {
  const router = useRouter();
  const [form, setForm] = useState({ code: "", type: "PERCENT", value: "10", minOrder: "0", maxDiscount: "", usageLimit: "", expiresAt: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(null);
    try {
      await api("/api/admin/coupons", {
        method: "POST",
        json: {
          code: form.code,
          type: form.type,
          value: form.type === "FIXED" ? Math.round(Number(form.value) * 100) : Number(form.value),
          minOrderCents: Math.round(Number(form.minOrder || 0) * 100),
          maxDiscountCents: form.maxDiscount ? Math.round(Number(form.maxDiscount) * 100) : null,
          usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
          expiresAt: form.expiresAt || null,
        },
      });
      setForm((f) => ({ ...f, code: "" }));
      setMessage("Coupon created");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.fieldErrors());
        setMessage(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-xl border border-gray-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
      <Input label="Code" value={form.code} onChange={set("code")} error={errors.code} placeholder="WELCOME10" required />
      <Select label="Type" value={form.type} onChange={set("type")}>
        <option value="PERCENT">Percent off</option>
        <option value="FIXED">Fixed amount (₹)</option>
        <option value="FREE_SHIPPING">Free shipping</option>
      </Select>
      <Input label={form.type === "PERCENT" ? "Percent" : "Amount (₹)"} type="number" value={form.value} onChange={set("value")} error={errors.value} disabled={form.type === "FREE_SHIPPING"} />
      <Input label="Minimum order (₹)" type="number" value={form.minOrder} onChange={set("minOrder")} />
      <Input label="Max discount (₹)" type="number" value={form.maxDiscount} onChange={set("maxDiscount")} disabled={form.type !== "PERCENT"} />
      <Input label="Usage limit" type="number" value={form.usageLimit} onChange={set("usageLimit")} />
      <Input label="Expires on" type="date" value={form.expiresAt} onChange={set("expiresAt")} error={errors.expiresAt} />
      <div className="flex items-end">
        <Button type="submit" loading={saving} fullWidth>
          Create coupon
        </Button>
      </div>
      {message && <p className="text-sm text-gray-600 sm:col-span-2 lg:col-span-4">{message}</p>}
    </form>
  );
}
