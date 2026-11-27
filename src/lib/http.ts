import { NextResponse } from "next/server";
import { ZodError, type ZodTypeAny, type output } from "zod";
import { AppError, ValidationError } from "./errors";

export type ApiSuccess<T> = { ok: true; data: T };
export type ApiFailure = { ok: false; error: { code: string; message: string; details?: unknown } };
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export function json<T>(data: T, init?: number | ResponseInit): NextResponse<ApiSuccess<T>> {
  const responseInit = typeof init === "number" ? { status: init } : init;
  return NextResponse.json({ ok: true, data }, responseInit);
}

export function toErrorResponse(err: unknown): NextResponse<ApiFailure> {
  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid input", details: err.flatten() },
      },
      { status: 422 },
    );
  }
  if (err instanceof AppError) {
    const headers: Record<string, string> = {};
    if (err.code === "RATE_LIMITED" && err.details && typeof err.details === "object") {
      const retry = (err.details as { retryAfterSeconds?: number }).retryAfterSeconds;
      if (retry) headers["Retry-After"] = String(retry);
    }
    return NextResponse.json(
      { ok: false, error: { code: err.code, message: err.message, details: err.details } },
      { status: err.status, headers },
    );
  }
  console.error("[api] unhandled error", err);
  return NextResponse.json(
    { ok: false, error: { code: "INTERNAL_ERROR", message: "Something went wrong" } },
    { status: 500 },
  );
}

/** Wraps a route handler so thrown errors become structured JSON responses. */
export function handler<Args extends unknown[]>(
  fn: (...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args: Args) => {
    try {
      return await fn(...args);
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}

export async function parseBody<S extends ZodTypeAny>(req: Request, schema: S): Promise<output<S>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON");
  }
  return schema.parse(raw);
}

export function parseQuery<S extends ZodTypeAny>(req: Request, schema: S): output<S> {
  const url = new URL(req.url);
  const obj: Record<string, string | string[]> = {};
  url.searchParams.forEach((value, key) => {
    const existing = obj[key];
    if (existing === undefined) obj[key] = value;
    else if (Array.isArray(existing)) existing.push(value);
    else obj[key] = [existing, value];
  });
  return schema.parse(obj);
}
