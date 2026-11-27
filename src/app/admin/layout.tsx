import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { isStaff } from "@/lib/auth";
import { ADMIN_RESOURCE_GROUPS } from "@/generated/registry";

export const dynamic = "force-dynamic";

const CORE_LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/users", label: "Customers" },
  { href: "/admin/coupons", label: "Coupons" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || !isStaff(session.role)) redirect("/login?next=/admin");

  return (
    <div className="container-page grid gap-6 py-6 lg:grid-cols-[220px_1fr]">
      <aside className="space-y-6 text-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
        <nav>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Store</p>
          {CORE_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="block rounded-md px-3 py-1.5 text-gray-700 hover:bg-gray-100">
              {l.label}
            </Link>
          ))}
        </nav>
        {ADMIN_RESOURCE_GROUPS.map((group) => (
          <nav key={group.name}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">{group.name}</p>
            {group.resources.map((r) => (
              <Link key={r.slug} href={`/admin/${r.slug}`} className="block rounded-md px-3 py-1.5 text-gray-700 hover:bg-gray-100">
                {r.plural}
              </Link>
            ))}
          </nav>
        ))}
      </aside>
      <section className="min-w-0">{children}</section>
    </div>
  );
}
