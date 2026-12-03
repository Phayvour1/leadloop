import "server-only";

/**
 * Fixed-window, per-IP rate limiter held in memory.
 * Good enough for a single instance / demo; swap for Upstash Ratelimit or
 * Vercel KV when running many instances.
 */

interface Window {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Window>();

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, w] of buckets) if (w.resetAt < now) buckets.delete(k);
  }
  const window = buckets.get(key);
  if (!window || window.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }
  window.count += 1;
  const ok = window.count <= limit;
  return {
    ok,
    remaining: Math.max(0, limit - window.count),
    retryAfterSeconds: ok ? 0 : Math.ceil((window.resetAt - now) / 1000),
  };
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

/** AI-backed endpoints: 20 requests / 10 minutes per IP. */
export const AI_LIMIT = { limit: 20, windowMs: 10 * 60_000 };
