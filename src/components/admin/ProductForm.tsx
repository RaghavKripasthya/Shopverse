"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { api, ApiClientError } from "@/lib/api-client";

export type ProductFormValues = {
  name: string;
  brand: string;
  sku: string;
  description: string;
  price: number;
  mrp: number;
  stock: number;
  categoryId: string;
  tags: string;
  isActive: boolean;
  isFeatured: boolean;
  images: string;
  specs: string;
};

const EMPTY: ProductFormValues = {
  name: "",
  brand: "",
  sku: "",
  description: "",
  price: 0,
  mrp: 0,
  stock: 0,
  categoryId: "",
  tags: "",
  isActive: true,
  isFeatured: false,
  images: "",
  specs: "",
};

export function toPayload(v: ProductFormValues) {
  return {
    name: v.name,
    brand: v.brand,
    sku: v.sku.toUpperCase(),
    description: v.description,
    priceCents: Math.round(Number(v.price) * 100),
    mrpCents: Math.round(Number(v.mrp) * 100),
    stock: Number(v.stock),
    categoryId: v.categoryId,
    tags: v.tags.split(",").map((t) => t.trim()).filter(Boolean),
    isActive: v.isActive,
    isFeatured: v.isFeatured,
    images: v.images
      .split("\n")
      .map((u) => u.trim())
      .filter(Boolean)
      .map((url) => ({ url, alt: v.name })),
    specs: v.specs
      .split("\n")
      .map((line) => line.split(":"))
      .filter((parts) => parts.length >= 2 && parts[0].trim())
      .map(([key, ...rest]) => ({ key: key.trim(), value: rest.join(":").trim() })),
  };
}

export function ProductForm({
  categories,
  productId,
  initial = EMPTY,
}: {
  categories: { id: string; name: string }[];
  productId?: string;
  initial?: ProductFormValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set =
    <K extends keyof ProductFormValues>(key: K) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const target = e.target as HTMLInputElement;
      const value = target.type === "checkbox" ? target.checked : target.value;
      setValues((v) => ({ ...v, [key]: value }));
    };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(null);
    try {
      const payload = toPayload(values);
      if (productId) await api(`/api/products/${productId}`, { method: "PUT", json: payload });
      else await api("/api/products", { method: "POST", json: payload });
      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        const fe = err.fieldErrors();
        // Map cents fields back onto the visible inputs
        if (fe.priceCents) fe.price = fe.priceCents;
        if (fe.mrpCents) fe.mrp = fe.mrpCents;
        setErrors(fe);
        setMessage(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  async function archive() {
    if (!productId) return;
    await api(`/api/products/${productId}`, { method: "DELETE" });
    router.push("/admin/products");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <Input label="Name" value={values.name} onChange={set("name")} error={errors.name} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Brand" value={values.brand} onChange={set("brand")} error={errors.brand} required />
          <Input label="SKU" value={values.sku} onChange={set("sku")} error={errors.sku} required />
        </div>
        <Textarea label="Description" value={values.description} onChange={set("description")} error={errors.description} rows={6} required />
        <Textarea label="Image URLs (one per line)" value={values.images} onChange={set("images")} error={errors.images} rows={3} />
        <Textarea
          label="Specifications (Key: Value per line)"
          value={values.specs}
          onChange={set("specs")}
          error={errors.specs}
          rows={5}
          placeholder={"Material: Cotton\nWarranty: 1 year"}
        />
      </div>
      <div className="space-y-4">
        <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
          <Input label="Selling price (₹)" type="number" min={0} step="0.01" value={values.price} onChange={set("price")} error={errors.price} />
          <Input label="MRP (₹)" type="number" min={0} step="0.01" value={values.mrp} onChange={set("mrp")} error={errors.mrp} />
          <Input label="Stock" type="number" min={0} value={values.stock} onChange={set("stock")} error={errors.stock} />
          <Select label="Category" value={values.categoryId} onChange={set("categoryId")} error={errors.categoryId} required>
            <option value="">Select…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Input label="Tags (comma separated)" value={values.tags} onChange={set("tags")} error={errors.tags} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={values.isActive} onChange={set("isActive")} /> Active (visible in store)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={values.isFeatured} onChange={set("isFeatured")} /> Featured on home page
          </label>
        </div>
        {message && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{message}</p>}
        <Button type="submit" fullWidth loading={saving}>
          {productId ? "Save changes" : "Create product"}
        </Button>
        {productId && (
          <Button type="button" variant="outline" fullWidth onClick={archive}>
            Archive product
          </Button>
        )}
      </div>
    </form>
  );
}
