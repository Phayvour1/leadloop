import { connection, NextResponse } from "next/server";

import { jsonError, limitAI, parseWith, readJson } from "@/lib/http";
import { ingestLead } from "@/lib/ingest";
import { getRepositories } from "@/lib/repo";
import { LeadWebhookSchema, normalizeWebhookPayload, toRawSubmission } from "@/lib/validation";

/** GET /api/leads — list leads (newest first). */
export async function GET() {
  await connection();
  const leads = await getRepositories().leads.list();
  return NextResponse.json({ leads });
}

/**
 * POST /api/leads — inbound webhook for website forms, Typeform, Zapier, n8n, Make.
 * Validates the payload, stores the lead and runs the active workflow server-side.
 */
export async function POST(request: Request) {
  const secret = process.env.LEADLOOP_WEBHOOK_SECRET;
  if (secret && request.headers.get("x-leadloop-secret") !== secret) {
    return jsonError(401, "Invalid or missing x-leadloop-secret header");
  }

  const limited = limitAI(request, "webhook");
  if (limited) return limited;

  const body = await readJson(request);
  if (!body.ok) return body.response;

  const parsed = parseWith(LeadWebhookSchema, normalizeWebhookPayload(body.data));
  if (!parsed.ok) return parsed.response;

  const run = await ingestLead(toRawSubmission(parsed.data));
  const q = run.lead.qualification;
  return NextResponse.json(
    {
      id: run.lead.id,
      stage: run.lead.stage,
      score: q?.score,
      tier: q?.tier,
      reason: q?.summary,
      nextAction: q?.nextAction,
      engine: q?.engine,
      steps: run.steps.map(({ label, status, message }) => ({ label, status, message })),
    },
    { status: 201 },
  );
}
