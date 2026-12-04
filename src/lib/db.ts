import { neon } from "@neondatabase/serverless";

/**
 * Postgres (Neon) when DATABASE_URL is set, which is how the hosted app runs.
 * Locally, with no database, everything falls back to JSON files under the data dir.
 */
export type Sql = ReturnType<typeof neon>;

const globalForDb = globalThis as unknown as { __llSql?: Sql | null; __llSchema?: Promise<void> };

export function database(): Sql | null {
  if (globalForDb.__llSql === undefined) {
    const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
    globalForDb.__llSql = url ? neon(url) : null;
  }
  return globalForDb.__llSql;
}

/** Creates the two tables once per instance. */
export async function ensureSchema(sql: Sql) {
  globalForDb.__llSchema ??= (async () => {
    await sql`
      create table if not exists leadloop_users (
        id text primary key,
        name text not null,
        email text not null unique,
        company text not null,
        password_hash text not null,
        created_at timestamptz not null default now()
      )`;
    await sql`
      create table if not exists leadloop_workspaces (
        id text primary key,
        data jsonb not null,
        rev integer not null default 0,
        updated_at timestamptz not null default now()
      )`;
  })();
  try {
    await globalForDb.__llSchema;
  } catch (error) {
    globalForDb.__llSchema = undefined;
    throw error;
  }
}
