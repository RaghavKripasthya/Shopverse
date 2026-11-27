"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { api, ApiClientError } from "@/lib/api-client";

export function ProfileForm({ initial }: { initial: { name: string; email: string; phone: string } }) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setStatus(null);
    try {
      await api("/api/auth/me", {
        method: "PATCH",
        json: {
          name,
          phone: phone || null,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        },
      });
      setCurrentPassword("");
      setNewPassword("");
      setStatus({ ok: true, text: "Profile updated" });
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.fieldErrors());
        setStatus({ ok: false, text: err.message });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="text-lg font-semibold">Profile</h2>
      <Input label="Email" value={initial.email} disabled />
      <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
      <Input label="Mobile" value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} inputMode="tel" />
      <details className="rounded-lg bg-gray-50 p-3">
        <summary className="cursor-pointer text-sm font-medium">Change password</summary>
        <div className="mt-3 space-y-3">
          <Input
            label="Current password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            error={errors.currentPassword}
            autoComplete="current-password"
          />
          <Input
            label="New password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            error={errors.newPassword}
            autoComplete="new-password"
          />
        </div>
      </details>
      {status && <p className={`text-sm ${status.ok ? "text-green-700" : "text-red-600"}`}>{status.text}</p>}
      <Button type="submit" loading={saving}>
        Save changes
      </Button>
    </form>
  );
}
