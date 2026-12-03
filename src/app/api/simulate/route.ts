import { NextResponse } from "next/server";

import { generateFakeLead } from "@/lib/fake-lead";
import { limitAI } from "@/lib/http";
import { ingestLead } from "@/lib/ingest";

/** POST /api/simulate — generate a fictional lead and run it through the live workflow. */
export async function POST(request: Request) {
  const limited = limitAI(request, "simulate");
  if (limited) return limited;
  const run = await ingestLead(generateFakeLead());
  return NextResponse.json({ run });
}
