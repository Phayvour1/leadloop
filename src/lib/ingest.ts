import "server-only";

import { getRepository } from "@/lib/repo";
import type { Lead, RawSubmission } from "@/lib/types";
import { createId } from "@/lib/utils";
import { executeWorkflow } from "@/lib/workflow/engine";
import type { WorkflowRun } from "@/lib/workflow/types";

/**
 * The single ingestion path shared by the inbound webhook, manual entry and
 * "Simulate a lead": store, run the workspace's workflow, persist the result.
 */
export async function ingestLead(workspace: string, raw: RawSubmission): Promise<WorkflowRun> {
  const repo = getRepository(workspace);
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
  await repo.createLead(lead);

  const [workflow, settings] = await Promise.all([repo.getWorkflow(), repo.getSettings()]);
  const run = await executeWorkflow(workflow, lead, { settings });
  await repo.updateLead(lead.id, () => run.lead);
  return run;
}
