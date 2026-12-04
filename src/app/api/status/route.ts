import { NextResponse } from "next/server";

import { isLiveAI } from "@/lib/ai";
import { CLAUDE_MODEL } from "@/lib/ai/claude";
import { HEURISTIC_MODEL } from "@/lib/ai/heuristic";
import { unauthorized, workspaceOf } from "@/lib/api";

/** GET /api/status: which scoring engine this deployment uses. */
export async function GET(request: Request) {
  if (!workspaceOf(request)) return unauthorized();
  const live = isLiveAI();
  return NextResponse.json({ engine: live ? "claude" : "rules", model: live ? CLAUDE_MODEL : HEURISTIC_MODEL });
}
