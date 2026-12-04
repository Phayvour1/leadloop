import { NextResponse } from "next/server";

import { unauthorized, workspaceOf } from "@/lib/api";
import { jsonError, limitAI } from "@/lib/http";
import { getRepository, isSampleWorkspace } from "@/lib/repo";

/** POST /api/workspace/reset: put a sample workspace back to how it started. */
export async function POST(request: Request) {
  const workspace = workspaceOf(request);
  if (!workspace) return unauthorized();
  if (!isSampleWorkspace(workspace)) return jsonError(403, "Only the sample workspace can be reset.");
  const limited = limitAI(request, "reset");
  if (limited) return limited;
  await getRepository(workspace).reset();
  return NextResponse.json({ ok: true });
}
