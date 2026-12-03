import { connection } from "next/server";

import { isLiveAI } from "@/lib/ai";
import { CLAUDE_MODEL } from "@/lib/ai/claude";

/** Shows whether the workspace is running on Claude or the deterministic demo engine. */
export async function ModeBadge() {
  await connection();
  const live = isLiveAI();
  return live ? (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-moss/30 bg-moss/10 px-2.5 py-1 text-[12px] font-medium text-moss"
      title={`Qualification and drafting use ${CLAUDE_MODEL}`}
    >
      <span className="size-1.5 rounded-full bg-moss" /> Live AI · {CLAUDE_MODEL}
    </span>
  ) : (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[12px] font-medium text-muted"
      title="No ANTHROPIC_API_KEY set — using deterministic heuristic scoring and templated drafts"
    >
      <span className="size-1.5 rounded-full bg-warm" /> Demo mode
    </span>
  );
}
