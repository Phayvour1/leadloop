import "server-only";

import type { EmailDraft, IcpProfile, Lead, Qualification, RawSubmission, Settings } from "@/lib/types";
import { describeClaudeError, draftWithClaude, isLiveAI, qualifyWithClaude } from "./claude";
import { heuristicQualify } from "./heuristic";
import { templateDraft, type DraftVariant } from "./templates";

export { isLiveAI } from "./claude";
export type { DraftVariant } from "./templates";

/**
 * Public AI entry points. Each one prefers Claude when a key is configured and
 * degrades gracefully to the deterministic engine — the UI never sees an error.
 */

export async function qualifyLead(
  raw: RawSubmission,
  icp: IcpProfile,
  options: { engine?: "auto" | "heuristic" } = {},
): Promise<Qualification> {
  if (options.engine !== "heuristic" && isLiveAI()) {
    try {
      return await qualifyWithClaude(raw, icp);
    } catch (error) {
      console.warn(`[leadloop] Claude qualification failed, using heuristic: ${describeClaudeError(error)}`);
    }
  }
  return heuristicQualify(raw, icp);
}

export async function draftReply(
  lead: Lead,
  settings: Settings,
  variant: DraftVariant = "initial",
  current?: EmailDraft,
): Promise<EmailDraft> {
  if (isLiveAI()) {
    try {
      return await draftWithClaude(lead, settings, variant, current);
    } catch (error) {
      console.warn(`[leadloop] Claude drafting failed, using template: ${describeClaudeError(error)}`);
    }
  }
  return templateDraft(lead, settings, variant, current);
}
