import { NextResponse } from "next/server";

import { limitAI } from "@/lib/http";
import { resetJsonStore } from "@/lib/repo";

/** POST /api/reset — restore the seeded demo data. */
export async function POST(request: Request) {
  const limited = limitAI(request, "reset");
  if (limited) return limited;
  resetJsonStore();
  return NextResponse.json({ ok: true });
}
