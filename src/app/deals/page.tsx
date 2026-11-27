import type { Metadata } from "next";
import { getDeals } from "@/services/product.service";
import { ProductGrid } from "@/components/product/ProductCard";
import { EmptyState } from "@/components/ui/misc";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Today's deals" };

export default async function DealsPage() {
  const deals = await getDeals(48);
  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold">Today's deals</h1>
      <p className="mb-6 text-sm text-gray-500">The biggest discounts across the store, updated every few minutes.</p>
      {deals.length ? <ProductGrid products={deals} /> : <EmptyState title="No deals right now" message="Check back soon." />}
    </div>
  );
}
