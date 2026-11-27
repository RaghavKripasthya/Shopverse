"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { api, ApiClientError } from "@/lib/api-client";
import { fromInputValue, toInputValue, type FieldDef } from "@/lib/resource-kit";

const INPUT_TYPES: Partial<Record<FieldDef["type"], string>> = {
  email: "email",
  url: "url",
  int: "number",
  money: "number",
  decimal: "number",
  date: "date",
  phone: "tel",
  color: "color",
};

/**
 * Generic create/edit form used by every generated admin resource page.
 */
export function ResourceForm({
  slug,
  singular,
  fields,
  id,
  initial,
}: {
  slug: string;
  singular: string;
  fields: readonly FieldDef[];
  id?: string;
  initial?: Record<string, unknown>;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string | boolean>>(() =>
    Object.fromEntries(fields.map((f) => [f.name, toInputValue(f, initial?.[f.name])])),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function setValue(name: string, value: string | boolean) {
    setValues((v) => ({ ...v, [name]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(null);
    const payload = Object.fromEntries(fields.map((f) => [f.name, fromInputValue(f, values[f.name])]));
    try {
      if (id) await api(`/api/admin/${slug}/${id}`, { method: "PATCH", json: payload });
      else await api(`/api/admin/${slug}`, { method: "POST", json: payload });
      router.push(`/admin/${slug}`);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.fieldErrors());
        setMessage(err.message);
      } else {
        setMessage("Could not save. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!id) return;
    setDeleting(true);
    try {
      await api(`/api/admin/${slug}/${id}`, { method: "DELETE" });
      router.push(`/admin/${slug}`);
      router.refresh();
    } catch (err) {
      setMessage(err instanceof ApiClientError ? err.message : "Could not delete");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => {
          const common = { label: `${f.label}${f.required ? " *" : ""}`, error: errors[f.name], hint: f.help };
          if (f.type === "bool") {
            return (
              <label key={f.name} className="flex items-center gap-2 self-end pb-2 text-sm">
                <input type="checkbox" checked={Boolean(values[f.name])} onChange={(e) => setValue(f.name, e.target.checked)} />
                {f.label}
              </label>
            );
          }
          if (f.type === "text") {
            return (
              <div key={f.name} className="sm:col-span-2">
                <Textarea {...common} value={String(values[f.name] ?? "")} onChange={(e) => setValue(f.name, e.target.value)} rows={4} />
              </div>
            );
          }
          if (f.type === "enum") {
            return (
              <Select key={f.name} {...common} value={String(values[f.name] ?? "")} onChange={(e) => setValue(f.name, e.target.value)}>
                {!f.required && <option value="">—</option>}
                {f.required && !values[f.name] && <option value="">Select…</option>}
                {f.options?.map((o) => (
                  <option key={o} value={o}>
                    {o.replace(/_/g, " ").toLowerCase()}
                  </option>
                ))}
              </Select>
            );
          }
          return (
            <Input
              key={f.name}
              {...common}
              type={INPUT_TYPES[f.type] ?? "text"}
              step={f.type === "money" ? "0.01" : f.type === "decimal" ? "any" : undefined}
              min={f.min}
              max={f.max}
              value={String(values[f.name] ?? "")}
              onChange={(e) => setValue(f.name, e.target.value)}
            />
          );
        })}
      </div>
      {message && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{message}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={saving}>
          {id ? `Save ${singular.toLowerCase()}` : `Create ${singular.toLowerCase()}`}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.push(`/admin/${slug}`)}>
          Cancel
        </Button>
        {id && (
          <Button type="button" variant="danger" className="ml-auto" onClick={remove} loading={deleting}>
            Delete
          </Button>
        )}
      </div>
    </form>
  );
}
