import "server-only";
import { headers } from "next/headers";

import { inboundKeyFor } from "@/lib/auth/inbound-key";

/** The workspace's public inbound URL, built from the host the request came in on. */
export async function inboundUrlFor(workspace: string) {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protocol = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${protocol}://${host}/api/inbound/${inboundKeyFor(workspace)}`;
}
