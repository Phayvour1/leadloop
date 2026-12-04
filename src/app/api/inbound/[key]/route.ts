import { NextResponse } from "next/server";

import { workspaceFromInboundKey } from "@/lib/auth/inbound-key";
import { jsonError, limitAI, parseWith } from "@/lib/http";
import { ingestLead } from "@/lib/ingest";
import { LeadWebhookSchema, MAX_BODY_BYTES, normalizeWebhookPayload, toRawSubmission } from "@/lib/validation";

/**
 * POST /api/inbound/:key: the one public endpoint. Website forms, Typeform, Zapier, n8n
 * and Make post leads here. The key in the URL decides the workspace; it is signed, so it
 * can't be guessed or pointed at someone else's workspace. Accepts JSON or a plain form post.
 */
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
  "access-control-max-age": "86400",
};

function withCors(response: Response) {
  for (const [k, v] of Object.entries(CORS)) response.headers.set(k, v);
  return response;
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

async function readBody(request: Request): Promise<{ ok: true; data: unknown } | { ok: false; response: Response }> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  const tooBig = () => ({ ok: false as const, response: jsonError(413, `Body exceeds ${MAX_BODY_BYTES} bytes`) });
  if (declared > MAX_BODY_BYTES) return tooBig();
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return tooBig();
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/x-www-form-urlencoded")) {
    return { ok: true, data: Object.fromEntries(new URLSearchParams(text)) };
  }
  try {
    return { ok: true, data: text ? JSON.parse(text) : {} };
  } catch {
    return { ok: false, response: jsonError(400, "Send JSON or a URL-encoded form body.") };
  }
}

export async function POST(request: Request, ctx: RouteContext<"/api/inbound/[key]">) {
  const { key } = await ctx.params;
  const workspace = workspaceFromInboundKey(key);
  if (!workspace) return withCors(jsonError(404, "Unknown inbound key."));

  const limited = limitAI(request, `inbound:${workspace}`);
  if (limited) return withCors(limited);

  const body = await readBody(request);
  if (!body.ok) return withCors(body.response);
  const parsed = parseWith(LeadWebhookSchema, normalizeWebhookPayload(body.data));
  if (!parsed.ok) return withCors(parsed.response);

  const run = await ingestLead(workspace, toRawSubmission(parsed.data));
  const q = run.lead.qualification;
  return withCors(
    NextResponse.json(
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
    ),
  );
}
