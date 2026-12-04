import { NextResponse } from "next/server";

import { unauthorized, workspaceOf } from "@/lib/api";
import { STAGE_META } from "@/lib/constants";
import { jsonError, parseWith, readJson } from "@/lib/http";
import { getRepository } from "@/lib/repo";
import { createId } from "@/lib/utils";
import { StagePatchSchema } from "@/lib/validation";

export async function GET(request: Request, ctx: RouteContext<"/api/leads/[id]">) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  const { id } = await ctx.params;
  const lead = await getRepository(workspace).getLead(id);
  return lead ? NextResponse.json({ lead }) : jsonError(404, "Lead not found");
}

/** PATCH /api/leads/:id: move a lead to another pipeline stage. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/leads/[id]">) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  const { id } = await ctx.params;
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = parseWith(StagePatchSchema, body.data);
  if (!parsed.ok) return parsed.response;
  const { stage } = parsed.data;

  const lead = await getRepository(workspace).updateLead(id, (current) => {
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

/** DELETE /api/leads/:id: remove a lead and its history from the workspace. */
export async function DELETE(request: Request, ctx: RouteContext<"/api/leads/[id]">) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  const { id } = await ctx.params;
  const removed = await getRepository(workspace).deleteLead(id);
  return removed ? new NextResponse(null, { status: 204 }) : jsonError(404, "Lead not found");
}
