/**
 * Fixed-window rate limiting with a pluggable store.
 *
 * The default store is per-process memory. That is enough for a single
 * serverless instance and for local development, but it is NOT a distributed
 * guarantee: Vercel may run several instances in parallel. Swap in a shared
 * store (for example Redis) before relying on strict limits in production.
 */

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Epoch milliseconds when the current window resets. */
  resetAt: number;
  retryAfterSeconds: number;
}

export interface RateLimitStore {
  hit(key: string, options: RateLimitOptions & { now: number }): Promise<RateLimitResult>;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export class MemoryRateLimitStore implements RateLimitStore {
  private readonly buckets = new Map<string, Bucket>();
  private readonly maxKeys: number;

  constructor(maxKeys = 10_000) {
    this.maxKeys = maxKeys;
  }

  async hit(key: string, { limit, windowMs, now }: RateLimitOptions & { now: number }): Promise<RateLimitResult> {
    this.prune(now);
    const windowStart = Math.floor(now / windowMs) * windowMs;
    const resetAt = windowStart + windowMs;
    const bucket = this.buckets.get(key);

    if (bucket === undefined || bucket.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt });
      return {
        allowed: true,
        limit,
        remaining: Math.max(0, limit - 1),
        resetAt,
        retryAfterSeconds: Math.ceil((resetAt - now) / 1000),
      };
    }

    if (bucket.count >= limit) {
      return {
        allowed: false,
        limit,
        remaining: 0,
        resetAt: bucket.resetAt,
        retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
      };
    }

    bucket.count += 1;
    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - bucket.count),
      resetAt: bucket.resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  private prune(now: number): void {
    if (this.buckets.size < this.maxKeys) return;
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) this.buckets.delete(key);
    }
  }
}

export class RateLimiter {
  constructor(
    private readonly store: RateLimitStore,
    private readonly options: RateLimitOptions,
    private readonly clock: () => number = Date.now,
  ) {}

  check(key: string): Promise<RateLimitResult> {
    return this.store.hit(key, { ...this.options, now: this.clock() });
  }
}

/**
 * Best-effort client identity. On Vercel `x-forwarded-for` is set by the edge;
 * in local development the header is usually absent and all requests share
 * the "unknown" bucket.
 */
export function clientKeyFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("cf-connecting-ip")?.trim() || request.headers.get("x-real-ip")?.trim() || "unknown";
}
