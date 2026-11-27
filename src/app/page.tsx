import Link from "next/link";
import { getDeals, getFeaturedProducts, listCategories } from "@/services/product.service";
import { ProductGrid } from "@/components/product/ProductCard";

export const dynamic = "force-dynamic";

const PERKS = [
  { icon: "🚚", title: "Free delivery", text: "On orders above ₹999" },
  { icon: "↩️", title: "Easy returns", text: "7-day no-questions return" },
  { icon: "🔒", title: "Secure payments", text: "UPI, cards, netbanking, COD" },
  { icon: "⭐", title: "Genuine products", text: "Sourced from brands directly" },
];

export default async function HomePage() {
  const [categories, featured, deals] = await Promise.all([listCategories(), getFeaturedProducts(8), getDeals(8)]);

  return (
    <div>
      <section className="bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-600 text-white">
        <div className="container-page grid items-center gap-8 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              Winter Sale · Up to 70% off
            </p>
            <h1 className="text-4xl font-extrabold leading-tight md:text-5xl">Everything you love, delivered to your door.</h1>
            <p className="mt-4 max-w-lg text-brand-100">
              Shop thousands of products across electronics, fashion, home, beauty and sports — with fast delivery across India.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/deals" className="rounded-lg bg-white px-5 py-3 font-semibold text-brand-700 hover:bg-brand-50">
                Shop deals
              </Link>
              <Link href="/products" className="rounded-lg border border-white/40 px-5 py-3 font-semibold hover:bg-white/10">
                Browse all
              </Link>
            </div>
          </div>
          <div className="hidden grid-cols-2 gap-3 md:grid">
            {categories.slice(0, 4).map((c) => (
              <Link key={c.id} href={`/category/${c.slug}`} className="rounded-2xl bg-white/10 p-6 backdrop-blur transition hover:bg-white/20">
                <p className="text-lg font-semibold">{c.name}</p>
                <p className="mt-1 text-sm text-brand-100">{c.children.length} collections →</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-gray-200 bg-white">
        <div className="container-page grid grid-cols-2 gap-4 py-6 md:grid-cols-4">
          {PERKS.map((p) => (
            <div key={p.title} className="flex items-center gap-3">
              <span className="text-2xl" aria-hidden="true">
                {p.icon}
              </span>
              <div>
                <p className="text-sm font-semibold">{p.title}</p>
                <p className="text-xs text-gray-500">{p.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-10">
        <h2 className="mb-4 text-xl font-bold">Shop by category</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/category/${c.slug}`}
              className="rounded-xl border border-gray-200 bg-white p-4 text-center text-sm font-medium transition hover:border-brand-300 hover:shadow-sm"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      {deals.length > 0 && (
        <section className="container-page py-6">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-bold">Today's best deals</h2>
            <Link href="/deals" className="text-sm font-medium text-brand-700 hover:underline">
              See all →
            </Link>
          </div>
          <ProductGrid products={deals} />
        </section>
      )}

      {featured.length > 0 && (
        <section className="container-page py-6">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-bold">Featured picks</h2>
            <Link href="/products" className="text-sm font-medium text-brand-700 hover:underline">
              See all →
            </Link>
          </div>
          <ProductGrid products={featured} />
        </section>
      )}
    </div>
  );
}
