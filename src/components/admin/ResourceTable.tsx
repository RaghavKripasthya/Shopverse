import Link from "next/link";
import { formatCell, type FieldDef, type ListResult } from "@/lib/resource-kit";
import { Pagination } from "@/components/ui/misc";

/** Generic list view used by every generated admin resource page. */
export function ResourceTable({
  slug,
  plural,
  singular,
  description,
  fields,
  result,
  q,
}: {
  slug: string;
  plural: string;
  singular: string;
  description: string;
  fields: readonly FieldDef[];
  result: ListResult<Record<string, unknown> & { id: string }>;
  q?: string;
}) {
  const columns = fields.filter((f) => f.listed);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{plural}</h1>
          <p className="text-sm text-gray-500">{description}</p>
        </div>
        <div className="flex gap-2">
          <form>
            <input name="q" defaultValue={q} placeholder={`Search ${plural.toLowerCase()}`} className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </form>
          <Link href={`/admin/${slug}/new`} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            + New {singular.toLowerCase()}
          </Link>
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              {columns.map((c) => (
                <th key={c.name} className="px-4 py-3">
                  {c.label}
                </th>
              ))}
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {result.items.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="px-4 py-10 text-center text-gray-500">
                  No {plural.toLowerCase()} yet.
                </td>
              </tr>
            )}
            {result.items.map((row) => (
              <tr key={row.id} className="hover:bg-gray-50">
                {columns.map((c) => (
                  <td key={c.name} className="px-4 py-2">
                    {formatCell(c, row[c.name])}
                  </td>
                ))}
                <td className="px-4 py-2 text-right">
                  <Link href={`/admin/${slug}/${row.id}`} className="text-brand-700 hover:underline">
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-gray-500">{result.total.toLocaleString("en-IN")} total</p>
      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        hrefFor={(p) => `/admin/${slug}?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
      />
    </div>
  );
}
