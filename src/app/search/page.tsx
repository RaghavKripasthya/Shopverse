import type { Metadata } from "next";
import { ProductListing } from "@/components/product/ProductListing";

export const dynamic = "force-dynamic";

type Props = { searchParams: Record<string, string | string[] | undefined> };

export function generateMetadata({ searchParams }: Props): Metadata {
  const q = typeof searchParams.q === "string" ? searchParams.q : "";
  return { title: q ? `Results for "${q}"` : "Search" };
}

export default function SearchPage({ searchParams }: Props) {
  const q = typeof searchParams.q === "string" ? searchParams.q.slice(0, 100) : "";
  return (
    <ProductListing
      basePath="/search"
      searchParams={searchParams}
      fixed={{ q }}
      title={q ? `Results for "${q}"` : "Search"}
    />
  );
}
