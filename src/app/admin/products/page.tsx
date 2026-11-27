import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { Badge, Pagination } from "@/components/ui/misc";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({ searchParams }: { searchParams: { page?: string; q?: string } }) {
  const page = Math.max(Number(searchParams.page) || 1, 1);
  const pageSize = 25;
  const q = searchParams.q?.trim();
  const where: Prisma.ProductWhereInput = q
    ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }, { brand: { contains: q, mode: "insensitive" } }] }
    : {};
  const [items, total] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { category: { select: { name: true } } },
    }),
    db.product.count({ where }),
  ]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Products</h1>
        <div className="flex gap-2">
          <form className="flex gap-2">
            <input name="q" defaultValue={q} placeholder="Search name, SKU, brand" className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </form>
          <Link href="/admin/products/new" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            + New product
          </Link>
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-2">
                  <Link href={`/admin/products/${p.id}`} className="font-medium hover:text-brand-700">
                    {p.name}
                  </Link>
                  <p className="text-xs text-gray-500">{p.brand}</p>
                </td>
                <td className="px-4 py-2 font-mono text-xs">{p.sku}</td>
                <td className="px-4 py-2">{p.category.name}</td>
                <td className="px-4 py-2 text-right">{formatMoney(p.priceCents)}</td>
                <td className={`px-4 py-2 text-right ${p.stock <= 5 ? "font-semibold text-orange-600" : ""}`}>{p.stock}</td>
                <td className="px-4 py-2">{p.isActive ? <Badge tone="green">Active</Badge> : <Badge>Archived</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-gray-500">{total.toLocaleString("en-IN")} products</p>
      <Pagination
        page={page}
        totalPages={Math.max(Math.ceil(total / pageSize), 1)}
        hrefFor={(p) => `/admin/products?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
      />
    </div>
  );
}
