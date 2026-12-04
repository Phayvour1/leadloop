import { NextResponse } from "next/server";

import { unauthorized, workspaceOf } from "@/lib/api";
import { generateFakeLead } from "@/lib/fake-lead";
import { limitAI, parseWith, readJson } from "@/lib/http";
import { getRepository } from "@/lib/repo";
import type { Lead } from "@/lib/types";
import { createId } from "@/lib/utils";
import { TestRunSchema } from "@/lib/validation";
import { executeWorkflow } from "@/lib/workflow/engine";

/** POST /api/workflows/test-run: dry-run the (possibly unsaved) graph against a test enquiry. Nothing is stored. */
export async function POST(request: Request) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  const limited = limitAI(request, "test-run");
  if (limited) return limited;

  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = parseWith(TestRunSchema, body.data);
  if (!parsed.ok) return parsed.response;

  const { graph, sampleTier } = parsed.data;
  const raw = generateFakeLead({ tier: sampleTier === "random" ? undefined : sampleTier });
  const now = new Date().toISOString();
  const lead: Lead = { id: createId("test_"), raw, stage: "new", timeline: [], createdAt: now, updatedAt: now };

  const run = await executeWorkflow(graph, lead, { settings: await getRepository(workspace).getSettings() });
  return NextResponse.json({ run });
}
