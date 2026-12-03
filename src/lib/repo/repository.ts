import type { Lead, Settings } from "@/lib/types";
import type { WorkflowGraph } from "@/lib/workflow/types";

/**
 * Persistence boundary. The app only talks to these interfaces, so the JSON
 * file store can be swapped for Postgres / SQLite / Supabase without touching
 * route handlers or UI.
 */
export interface LeadRepository {
  list(): Promise<Lead[]>;
  get(id: string): Promise<Lead | undefined>;
  create(lead: Lead): Promise<Lead>;
  update(id: string, updater: (lead: Lead) => Lead): Promise<Lead | undefined>;
}

export interface SettingsRepository {
  get(): Promise<Settings>;
  save(settings: Settings): Promise<Settings>;
}

export interface WorkflowRepository {
  get(): Promise<WorkflowGraph>;
  save(graph: WorkflowGraph): Promise<WorkflowGraph>;
}

export interface Repositories {
  leads: LeadRepository;
  settings: SettingsRepository;
  workflows: WorkflowRepository;
}
