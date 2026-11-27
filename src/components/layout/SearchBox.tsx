"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";
import { formatMoney } from "@/lib/money";
import { useDebounce } from "@/hooks/useDebounce";

type Suggestion = {
  products: { slug: string; name: string; brand: string; priceCents: number }[];
  categories: { slug: string; name: string }[];
};

export function SearchBox() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion | null>(null);
  const debounced = useDebounce(q, 250);
  const boxRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let cancelled = false;
    if (debounced.trim().length < 2) {
      setSuggestions(null);
      return;
    }
    api<Suggestion>(`/api/search/suggest?q=${encodeURIComponent(debounced.trim())}`)
      .then((s) => !cancelled && setSuggestions(s))
      .catch(() => !cancelled && setSuggestions(null));
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  }

  const hasResults = !!suggestions && (suggestions.products.length > 0 || suggestions.categories.length > 0);

  return (
    <form ref={boxRef} onSubmit={submit} role="search" className="relative w-full max-w-xl">
      <input
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search for products, brands and more"
        aria-label="Search products"
        className="h-10 w-full rounded-lg border border-gray-300 bg-gray-50 pl-4 pr-20 text-sm focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-200"
      />
      <button type="submit" className="absolute right-1 top-1 h-8 rounded-md bg-brand-600 px-3 text-sm font-medium text-white hover:bg-brand-700">
        Search
      </button>
      {open && hasResults && (
        <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
          {suggestions!.categories.map((c) => (
            <Link
              key={c.slug}
              href={`/category/${c.slug}`}
              onClick={() => setOpen(false)}
              className="block px-4 py-2 text-sm text-brand-700 hover:bg-gray-50"
            >
              in {c.name}
            </Link>
          ))}
          {suggestions!.products.map((p) => (
            <Link
              key={p.slug}
              href={`/products/${p.slug}`}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between gap-4 px-4 py-2 text-sm hover:bg-gray-50"
            >
              <span className="truncate">
                <span className="text-gray-500">{p.brand}</span> {p.name}
              </span>
              <span className="shrink-0 font-medium">{formatMoney(p.priceCents)}</span>
            </Link>
          ))}
        </div>
      )}
    </form>
  );
}
