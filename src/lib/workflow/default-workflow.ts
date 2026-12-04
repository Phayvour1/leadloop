import type { WorkflowGraph } from "./types";

const COL = { hot: 0, warm: 300, cold: 600 };
const ROW = [0, 125, 250, 400, 525, 650];

/** The default routing every workspace starts with, laid out top-to-bottom. */
export const DEFAULT_WORKFLOW: WorkflowGraph = {
  id: "wf_inbound",
  name: "Inbound lead routing",
  updatedAt: new Date(0).toISOString(),
  nodes: [
    { id: "trigger", position: { x: COL.warm, y: ROW[0] }, config: { kind: "trigger", label: "New lead received", sources: "all" } },
    { id: "qualify", position: { x: COL.warm, y: ROW[1] }, config: { kind: "qualify", label: "Qualify & enrich", engine: "auto" } },
    { id: "branch", position: { x: COL.warm, y: ROW[2] }, config: { kind: "branch", label: "Route by score", hotThreshold: 75, warmThreshold: 45 } },

    { id: "hot_slack", position: { x: COL.hot, y: ROW[3] }, config: { kind: "action", action: "slack_alert", label: "Slack alert", target: "#sales-hot" } },
    { id: "hot_email", position: { x: COL.hot, y: ROW[4] }, config: { kind: "action", action: "send_email", label: "Reply + booking link", mode: "review" } },
    { id: "hot_crm", position: { x: COL.hot, y: ROW[5] }, config: { kind: "action", action: "create_crm_deal", label: "Create CRM deal", target: "Discovery stage" } },

    { id: "warm_email", position: { x: COL.warm, y: ROW[3] }, config: { kind: "action", action: "send_email", label: "Send personal reply", mode: "auto" } },
    { id: "warm_wait", position: { x: COL.warm, y: ROW[4] }, config: { kind: "wait", label: "Wait 2 days", days: 2 } },
    { id: "warm_sequence", position: { x: COL.warm, y: ROW[5] }, config: { kind: "action", action: "add_to_sequence", label: "Add to nurture sequence", target: "Warm nurture · 3 emails" } },

    { id: "cold_email", position: { x: COL.cold, y: ROW[3] }, config: { kind: "action", action: "send_email", label: "Send polite decline", mode: "auto" } },
    { id: "cold_archive", position: { x: COL.cold, y: ROW[4] }, config: { kind: "action", action: "archive", label: "Archive lead" } },
  ],
  edges: [
    { id: "e_trigger_qualify", source: "trigger", target: "qualify" },
    { id: "e_qualify_branch", source: "qualify", target: "branch" },
    { id: "e_branch_hot", source: "branch", target: "hot_slack", sourceHandle: "hot" },
    { id: "e_branch_warm", source: "branch", target: "warm_email", sourceHandle: "warm" },
    { id: "e_branch_cold", source: "branch", target: "cold_email", sourceHandle: "cold" },
    { id: "e_hot_1", source: "hot_slack", target: "hot_email" },
    { id: "e_hot_2", source: "hot_email", target: "hot_crm" },
    { id: "e_warm_1", source: "warm_email", target: "warm_wait" },
    { id: "e_warm_2", source: "warm_wait", target: "warm_sequence" },
    { id: "e_cold_1", source: "cold_email", target: "cold_archive" },
  ],
};
