import { connection, NextResponse } from "next/server";

import { parseWith, readJson } from "@/lib/http";
import { getRepositories } from "@/lib/repo";
import type { Settings } from "@/lib/types";
import { SettingsSchema } from "@/lib/validation";

export async function GET() {
  await connection();
  return NextResponse.json({ settings: await getRepositories().settings.get() });
}

export async function PUT(request: Request) {
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = parseWith(SettingsSchema, body.data);
  if (!parsed.ok) return parsed.response;
  const settings = await getRepositories().settings.save(parsed.data as Settings);
  return NextResponse.json({ settings });
}
