import { connection, NextResponse } from "next/server";

import { jsonError, parseWith, readJson } from "@/lib/http";
import { getRepositories } from "@/lib/repo";
import { StagePatchSchema } from "@/lib/validation";
import { STAGE_META } from "@/lib/constants";
import { createId } from "@/lib/utils";

export async function GET(_request: Request, ctx: RouteContext<"/api/leads/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const lead = await getRepositories().leads.get(id);
  return lead ? NextResponse.json({ lead }) : jsonError(404, "Lead not found");
}

/** PATCH /api/leads/:id — move a lead to another pipeline stage. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/leads/[id]">) {
  const { id } = await ctx.params;
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = parseWith(StagePatchSchema, body.data);
  if (!parsed.ok) return parsed.response;
  const { stage } = parsed.data;

  const lead = await getRepositories().leads.update(id, (current) => {
    if (current.stage === stage) return current;
    const kind = stage === "won" ? "won" : stage === "lost" ? "lost" : stage === "meeting" ? "meeting_booked" : "stage_changed";
    return {
      ...current,
      stage,
      archived: stage === "lost" ? current.archived : false,
      timeline: [
        ...current.timeline,
        {
          id: createId("ev_"),
          at: new Date().toISOString(),
          kind,
          title: `Moved to ${STAGE_META[stage].label}`,
          detail: `from ${STAGE_META[current.stage].label}`,
          actor: "user",
        },
      ],
    };
  });
  return lead ? NextResponse.json({ lead }) : jsonError(404, "Lead not found");
}
