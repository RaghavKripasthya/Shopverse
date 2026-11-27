import { forwardRef, useId, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type FieldProps = { label?: string; error?: string; hint?: string };

const fieldClass =
  "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-gray-50";

function FieldShell({
  id,
  label,
  error,
  hint,
  children,
}: FieldProps & { id: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-gray-500">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldProps>(
  function Input({ label, error, hint, className, id, ...props }, ref) {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <FieldShell id={inputId} label={label} error={error} hint={hint}>
        <input
          ref={ref}
          id={inputId}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={cn(fieldClass, error ? "border-red-400" : "border-gray-300", className)}
          {...props}
        />
      </FieldShell>
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps>(
  function Textarea({ label, error, hint, className, id, ...props }, ref) {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <FieldShell id={inputId} label={label} error={error} hint={hint}>
        <textarea
          ref={ref}
          id={inputId}
          aria-invalid={!!error || undefined}
          className={cn(fieldClass, "min-h-[100px]", error ? "border-red-400" : "border-gray-300", className)}
          {...props}
        />
      </FieldShell>
    );
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & FieldProps>(
  function Select({ label, error, hint, className, id, children, ...props }, ref) {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <FieldShell id={inputId} label={label} error={error} hint={hint}>
        <select
          ref={ref}
          id={inputId}
          aria-invalid={!!error || undefined}
          className={cn(fieldClass, error ? "border-red-400" : "border-gray-300", className)}
          {...props}
        >
          {children}
        </select>
      </FieldShell>
    );
  },
);
