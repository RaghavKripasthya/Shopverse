/**
 * Shared metadata types for the generated back-office resources
 * (src/generated/resources/*). Each resource module exports a
 * `ResourceDef` describing its fields so generic UI (tables, forms)
 * can render it without per-resource code.
 */
export type FieldType =
  | "string"
  | "text"
  | "email"
  | "url"
  | "slug"
  | "phone"
  | "color"
  | "int"
  | "money"
  | "decimal"
  | "bool"
  | "date"
  | "enum";

export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  required: boolean;
  unique?: boolean;
  listed?: boolean;
  options?: readonly string[];
  help?: string;
  min?: number;
  max?: number;
};

export type ResourceDef = {
  slug: string;
  model: string;
  singular: string;
  plural: string;
  group: string;
  description: string;
  searchFields: readonly string[];
  sortFields: readonly string[];
  defaultSort: { field: string; direction: "asc" | "desc" };
  fields: readonly FieldDef[];
};

export type ListParams = {
  page: number;
  pageSize: number;
  q?: string;
  sort?: string;
  direction?: "asc" | "desc";
};

export type ListResult<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export function totalPages(total: number, pageSize: number): number {
  return Math.max(Math.ceil(total / pageSize), 1);
}

export function resolveSort(
  def: Pick<ResourceDef, "sortFields" | "defaultSort">,
  sort?: string,
  direction?: "asc" | "desc",
): { field: string; direction: "asc" | "desc" } {
  if (sort && def.sortFields.includes(sort)) {
    return { field: sort, direction: direction === "asc" ? "asc" : "desc" };
  }
  return def.defaultSort;
}

/** Formats a stored value for display in a table cell. */
export function formatCell(field: FieldDef, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  switch (field.type) {
    case "money":
      return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(
        Number(value) / 100,
      );
    case "bool":
      return value ? "Yes" : "No";
    case "date": {
      const d = value instanceof Date ? value : new Date(String(value));
      return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN", { dateStyle: "medium" });
    }
    case "decimal":
      return Number(value).toLocaleString("en-IN", { maximumFractionDigits: 4 });
    case "int":
      return Number(value).toLocaleString("en-IN");
    case "text": {
      const s = String(value);
      return s.length > 80 ? `${s.slice(0, 77)}…` : s;
    }
    default:
      return String(value);
  }
}

/** Converts a stored value into the string an <input> expects. */
export function toInputValue(field: FieldDef, value: unknown): string | boolean {
  if (field.type === "bool") return Boolean(value);
  if (value === null || value === undefined) return "";
  if (field.type === "money") return (Number(value) / 100).toString();
  if (field.type === "date") {
    const d = value instanceof Date ? value : new Date(String(value));
    return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
  }
  return String(value);
}

/** Converts an <input> value back into the API payload shape. */
export function fromInputValue(field: FieldDef, raw: string | boolean): unknown {
  if (field.type === "bool") return Boolean(raw);
  const s = String(raw).trim();
  if (s === "") return field.required ? s : null;
  switch (field.type) {
    case "int":
      return Number.parseInt(s, 10);
    case "money":
      return Math.round(Number.parseFloat(s) * 100);
    case "decimal":
      return Number.parseFloat(s);
    case "date":
      return new Date(`${s}T00:00:00.000Z`).toISOString();
    default:
      return s;
  }
}
