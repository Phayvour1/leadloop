import type { Lead } from "@/lib/types";
import type { WorkspaceStore } from "./stores";
import type { Repository, WorkspaceData } from "./types";

const MAX_ATTEMPTS = 5;
/** Oldest leads drop off past this many, so one workspace can't grow without bound. */
export const MAX_LEADS = 500;
export const DATA_VERSION = 2;

const clone = <T,>(value: T): T => structuredClone(value);

/**
 * One workspace = one JSON document. Reads always go to the store (no instance cache,
 * so every serverless instance sees the same data); writes are serialised in-process
 * and retried on a revision conflict.
 */
export class WorkspaceRepository implements Repository {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly workspace: string,
    private readonly store: WorkspaceStore,
    private readonly seed: () => WorkspaceData,
  ) {}

  private async load(): Promise<{ data: WorkspaceData; rev: number | null }> {
    const found = await this.store.read(this.workspace);
    if (found && found.data.version === DATA_VERSION) return found;
    const data = this.seed();
    const rev = await this.store.write(this.workspace, data, found ? found.rev : null);
    if (rev === null) {
      const again = await this.store.read(this.workspace);
      if (again) return again;
    }
    return { data, rev };
  }

  private mutate<T>(fn: (data: WorkspaceData) => T): Promise<T> {
    const run = this.queue.then(async () => {
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        const { data, rev } = await this.load();
        const result = fn(data);
        if ((await this.store.write(this.workspace, data, rev)) !== null) return result;
      }
      throw new Error("The workspace is busy. Try again.");
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  /** Create the workspace with a specific starting state, if it doesn't exist yet. */
  async initialise(data: WorkspaceData) {
    const found = await this.store.read(this.workspace);
    if (!found) await this.store.write(this.workspace, data, null);
  }

  async listLeads() {
    const { data } = await this.load();
    return [...data.leads].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getLead(id: string) {
    const { data } = await this.load();
    return data.leads.find((l) => l.id === id);
  }

  createLead(lead: Lead) {
    return this.mutate((data) => {
      data.leads.unshift(clone(lead));
      if (data.leads.length > MAX_LEADS) data.leads.length = MAX_LEADS;
      return clone(lead);
    });
  }

  updateLead(id: string, updater: (lead: Lead) => Lead) {
    return this.mutate((data) => {
      const index = data.leads.findIndex((l) => l.id === id);
      if (index === -1) return undefined;
      const next = { ...updater(clone(data.leads[index])), id, updatedAt: new Date().toISOString() };
      data.leads[index] = next;
      return clone(next);
    });
  }

  deleteLead(id: string) {
    return this.mutate((data) => {
      const before = data.leads.length;
      data.leads = data.leads.filter((l) => l.id !== id);
      return data.leads.length !== before;
    });
  }

  async getSettings() {
    return (await this.load()).data.settings;
  }

  saveSettings(settings: WorkspaceData["settings"]) {
    return this.mutate((data) => {
      data.settings = clone(settings);
      return clone(settings);
    });
  }

  async getWorkflow() {
    return (await this.load()).data.workflow;
  }

  saveWorkflow(graph: WorkspaceData["workflow"]) {
    return this.mutate((data) => {
      data.workflow = { ...clone(graph), updatedAt: new Date().toISOString() };
      return clone(data.workflow);
    });
  }

  reset() {
    return this.mutate((data) => {
      Object.assign(data, this.seed());
    });
  }
}
