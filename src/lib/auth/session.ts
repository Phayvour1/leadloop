import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { decodeSession, encodeSession, SESSION_COOKIE, SESSION_TTL_SECONDS, type SessionPayload } from "./token";

export async function createSession(data: Omit<SessionPayload, "exp">) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const store = await cookies();
  store.set(SESSION_COOKIE, encodeSession({ ...data, exp }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Reads and verifies the session cookie once per render pass. */
export const getSession = cache(async () => {
  // Expiry is checked against the clock, so this must run per request, never at prerender.
  await connection();
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE)?.value);
});

/** For route handlers: the verified session, or undefined. */
export function sessionFromRequest(request: Request) {
  const header = request.headers.get("cookie") ?? "";
  const match = header.split(/;\s*/).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return decodeSession(match ? decodeURIComponent(match.slice(SESSION_COOKIE.length + 1)) : undefined);
}
