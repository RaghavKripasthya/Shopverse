"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { api, ApiClientError } from "@/lib/api-client";

function safeNext(next: string | null): string {
  // Only allow same-site relative paths to avoid open redirects.
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";
  return next;
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setMessage(null);
    try {
      const body = mode === "login" ? { email: form.email, password: form.password } : form;
      await api(`/api/auth/${mode}`, { method: "POST", json: body });
      router.push(next);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.fieldErrors());
        setMessage(err.message);
      } else {
        setMessage("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="mx-auto w-full max-w-md py-12">
      <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-card">
        <h1 className="text-2xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {mode === "login" ? "Sign in to track orders and check out faster." : "It takes less than a minute."}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          {mode === "register" && <Input label="Full name" value={form.name} onChange={set("name")} error={errors.name} autoComplete="name" required />}
          <Input label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} autoComplete="email" required />
          <Input
            label="Password"
            type="password"
            value={form.password}
            onChange={set("password")}
            error={errors.password}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            hint={mode === "register" ? "8+ characters with upper & lower case letters and a number" : undefined}
            required
          />
          {message && Object.keys(errors).length === 0 && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{message}</p>}
          <Button type="submit" fullWidth size="lg" loading={loading}>
            {mode === "login" ? "Sign in" : "Create account"}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-gray-600">
          {mode === "login" ? (
            <>
              New to ShopVerse?{" "}
              <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-medium text-brand-700 hover:underline">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-brand-700 hover:underline">
                Sign in
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
