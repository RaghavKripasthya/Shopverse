import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug, getRelatedProducts } from "@/services/product.service";
import { ratingDistribution } from "@/services/review.service";
import { NotFoundError } from "@/lib/errors";
import { discountPercent, formatMoney } from "@/lib/money";
import { Stars, Badge } from "@/components/ui/misc";
import { ProductGrid } from "@/components/product/ProductCard";
import { ProductGallery } from "@/components/product/ProductGallery";
import { PurchasePanel } from "@/components/product/PurchasePanel";
import { ReviewForm } from "@/components/product/ReviewForm";
import { getSession } from "@/lib/session";
import { storeConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

type Props = { params: { slug: string } };

async function load(slug: string) {
  try {
    return await getProductBySlug(slug);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load(params.slug);
  return {
    title: `${p.brand} ${p.name}`,
    description: p.description.slice(0, 160),
    openGraph: { images: p.images[0] ? [p.images[0].url] : [] },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await load(params.slug);
  const [related, dist, session] = await Promise.all([
    getRelatedProducts(product.id, product.categoryId),
    ratingDistribution(product.id),
    getSession(),
  ]);
  const off = discountPercent(product.priceCents, product.mrpCents);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    brand: { "@type": "Brand", name: product.brand },
    sku: product.sku,
    image: product.images.map((i) => i.url),
    description: product.description,
    offers: {
      "@type": "Offer",
      priceCurrency: storeConfig.currency,
      price: (product.priceCents / 100).toFixed(2),
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    ...(product.ratingCount > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.ratingAvg, reviewCount: product.ratingCount } }
      : {}),
  };

  return (
    <div className="container-page py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="mb-4 text-sm text-gray-500" aria-label="Breadcrumb">
        <Link href="/" className="hover:underline">
          Home
        </Link>
        {product.category.parent && (
          <>
            {" / "}
            <Link href={`/category/${product.category.parent.slug}`} className="hover:underline">
              {product.category.parent.name}
            </Link>
          </>
        )}
        {" / "}
        <Link href={`/category/${product.category.slug}`} className="hover:underline">
          {product.category.name}
        </Link>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <ProductGallery images={product.images} name={product.name} />

        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">{product.brand}</p>
          <h1 className="mt-1 text-2xl font-bold md:text-3xl">{product.name}</h1>
          {product.ratingCount > 0 && (
            <a href="#reviews" className="mt-2 flex items-center gap-2 text-sm text-gray-600">
              <Stars value={product.ratingAvg} size="md" />
              <span>
                {product.ratingAvg.toFixed(1)} · {product.ratingCount.toLocaleString("en-IN")} ratings
              </span>
            </a>
          )}

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold">{formatMoney(product.priceCents)}</span>
            {off > 0 && (
              <>
                <span className="text-gray-400 line-through">{formatMoney(product.mrpCents)}</span>
                <Badge tone="green">{off}% off</Badge>
              </>
            )}
          </div>
          <p className="text-xs text-gray-500">Inclusive of all taxes · SKU {product.sku}</p>

          <PurchasePanel
            productId={product.id}
            stock={product.stock}
            loggedIn={!!session}
            variants={product.variants.map((v) => ({ id: v.id, label: v.label, priceCents: v.priceCents, stock: v.stock }))}
          />

          <div className="mt-6 rounded-xl bg-gray-100 p-4 text-sm text-gray-700">
            <p>🚚 Free delivery on orders above {formatMoney(storeConfig.freeShippingThresholdCents)}</p>
            <p className="mt-1">↩️ 7-day easy returns · 🔒 Secure payment</p>
          </div>

          <section className="mt-8">
            <h2 className="text-lg font-semibold">About this item</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-700">{product.description}</p>
          </section>

          {product.specs.length > 0 && (
            <section className="mt-6">
              <h2 className="text-lg font-semibold">Specifications</h2>
              <dl className="mt-2 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white text-sm">
                {product.specs.map((s) => (
                  <div key={s.id} className="grid grid-cols-3 gap-4 px-4 py-2">
                    <dt className="text-gray-500">{s.key}</dt>
                    <dd className="col-span-2">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>

      <section id="reviews" className="mt-12 grid gap-8 lg:grid-cols-[280px_1fr]">
        <div>
          <h2 className="text-lg font-semibold">Customer reviews</h2>
          <div className="mt-2 flex items-center gap-2">
            <Stars value={product.ratingAvg} size="md" />
            <span className="text-sm text-gray-600">{product.ratingAvg.toFixed(1)} out of 5</span>
          </div>
          <div className="mt-4 space-y-1">
            {([5, 4, 3, 2, 1] as const).map((r) => {
              const total = Object.values(dist).reduce((a, b) => a + b, 0) || 1;
              const pct = Math.round((dist[r] / total) * 100);
              return (
                <div key={r} className="flex items-center gap-2 text-xs">
                  <span className="w-6">{r}★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded bg-gray-200">
                    <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-8 text-right text-gray-500">{pct}%</span>
                </div>
              );
            })}
          </div>
          {session && <ReviewForm productId={product.id} />}
        </div>
        <div className="space-y-4">
          {product.reviews.length === 0 ? (
            <p className="text-sm text-gray-500">No reviews yet. Bought this item? Be the first to review it.</p>
          ) : (
            product.reviews.map((r) => (
              <article key={r.id} className="rounded-xl border border-gray-200 bg-white p-4">
                <div className="flex items-center gap-2">
                  <Stars value={r.rating} />
                  <h3 className="font-semibold">{r.title}</h3>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  {r.user.name} · {r.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium" })} · Verified purchase
                </p>
                <p className="mt-2 text-sm text-gray-700">{r.body}</p>
              </article>
            ))
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-lg font-semibold">You may also like</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
