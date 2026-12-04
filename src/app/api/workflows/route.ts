import { NextResponse } from "next/server";

import { unauthorized, workspaceOf } from "@/lib/api";
import { parseWith, readJson } from "@/lib/http";
import { getRepository } from "@/lib/repo";
import { WorkflowGraphSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  return NextResponse.json({ workflow: await getRepository(workspace).getWorkflow() });
}

/** PUT /api/workflows: save the edited graph. */
export async function PUT(request: Request) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = parseWith(WorkflowGraphSchema, body.data);
  if (!parsed.ok) return parsed.response;
  const workflow = await getRepository(workspace).saveWorkflow(parsed.data);
  return NextResponse.json({ workflow });
}
