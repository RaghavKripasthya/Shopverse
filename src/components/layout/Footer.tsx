import Link from "next/link";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: "/category/electronics", label: "Electronics" },
      { href: "/category/fashion", label: "Fashion" },
      { href: "/category/home-and-kitchen", label: "Home & Kitchen" },
      { href: "/deals", label: "Today's deals" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/orders", label: "Track your order" },
      { href: "/help/shipping", label: "Shipping" },
      { href: "/help/returns", label: "Returns & refunds" },
      { href: "/help/contact", label: "Contact us" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/account", label: "My account" },
      { href: "/wishlist", label: "Wishlist" },
      { href: "/register", label: "Create account" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-16 border-t border-gray-200 bg-white">
      <div className="container-page grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-lg font-extrabold text-brand-700">
            Shop<span className="text-gray-900">Verse</span>
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Everything you love, delivered fast. Free shipping on orders above ₹999.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="text-sm font-semibold text-gray-900">{col.title}</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-gray-600 hover:text-brand-700">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-gray-100 py-4 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} ShopVerse. All rights reserved.
      </div>
    </footer>
  );
}
