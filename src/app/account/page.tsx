import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getUserProfile } from "@/services/user.service";
import { ProfileForm } from "@/components/account/ProfileForm";
import { AddressList } from "@/components/account/AddressList";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/account");
  const profile = await getUserProfile(session.sub);

  return (
    <div className="container-page max-w-4xl py-8">
      <h1 className="text-2xl font-bold">My account</h1>
      <p className="text-sm text-gray-500">
        Member since {profile.createdAt.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link href="/orders" className="rounded-xl border border-gray-200 bg-white p-4 hover:shadow-md">
          <p className="text-2xl">📦</p>
          <p className="mt-1 font-semibold">Your orders</p>
          <p className="text-xs text-gray-500">Track, cancel or return</p>
        </Link>
        <Link href="/wishlist" className="rounded-xl border border-gray-200 bg-white p-4 hover:shadow-md">
          <p className="text-2xl">♡</p>
          <p className="mt-1 font-semibold">Wishlist</p>
          <p className="text-xs text-gray-500">Items you saved for later</p>
        </Link>
        <Link href="/cart" className="rounded-xl border border-gray-200 bg-white p-4 hover:shadow-md">
          <p className="text-2xl">🛒</p>
          <p className="mt-1 font-semibold">Cart</p>
          <p className="text-xs text-gray-500">Ready to check out</p>
        </Link>
      </div>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <ProfileForm initial={{ name: profile.name, email: profile.email, phone: profile.phone ?? "" }} />
        <AddressList
          addresses={profile.addresses.map((a) => ({
            id: a.id,
            fullName: a.fullName,
            summary: `${a.line1}${a.line2 ? `, ${a.line2}` : ""}, ${a.city}, ${a.state} ${a.postalCode}`,
            phone: a.phone,
            isDefault: a.isDefault,
          }))}
        />
      </div>
    </div>
  );
}
