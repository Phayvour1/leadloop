import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { dataDir } from "../config";
import { database, ensureSchema } from "../db";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  company: string;
  passwordHash: string;
  createdAt: string;
}

type Row = { id: string; name: string; email: string; company: string; password_hash: string; created_at: string | Date };

const toRecord = (row: Row): UserRecord => ({
  id: row.id,
  name: row.name,
  email: row.email,
  company: row.company,
  passwordHash: row.password_hash,
  createdAt: new Date(row.created_at).toISOString(),
});

/* Local fallback: a small JSON file next to the workspaces. */
const usersFile = () => path.join(dataDir(), "users.json");
async function readLocal(): Promise<UserRecord[]> {
  try {
    return JSON.parse(await fs.readFile(usersFile(), "utf8")) as UserRecord[];
  } catch {
    return [];
  }
}

export async function findUserByEmail(email: string): Promise<UserRecord | undefined> {
  const needle = email.trim().toLowerCase();
  const sql = database();
  if (!sql) return (await readLocal()).find((u) => u.email === needle);
  await ensureSchema(sql);
  const rows = (await sql`select * from leadloop_users where email = ${needle} limit 1`) as Row[];
  return rows[0] ? toRecord(rows[0]) : undefined;
}

/** Returns undefined when the email is already taken. */
export async function createUser(user: UserRecord): Promise<UserRecord | undefined> {
  const sql = database();
  if (!sql) {
    const users = await readLocal();
    if (users.some((u) => u.email === user.email)) return undefined;
    await fs.mkdir(path.dirname(usersFile()), { recursive: true });
    await fs.writeFile(usersFile(), JSON.stringify([...users, user], null, 2));
    return user;
  }
  await ensureSchema(sql);
  const rows = (await sql`
    insert into leadloop_users (id, name, email, company, password_hash, created_at)
    values (${user.id}, ${user.name}, ${user.email}, ${user.company}, ${user.passwordHash}, ${user.createdAt})
    on conflict (email) do nothing
    returning *`) as Row[];
  return rows[0] ? toRecord(rows[0]) : undefined;
}
