import type { Metadata } from "next";
import { ProductListing } from "@/components/product/ProductListing";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "All products" };

export default function ProductsPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  return <ProductListing basePath="/products" searchParams={searchParams} title="All products" />;
}
