import type { Lead, Settings } from "@/lib/types";
import type { WorkflowGraph } from "@/lib/workflow/types";

/** One workspace's data, stored as a single JSON document. */
export interface WorkspaceData {
  version: number;
  leads: Lead[];
  settings: Settings;
  workflow: WorkflowGraph;
}

/**
 * Persistence boundary for one workspace. Routes get an instance from
 * getRepository(workspaceId); nothing can read across workspaces.
 */
export interface Repository {
  listLeads(): Promise<Lead[]>;
  getLead(id: string): Promise<Lead | undefined>;
  createLead(lead: Lead): Promise<Lead>;
  updateLead(id: string, updater: (lead: Lead) => Lead): Promise<Lead | undefined>;
  deleteLead(id: string): Promise<boolean>;

  getSettings(): Promise<Settings>;
  saveSettings(settings: Settings): Promise<Settings>;

  getWorkflow(): Promise<WorkflowGraph>;
  saveWorkflow(graph: WorkflowGraph): Promise<WorkflowGraph>;

  /** Put the workspace back to its starting state. */
  reset(): Promise<void>;
}
