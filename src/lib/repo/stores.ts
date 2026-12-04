import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { dataDir } from "../config";
import { database, ensureSchema, type Sql } from "../db";
import type { WorkspaceData } from "./types";

/**
 * Where a workspace's JSON document lives. Writes are compare-and-swap on `rev`
 * so two serverless instances can't silently overwrite each other.
 */
export interface WorkspaceStore {
  read(workspace: string): Promise<{ data: WorkspaceData; rev: number } | null>;
  /** Returns the new revision, or null if someone else wrote first. `expectedRev` null means "create". */
  write(workspace: string, data: WorkspaceData, expectedRev: number | null): Promise<number | null>;
}

/** Local development: one JSON file per workspace, replaced atomically. */
export class FileWorkspaceStore implements WorkspaceStore {
  private file(workspace: string) {
    return path.join(dataDir(), "workspaces", `${workspace}.json`);
  }

  async read(workspace: string) {
    try {
      const data = JSON.parse(await fs.readFile(this.file(workspace), "utf8")) as WorkspaceData;
      return { data, rev: 0 };
    } catch {
      return null;
    }
  }

  async write(workspace: string, data: WorkspaceData) {
    const file = this.file(workspace);
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data), "utf8");
    await fs.rename(tmp, file);
    return 0;
  }
}

/** Hosted: a jsonb row per workspace in Postgres. */
export class PostgresWorkspaceStore implements WorkspaceStore {
  constructor(private readonly sql: Sql) {}

  async read(workspace: string) {
    await ensureSchema(this.sql);
    const rows = (await this.sql`select data, rev from leadloop_workspaces where id = ${workspace}`) as { data: WorkspaceData; rev: number }[];
    return rows[0] ? { data: rows[0].data, rev: rows[0].rev } : null;
  }

  async write(workspace: string, data: WorkspaceData, expectedRev: number | null) {
    await ensureSchema(this.sql);
    const json = JSON.stringify(data);
    const rows = (
      expectedRev === null
        ? await this.sql`
            insert into leadloop_workspaces (id, data, rev) values (${workspace}, ${json}::jsonb, 1)
            on conflict (id) do nothing returning rev`
        : await this.sql`
            update leadloop_workspaces set data = ${json}::jsonb, rev = rev + 1, updated_at = now()
            where id = ${workspace} and rev = ${expectedRev} returning rev`
    ) as { rev: number }[];
    return rows[0]?.rev ?? null;
  }
}

const globalForStore = globalThis as unknown as { __llStore?: WorkspaceStore };

export function workspaceStore(): WorkspaceStore {
  if (!globalForStore.__llStore) {
    const sql = database();
    globalForStore.__llStore = sql ? new PostgresWorkspaceStore(sql) : new FileWorkspaceStore();
  }
  return globalForStore.__llStore;
}

/** Sample workspaces are throwaway: clear out ones nobody has touched in 8 days. */
export async function pruneSampleWorkspaces() {
  const sql = database();
  if (!sql) return;
  await ensureSchema(sql);
  await sql`delete from leadloop_workspaces where id like 'sample-%' and updated_at < now() - interval '8 days'`;
}
