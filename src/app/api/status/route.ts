import { connection, NextResponse } from "next/server";

import { isLiveAI } from "@/lib/ai";
import { CLAUDE_MODEL } from "@/lib/ai/claude";

/** GET /api/status — is the app running with Claude or in demo mode? */
export async function GET() {
  await connection();
  const live = isLiveAI();
  return NextResponse.json({ mode: live ? "live" : "demo", model: live ? CLAUDE_MODEL : "leadloop-heuristic-v1" });
}
