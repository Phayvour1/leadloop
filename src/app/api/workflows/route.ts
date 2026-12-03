import { connection, NextResponse } from "next/server";

import { parseWith, readJson } from "@/lib/http";
import { getRepositories } from "@/lib/repo";
import { WorkflowGraphSchema } from "@/lib/validation";

export async function GET() {
  await connection();
  return NextResponse.json({ workflow: await getRepositories().workflows.get() });
}

/** PUT /api/workflows — save the edited graph. */
export async function PUT(request: Request) {
  const body = await readJson(request);
  if (!body.ok) return body.response;
  const parsed = parseWith(WorkflowGraphSchema, body.data);
  if (!parsed.ok) return parsed.response;
  const workflow = await getRepositories().workflows.save(parsed.data);
  return NextResponse.json({ workflow });
}
