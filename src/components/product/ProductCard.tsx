import Link from "next/link";
import Image from "next/image";
import { discountPercent, formatMoney } from "@/lib/money";
import { Stars } from "@/components/ui/misc";
import type { ProductCard as ProductCardData } from "@/services/product.service";
import { AddToCartButton } from "./AddToCartButton";

export function ProductCard({ product }: { product: ProductCardData }) {
  const image = product.images[0];
  const off = discountPercent(product.priceCents, product.mrpCents);
  const outOfStock = product.stock <= 0;

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:shadow-md">
      <Link href={`/products/${product.slug}`} className="relative block aspect-square bg-gray-100">
        {image ? (
          <Image
            src={image.url}
            alt={image.alt || product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-4xl text-gray-300">🛍️</div>
        )}
        {off >= 5 && (
          <span className="absolute left-2 top-2 rounded-md bg-green-600 px-2 py-0.5 text-xs font-semibold text-white">
            {off}% off
          </span>
        )}
        {outOfStock && (
          <span className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-center text-xs font-medium text-white">
            Out of stock
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{product.brand}</p>
        <Link href={`/products/${product.slug}`} className="line-clamp-2 text-sm font-medium text-gray-900 hover:text-brand-700">
          {product.name}
        </Link>
        {product.ratingCount > 0 && (
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Stars value={product.ratingAvg} />
            <span>({product.ratingCount.toLocaleString("en-IN")})</span>
          </div>
        )}
        <div className="mt-auto flex items-baseline gap-2 pt-2">
          <span className="text-base font-bold">{formatMoney(product.priceCents)}</span>
          {off > 0 && <span className="text-xs text-gray-400 line-through">{formatMoney(product.mrpCents)}</span>}
        </div>
        <AddToCartButton productId={product.id} disabled={outOfStock} size="sm" />
      </div>
    </div>
  );
}

export function ProductGrid({ products }: { products: ProductCardData[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
