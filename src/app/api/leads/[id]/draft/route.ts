import { NextResponse } from "next/server";

import { draftReply } from "@/lib/ai";
import { unauthorized, workspaceOf } from "@/lib/api";
import { jsonError, limitAI, parseWith, readJson } from "@/lib/http";
import { getRepository } from "@/lib/repo";
import { DraftRequestSchema } from "@/lib/validation";

/** POST /api/leads/:id/draft: write, regenerate, shorten or formalise the reply. */
export async function POST(request: Request, ctx: RouteContext<"/api/leads/[id]/draft">) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  const limited = limitAI(request, "draft");
  if (limited) return limited;

  const { id } = await ctx.params;
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = parseWith(DraftRequestSchema, body.data);
  if (!parsed.ok) return parsed.response;

  const repo = getRepository(workspace);
  const lead = await repo.getLead(id);
  if (!lead) return jsonError(404, "Lead not found");

  // Rewrites operate on what the user currently sees in the editor.
  const current = parsed.data.current && lead.draft ? { ...lead.draft, ...parsed.data.current } : lead.draft;
  const draft = await draftReply(lead, await repo.getSettings(), parsed.data.variant, current);
  const updated = await repo.updateLead(id, (l) => ({ ...l, draft }));
  return updated ? NextResponse.json({ draft: updated.draft }) : jsonError(404, "Lead not found");
}
