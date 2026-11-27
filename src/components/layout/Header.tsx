"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { SearchBox } from "./SearchBox";
import { api } from "@/lib/api-client";

type HeaderUser = { name: string; role: "CUSTOMER" | "STAFF" | "ADMIN" } | null;

const NAV = [
  { href: "/category/electronics", label: "Electronics" },
  { href: "/category/fashion", label: "Fashion" },
  { href: "/category/home-and-kitchen", label: "Home & Kitchen" },
  { href: "/category/beauty", label: "Beauty" },
  { href: "/category/sports", label: "Sports" },
  { href: "/products?sort=newest", label: "New arrivals" },
  { href: "/deals", label: "Deals" },
];

export function Header({ user }: { user: HeaderUser }) {
  const { count } = useCart();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-4">
        <button
          className="rounded-md p-2 text-gray-700 hover:bg-gray-100 lg:hidden"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          ☰
        </button>
        <Link href="/" className="text-xl font-extrabold tracking-tight text-brand-700">
          Shop<span className="text-gray-900">Verse</span>
        </Link>
        <div className="hidden flex-1 md:block">
          <Suspense>
            <SearchBox />
          </Suspense>
        </div>
        <nav className="ml-auto flex items-center gap-1 text-sm">
          {user ? (
            <>
              {user.role !== "CUSTOMER" && (
                <Link href="/admin" className="rounded-md px-3 py-2 font-medium text-purple-700 hover:bg-purple-50">
                  Admin
                </Link>
              )}
              <Link href="/wishlist" className="rounded-md px-3 py-2 hover:bg-gray-100">
                ♡ <span className="hidden sm:inline">Wishlist</span>
              </Link>
              <Link href="/account" className="rounded-md px-3 py-2 hover:bg-gray-100">
                Hi, {user.name.split(" ")[0]}
              </Link>
              <button onClick={logout} className="hidden rounded-md px-3 py-2 hover:bg-gray-100 sm:block">
                Log out
              </button>
            </>
          ) : (
            <Link href="/login" className="rounded-md px-3 py-2 font-medium hover:bg-gray-100">
              Sign in
            </Link>
          )}
          <Link href="/cart" className="relative rounded-md px-3 py-2 font-medium hover:bg-gray-100" aria-label={`Cart, ${count} items`}>
            🛒 Cart
            {count > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-600 px-1 text-xs text-white">
                {count}
              </span>
            )}
          </Link>
        </nav>
      </div>
      <div className="container-page pb-2 md:hidden">
        <Suspense>
          <SearchBox />
        </Suspense>
      </div>
      <div className={`${menuOpen ? "block" : "hidden"} border-t border-gray-100 lg:block`}>
        <div className="container-page no-scrollbar flex gap-1 overflow-x-auto py-2 text-sm lg:py-0">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-md px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              {n.label}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
