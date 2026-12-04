import { NextResponse } from "next/server";

import { unauthorized, workspaceOf } from "@/lib/api";
import { jsonError, parseWith, readJson } from "@/lib/http";
import { getRepository } from "@/lib/repo";
import { createId } from "@/lib/utils";
import { SendRequestSchema } from "@/lib/validation";

/**
 * POST /api/leads/:id/send: approve the reply. The lead moves to Contacted and the
 * send is recorded on its timeline. Email delivery itself is in preview: nothing is mailed.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/leads/[id]/send">) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  const { id } = await ctx.params;
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = parseWith(SendRequestSchema, body.data);
  if (!parsed.ok) return parsed.response;

  const now = new Date().toISOString();
  const lead = await getRepository(workspace).updateLead(id, (current) => ({
    ...current,
    stage: current.stage === "new" || current.stage === "qualified" ? "contacted" : current.stage,
    firstResponseSeconds: current.firstResponseSeconds ?? Math.round((Date.now() - new Date(current.createdAt).getTime()) / 1000),
    draft: {
      ...(current.draft ?? { generatedBy: "user", version: 1 }),
      subject: parsed.data.subject,
      body: parsed.data.body,
      updatedAt: now,
      sentAt: now,
    },
    timeline: [...current.timeline, { id: createId("ev_"), at: now, kind: "email_sent", title: "Reply approved", detail: parsed.data.subject, actor: "user" }],
  }));
  return lead ? NextResponse.json({ lead }) : jsonError(404, "Lead not found");
}
