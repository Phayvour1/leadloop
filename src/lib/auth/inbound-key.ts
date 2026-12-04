import { hmac } from "./secret";
import { safeEqual, WORKSPACE_ID } from "./token";

/**
 * Each workspace's inbound webhook key: the workspace id plus an HMAC of it.
 * The key alone routes a lead to its workspace, and it can't be forged or
 * pointed at another workspace without the server's signing secret.
 */
export function inboundKeyFor(workspace: string) {
  return `llk_${Buffer.from(workspace).toString("base64url")}.${hmac("inbound", workspace).slice(0, 32)}`;
}

export function workspaceFromInboundKey(key: string): string | null {
  const match = /^llk_([\w-]+)\.([\w-]{32})$/.exec(key);
  if (!match) return null;
  const workspace = Buffer.from(match[1], "base64url").toString("utf8");
  if (!WORKSPACE_ID.test(workspace)) return null;
  return safeEqual(hmac("inbound", workspace).slice(0, 32), match[2]) ? workspace : null;
}
