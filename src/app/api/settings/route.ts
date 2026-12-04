import { NextResponse } from "next/server";

import { unauthorized, workspaceOf } from "@/lib/api";
import { parseWith, readJson } from "@/lib/http";
import { getRepository } from "@/lib/repo";
import type { Settings } from "@/lib/types";
import { SettingsSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  return NextResponse.json({ settings: await getRepository(workspace).getSettings() });
}

export async function PUT(request: Request) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = parseWith(SettingsSchema, body.data);
  if (!parsed.ok) return parsed.response;
  const settings = await getRepository(workspace).saveSettings(parsed.data as Settings);
  return NextResponse.json({ settings });
}
