import "server-only";

import { sessionFromRequest } from "@/lib/auth/session";
import { jsonError } from "@/lib/http";

/** The workspace the signed-in user is acting in, or null when there is no valid session. */
export function workspaceOf(request: Request): string | null {
  return sessionFromRequest(request)?.workspace ?? null;
}

export function unauthorized() {
  return jsonError(401, "Your session has ended. Sign in again.");
}
