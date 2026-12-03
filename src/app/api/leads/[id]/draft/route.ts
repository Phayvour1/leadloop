import { NextResponse } from "next/server";

import { draftReply } from "@/lib/ai";
import { jsonError, limitAI, parseWith, readJson } from "@/lib/http";
import { getRepositories } from "@/lib/repo";
import { DraftRequestSchema } from "@/lib/validation";

/** POST /api/leads/:id/draft — regenerate / shorten / formalise the AI reply. */
export async function POST(request: Request, ctx: RouteContext<"/api/leads/[id]/draft">) {
  const limited = limitAI(request, "draft");
  if (limited) return limited;

  const { id } = await ctx.params;
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = parseWith(DraftRequestSchema, body.data);
  if (!parsed.ok) return parsed.response;

  const { leads, settings } = getRepositories();
  const lead = await leads.get(id);
  if (!lead) return jsonError(404, "Lead not found");

  // Rewrites operate on what the user currently sees in the editor.
  const current = parsed.data.current && lead.draft ? { ...lead.draft, ...parsed.data.current } : lead.draft;
  const draft = await draftReply(lead, await settings.get(), parsed.data.variant, current);
  const updated = await leads.update(id, (l) => ({ ...l, draft }));
  return NextResponse.json({ draft: updated?.draft });
}
