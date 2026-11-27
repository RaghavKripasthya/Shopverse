"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/cn";

const SORTS = [
  { value: "relevance", label: "Relevance" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Customer rating" },
  { value: "newest", label: "Newest first" },
];

const PRICE_BANDS = [
  { label: "Under ₹500", min: undefined, max: 500 },
  { label: "₹500 – ₹1,000", min: 500, max: 1000 },
  { label: "₹1,000 – ₹5,000", min: 1000, max: 5000 },
  { label: "₹5,000 – ₹20,000", min: 5000, max: 20000 },
  { label: "Over ₹20,000", min: 20000, max: undefined },
];

function useQueryUpdater() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  return {
    params,
    update(mutator: (p: URLSearchParams) => void) {
      const next = new URLSearchParams(params.toString());
      mutator(next);
      next.delete("page");
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
  };
}

export function SortSelect() {
  const { params, update } = useQueryUpdater();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-gray-500">Sort by</span>
      <select
        value={params.get("sort") ?? "relevance"}
        onChange={(e) => update((p) => p.set("sort", e.target.value))}
        className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm"
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FiltersPanel({ brands }: { brands: { brand: string; count: number }[] }) {
  const { params, update } = useQueryUpdater();
  const [showAllBrands, setShowAllBrands] = useState(false);
  const selectedBrands = params.getAll("brand");
  const minPrice = params.get("minPrice");
  const maxPrice = params.get("maxPrice");
  const rating = params.get("rating");
  const inStock = params.get("inStock") === "true";

  const visibleBrands = showAllBrands ? brands : brands.slice(0, 8);

  return (
    <aside className="space-y-6 text-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Filters</h2>
        <button
          className="text-xs text-brand-700 hover:underline"
          onClick={() =>
            update((p) => {
              ["brand", "minPrice", "maxPrice", "rating", "inStock"].forEach((k) => p.delete(k));
            })
          }
        >
          Clear all
        </button>
      </div>

      <section>
        <h3 className="mb-2 font-medium text-gray-700">Price</h3>
        <ul className="space-y-1">
          {PRICE_BANDS.map((band) => {
            const active =
              (minPrice ?? undefined) === (band.min?.toString() ?? undefined) &&
              (maxPrice ?? undefined) === (band.max?.toString() ?? undefined);
            return (
              <li key={band.label}>
                <button
                  className={cn("w-full rounded-md px-2 py-1 text-left hover:bg-gray-100", active && "bg-brand-50 font-medium text-brand-700")}
                  onClick={() =>
                    update((p) => {
                      p.delete("minPrice");
                      p.delete("maxPrice");
                      if (!active) {
                        if (band.min != null) p.set("minPrice", String(band.min));
                        if (band.max != null) p.set("maxPrice", String(band.max));
                      }
                    })
                  }
                >
                  {band.label}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {brands.length > 0 && (
        <section>
          <h3 className="mb-2 font-medium text-gray-700">Brand</h3>
          <ul className="space-y-1">
            {visibleBrands.map((b) => {
              const checked = selectedBrands.includes(b.brand);
              return (
                <li key={b.brand}>
                  <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 hover:bg-gray-100">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        update((p) => {
                          const current = p.getAll("brand").filter((x) => x !== b.brand);
                          p.delete("brand");
                          (checked ? current : [...current, b.brand]).forEach((x) => p.append("brand", x));
                        })
                      }
                      className="rounded border-gray-300 text-brand-600"
                    />
                    <span className="flex-1">{b.brand}</span>
                    <span className="text-xs text-gray-400">{b.count}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {brands.length > 8 && (
            <button className="mt-1 text-xs text-brand-700 hover:underline" onClick={() => setShowAllBrands((s) => !s)}>
              {showAllBrands ? "Show fewer" : `Show all ${brands.length}`}
            </button>
          )}
        </section>
      )}

      <section>
        <h3 className="mb-2 font-medium text-gray-700">Customer rating</h3>
        {[4, 3, 2].map((r) => (
          <button
            key={r}
            className={cn("block w-full rounded-md px-2 py-1 text-left hover:bg-gray-100", rating === String(r) && "bg-brand-50 font-medium text-brand-700")}
            onClick={() => update((p) => (rating === String(r) ? p.delete("rating") : p.set("rating", String(r))))}
          >
            {r}★ & above
          </button>
        ))}
      </section>

      <section>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={inStock}
            onChange={() => update((p) => (inStock ? p.delete("inStock") : p.set("inStock", "true")))}
            className="rounded border-gray-300 text-brand-600"
          />
          Only show items in stock
        </label>
      </section>
    </aside>
  );
}
