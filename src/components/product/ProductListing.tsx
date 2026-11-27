import { Suspense } from "react";
import { productQuerySchema } from "@/lib/validators";
import { getBrandFacets, listProducts } from "@/services/product.service";
import { FiltersPanel, SortSelect } from "./Filters";
import { ProductGrid } from "./ProductCard";
import { EmptyState, Pagination } from "@/components/ui/misc";

type SearchParams = Record<string, string | string[] | undefined>;

function toQueryString(params: SearchParams, overrides: Record<string, string>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) v.forEach((x) => qs.append(k, x));
    else qs.set(k, v);
  }
  for (const [k, v] of Object.entries(overrides)) qs.set(k, v);
  return qs.toString();
}

/** Shared server component used by /products, /category/[slug] and /search. */
export async function ProductListing({
  basePath,
  searchParams,
  fixed = {},
  title,
  subtitle,
}: {
  basePath: string;
  searchParams: SearchParams;
  fixed?: { category?: string; q?: string };
  title: string;
  subtitle?: string;
}) {
  const parsed = productQuerySchema.safeParse({ ...searchParams, ...fixed });
  const query = parsed.success ? parsed.data : productQuerySchema.parse(fixed);
  const [result, brands] = await Promise.all([listProducts(query), getBrandFacets(query)]);

  return (
    <div className="container-page py-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-gray-500">
            {subtitle ? `${subtitle} · ` : ""}
            {result.total.toLocaleString("en-IN")} products
          </p>
        </div>
        <Suspense>
          <SortSelect />
        </Suspense>
      </div>
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <div className="hidden lg:block">
          <Suspense>
            <FiltersPanel brands={brands} />
          </Suspense>
        </div>
        <div>
          {result.items.length === 0 ? (
            <EmptyState
              title="No products match your filters"
              message="Try removing a filter or searching for something else."
              actionHref={basePath}
              actionLabel="Clear filters"
            />
          ) : (
            <ProductGrid products={result.items} />
          )}
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            hrefFor={(p) => `${basePath}?${toQueryString(searchParams, { page: String(p) })}`}
          />
        </div>
      </div>
    </div>
  );
}
