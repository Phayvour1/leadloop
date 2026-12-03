import type { Lead, Tier } from "@/lib/types";

/**
 * A workflow is a small directed graph. It is stored as plain JSON so the same
 * shape can be rendered by React Flow on the client and executed by the engine
 * on the server.
 */

export type ActionKind =
  | "send_email"
  | "slack_alert"
  | "create_crm_deal"
  | "add_to_sequence"
  | "book_call"
  | "archive";

export interface TriggerConfig {
  kind: "trigger";
  label: string;
  sources: "all" | string[];
}

export interface QualifyConfig {
  kind: "qualify";
  label: string;
  /** Use Claude when available, otherwise the deterministic heuristic scorer. */
  engine: "auto" | "heuristic";
}

export interface BranchConfig {
  kind: "branch";
  label: string;
  hotThreshold: number;
  warmThreshold: number;
}

export interface WaitConfig {
  kind: "wait";
  label: string;
  days: number;
}

export interface ActionConfig {
  kind: "action";
  action: ActionKind;
  label: string;
  /** Free-form, action-specific settings (channel, sequence name, CRM pipeline...). */
  target?: string;
  /** For send_email: send automatically or leave as a draft for human review. */
  mode?: "auto" | "review";
}

export type WorkflowNodeConfig =
  | TriggerConfig
  | QualifyConfig
  | BranchConfig
  | WaitConfig
  | ActionConfig;

export interface WorkflowNode {
  id: string;
  position: { x: number; y: number };
  config: WorkflowNodeConfig;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  /** Branch nodes route through a tier handle. */
  sourceHandle?: Tier | null;
}

export interface WorkflowGraph {
  id: string;
  name: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  updatedAt: string;
}

export type StepStatus = "done" | "scheduled" | "skipped" | "pending_review" | "error";

export interface WorkflowStep {
  nodeId: string;
  edgeId?: string;
  kind: WorkflowNodeConfig["kind"];
  label: string;
  status: StepStatus;
  message: string;
  /** Simulated offset from run start, e.g. a "Wait 2 days" node pushes later steps out. */
  offsetMinutes: number;
  durationMs: number;
}

export interface WorkflowRun {
  id: string;
  workflowId: string;
  leadId: string;
  startedAt: string;
  steps: WorkflowStep[];
  lead: Lead;
}
