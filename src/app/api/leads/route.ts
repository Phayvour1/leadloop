import { NextResponse } from "next/server";

import { unauthorized, workspaceOf } from "@/lib/api";
import { limitAI, parseWith, readJson } from "@/lib/http";
import { ingestLead } from "@/lib/ingest";
import { getRepository } from "@/lib/repo";
import { LeadWebhookSchema, normalizeWebhookPayload, toRawSubmission } from "@/lib/validation";

/** GET /api/leads: the signed-in workspace's leads, newest first. */
export async function GET(request: Request) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  return NextResponse.json({ leads: await getRepository(workspace).listLeads() });
}

/** POST /api/leads: add a lead by hand. It runs through the workspace's routing like any other. */
export async function POST(request: Request) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  const limited = limitAI(request, "manual");
  if (limited) return limited;

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = parseWith(LeadWebhookSchema, normalizeWebhookPayload(body.data));
  if (!parsed.ok) return parsed.response;

  const run = await ingestLead(workspace, toRawSubmission(parsed.data));
  return NextResponse.json({ run }, { status: 201 });
}
