import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductListing } from "@/components/product/ProductListing";
import { getCategoryBySlug } from "@/services/product.service";
import { NotFoundError } from "@/lib/errors";

export const dynamic = "force-dynamic";

type Props = { params: { slug: string }; searchParams: Record<string, string | string[] | undefined> };

async function load(slug: string) {
  try {
    return await getCategoryBySlug(slug);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await load(params.slug);
  return { title: category.name, description: category.description ?? undefined };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const category = await load(params.slug);
  return (
    <>
      <div className="container-page pt-6 text-sm text-gray-500">
        <Link href="/" className="hover:underline">
          Home
        </Link>
        {category.parent && (
          <>
            {" / "}
            <Link href={`/category/${category.parent.slug}`} className="hover:underline">
              {category.parent.name}
            </Link>
          </>
        )}
        {" / "}
        <span className="text-gray-900">{category.name}</span>
      </div>
      {category.children.length > 0 && (
        <div className="container-page no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {category.children.map((c) => (
            <Link
              key={c.id}
              href={`/category/${c.slug}`}
              className="whitespace-nowrap rounded-full border border-gray-300 bg-white px-3 py-1 text-sm hover:border-brand-400 hover:text-brand-700"
            >
              {c.name}
            </Link>
          ))}
        </div>
      )}
      <ProductListing
        basePath={`/category/${category.slug}`}
        searchParams={searchParams}
        fixed={{ category: category.slug }}
        title={category.name}
        subtitle={category.description ?? undefined}
      />
    </>
  );
}
