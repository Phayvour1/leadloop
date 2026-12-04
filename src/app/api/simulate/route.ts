import { NextResponse } from "next/server";

import { unauthorized, workspaceOf } from "@/lib/api";
import { generateFakeLead } from "@/lib/fake-lead";
import { limitAI } from "@/lib/http";
import { ingestLead } from "@/lib/ingest";

/** POST /api/simulate: generate a test enquiry and run it through the workspace's routing. */
export async function POST(request: Request) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  const limited = limitAI(request, "simulate");
  if (limited) return limited;
  const run = await ingestLead(workspace, generateFakeLead());
  return NextResponse.json({ run });
}
