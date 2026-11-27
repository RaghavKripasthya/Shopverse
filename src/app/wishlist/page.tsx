import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { listWishlist } from "@/services/wishlist.service";
import { ProductGrid } from "@/components/product/ProductCard";
import { EmptyState } from "@/components/ui/misc";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Wishlist" };

export default async function WishlistPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/wishlist");
  const items = await listWishlist(session.sub);
  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-2xl font-bold">My wishlist</h1>
      {items.length === 0 ? (
        <EmptyState title="Your wishlist is empty" message="Tap ♡ on any product to save it here." actionHref="/products" actionLabel="Discover products" />
      ) : (
        <ProductGrid products={items} />
      )}
    </div>
  );
}
