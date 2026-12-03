import "server-only";

import { getRepositories } from "@/lib/repo";
import type { Lead, RawSubmission } from "@/lib/types";
import { createId } from "@/lib/utils";
import { executeWorkflow } from "@/lib/workflow/engine";
import type { WorkflowRun } from "@/lib/workflow/types";

/**
 * The single ingestion path shared by the public webhook and the
 * "Simulate incoming lead" button: store → run workflow → persist result.
 */
export async function ingestLead(raw: RawSubmission): Promise<WorkflowRun> {
  const { leads, settings, workflows } = getRepositories();
  const now = new Date().toISOString();
  const lead: Lead = {
    id: createId("lead_"),
    raw,
    stage: "new",
    timeline: [
      {
        id: createId("ev_"),
        at: now,
        kind: "received",
        title: `Received via ${raw.source.replace("_", " ")}`,
        detail: raw.company ?? raw.email,
        actor: "automation",
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
  await leads.create(lead);

  const run = await executeWorkflow(await workflows.get(), lead, { settings: await settings.get() });
  await leads.update(lead.id, () => run.lead);
  return run;
}
