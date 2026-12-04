import { NextResponse, type NextRequest } from "next/server";

import { decodeSession, SESSION_COOKIE } from "@/lib/auth/token";

/** Optimistic gate: no valid session cookie, no app. Pages and API routes check again. */
export function proxy(request: NextRequest) {
  const session = decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
  const { pathname, search } = request.nextUrl;

  if ((pathname === "/app" || pathname.startsWith("/app/")) && !session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if ((pathname === "/login" || pathname === "/signup") && session) {
    return NextResponse.redirect(new URL("/app", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/app", "/app/:path*", "/login", "/signup"],
};
