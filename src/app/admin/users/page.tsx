import { listUsers } from "@/services/user.service";
import { Badge, Pagination } from "@/components/ui/misc";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({ searchParams }: { searchParams: { page?: string; q?: string } }) {
  const page = Math.max(Number(searchParams.page) || 1, 1);
  const q = searchParams.q?.trim() || undefined;
  const users = await listUsers(page, 25, q);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Customers</h1>
        <form>
          <input name="q" defaultValue={q} placeholder="Search name or email" className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </form>
      </div>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3 text-right">Orders</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.items.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-2 font-medium">{u.name}</td>
                <td className="px-4 py-2">{u.email}</td>
                <td className="px-4 py-2">
                  <Badge tone={u.role === "ADMIN" ? "purple" : u.role === "STAFF" ? "blue" : "gray"}>{u.role}</Badge>
                </td>
                <td className="px-4 py-2 text-right">{u._count.orders}</td>
                <td className="px-4 py-2 text-gray-600">{u.createdAt.toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={users.page} totalPages={users.totalPages} hrefFor={(p) => `/admin/users?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`} />
    </div>
  );
}
