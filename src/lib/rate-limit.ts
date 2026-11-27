import { RateLimitError } from "./errors";

/**
 * Fixed-window in-memory rate limiter. Good enough for a single instance;
 * swap the store for Redis when running multiple instances.
 */
type Bucket = { count: number; resetAt: number };

export class RateLimiter {
  private buckets = new Map<string, Bucket>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  hit(key: string): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const t = this.now();
    let bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= t) {
      bucket = { count: 0, resetAt: t + this.windowMs };
      this.buckets.set(key, bucket);
    }
    bucket.count += 1;
    const allowed = bucket.count <= this.limit;
    if (this.buckets.size > 10_000) this.sweep(t);
    return {
      allowed,
      remaining: Math.max(this.limit - bucket.count, 0),
      retryAfterSeconds: Math.ceil((bucket.resetAt - t) / 1000),
    };
  }

  enforce(key: string): void {
    const res = this.hit(key);
    if (!res.allowed) throw new RateLimitError(res.retryAfterSeconds);
  }

  private sweep(t: number) {
    this.buckets.forEach((bucket, key) => {
      if (bucket.resetAt <= t) this.buckets.delete(key);
    });
  }
}

export const authLimiter = new RateLimiter(10, 60_000);
export const apiLimiter = new RateLimiter(120, 60_000);

export function clientKey(req: Request, scope: string): string {
  const fwd = req.headers.get("x-forwarded-for");
  const ip = fwd?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  return `${scope}:${ip}`;
}
