import { timingSafeEqual } from "node:crypto";
import { hmac } from "./secret";

/**
 * Stateless session token: base64url(JSON payload) + "." + HMAC-SHA256.
 * Free of Next.js imports so proxy.ts and route handlers can both use it.
 */
export const SESSION_COOKIE = "ll_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export type SessionPayload = {
  /** User id, or the id of a throwaway sample workspace. */
  sub: string;
  name: string;
  company: string;
  /** Every read and write is scoped to this id. */
  workspace: string;
  sample?: boolean;
  exp: number;
};

export const WORKSPACE_ID = /^(ws|sample)-[\w-]{6,64}$/;

export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function encodeSession(payload: SessionPayload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${hmac("session", body)}`;
}

export function decodeSession(token: string | undefined): SessionPayload | undefined {
  if (!token) return undefined;
  const [body, signature, ...rest] = token.split(".");
  if (!body || !signature || rest.length) return undefined;
  if (!safeEqual(hmac("session", body), signature)) return undefined;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (typeof payload.exp !== "number" || payload.exp * 1000 < Date.now()) return undefined;
    if (typeof payload.workspace !== "string" || !WORKSPACE_ID.test(payload.workspace)) return undefined;
    return payload;
  } catch {
    return undefined;
  }
}
