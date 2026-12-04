import { createHmac } from "node:crypto";

let derived: string | undefined;

/**
 * AUTH_SECRET if set. Otherwise a key derived from the database connection
 * string, which is already a server-only secret on any real deployment.
 * The constant fallback only applies to local runs with no database.
 */
export function signingSecret() {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  const databaseUrl = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (databaseUrl) {
    derived ??= createHmac("sha256", databaseUrl).update("leadloop-signing-key-v1").digest("base64url");
    return derived;
  }
  return "leadloop-local-secret-change-me";
}

export function hmac(label: string, value: string) {
  return createHmac("sha256", signingSecret()).update(`${label}:${value}`).digest("base64url");
}
