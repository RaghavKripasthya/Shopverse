"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { api, ApiClientError } from "@/lib/api-client";

export function ReviewForm({ productId }: { productId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(null);
    try {
      await api("/api/reviews", { method: "POST", json: { productId, rating, title, body } });
      setMessage("Thanks! Your review has been posted.");
      setOpen(false);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.fieldErrors());
        setMessage(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <div className="mt-6">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Write a review
        </Button>
        {message && <p className="mt-2 text-sm text-gray-600">{message}</p>}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-3 rounded-xl border border-gray-200 bg-white p-4">
      <div>
        <p className="mb-1 text-sm font-medium">Your rating</p>
        <div className="flex gap-1 text-2xl text-amber-500">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} stars`}>
              {n <= rating ? "★" : "☆"}
            </button>
          ))}
        </div>
      </div>
      <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} required />
      <Textarea label="Review" value={body} onChange={(e) => setBody(e.target.value)} error={errors.body} required />
      {message && <p className="text-sm text-red-600">{message}</p>}
      <div className="flex gap-2">
        <Button type="submit" loading={saving}>
          Submit
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
