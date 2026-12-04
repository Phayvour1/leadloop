import "server-only";

import { NextResponse } from "next/server";
import type { z } from "zod";

import { AI_LIMIT, clientIp, rateLimit } from "@/lib/rate-limit";
import { MAX_BODY_BYTES } from "@/lib/validation";

export function jsonError(status: number, error: string, details?: unknown) {
  return NextResponse.json({ error, ...(details ? { details } : {}) }, { status });
}

/** Reads a JSON body with a hard size cap (cost & abuse safety). */
export async function readJson(request: Request): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return { ok: false, response: jsonError(413, `Body exceeds ${MAX_BODY_BYTES} bytes`) };
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return { ok: false, response: jsonError(413, `Body exceeds ${MAX_BODY_BYTES} bytes`) };
  try {
    return { ok: true, data: text ? JSON.parse(text) : {} };
  } catch {
    return { ok: false, response: jsonError(400, "Invalid JSON body") };
  }
}

export function parseWith<T extends z.ZodType>(schema: T, data: unknown):
  | { ok: true; data: z.infer<T> }
  | { ok: false; response: NextResponse } {
  const result = schema.safeParse(data);
  if (result.success) return { ok: true, data: result.data };
  return {
    ok: false,
    response: jsonError(
      422,
      "Validation failed",
      result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    ),
  };
}

/** Applies the AI rate limit; returns a 429 response when exceeded. */
export function limitAI(request: Request, bucket: string): NextResponse | null {
  const result = rateLimit(`${bucket}:${clientIp(request)}`, AI_LIMIT.limit, AI_LIMIT.windowMs);
  if (result.ok) return null;
  const response = jsonError(429, "Too many requests. Try again in a few minutes.");
  response.headers.set("Retry-After", String(result.retryAfterSeconds));
  return response;
}
