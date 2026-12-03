import "server-only";

import fs from "node:fs";
import path from "node:path";

import { DEFAULT_SETTINGS } from "@/lib/defaults";
import { buildSeedLeads } from "@/lib/seed";
import type { Lead, Settings } from "@/lib/types";
import { DEFAULT_WORKFLOW } from "@/lib/workflow/default-workflow";
import type { WorkflowGraph } from "@/lib/workflow/types";
import type { Repositories } from "./repository";

/**
 * A tiny JSON-file store behind the repository interfaces.
 *
 * - Local dev: persists to `.data/leadloop.json` in the project.
 * - Serverless (Vercel): falls back to `/tmp`, i.e. resets on cold start — fine for a demo.
 * - Seeds the 40 demo leads on first access.
 */

const STORE_VERSION = 1;
const MAX_LEADS = 500;

interface StoreShape {
  version: number;
  leads: Lead[];
  settings: Settings;
  workflow: WorkflowGraph;
}

function dataDir() {
  if (process.env.LEADLOOP_DATA_DIR) return process.env.LEADLOOP_DATA_DIR;
  if (process.env.VERCEL) return "/tmp/leadloop";
  return path.join(process.cwd(), ".data");
}

function dataFile() {
  return path.join(dataDir(), "leadloop.json");
}

const globalStore = globalThis as unknown as { __leadloopStore?: StoreShape };

function freshStore(): StoreShape {
  return {
    version: STORE_VERSION,
    leads: buildSeedLeads(),
    settings: structuredClone(DEFAULT_SETTINGS),
    workflow: { ...structuredClone(DEFAULT_WORKFLOW), updatedAt: new Date().toISOString() },
  };
}

function load(): StoreShape {
  if (globalStore.__leadloopStore) return globalStore.__leadloopStore;
  let store: StoreShape | undefined;
  try {
    const parsed = JSON.parse(fs.readFileSync(dataFile(), "utf8")) as StoreShape;
    if (parsed.version === STORE_VERSION) store = parsed;
  } catch {
    // first run or unreadable file → reseed
  }
  store ??= freshStore();
  globalStore.__leadloopStore = store;
  persist(store);
  return store;
}

function persist(store: StoreShape) {
  try {
    fs.mkdirSync(dataDir(), { recursive: true });
    const tmp = `${dataFile()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store));
    fs.renameSync(tmp, dataFile());
  } catch (error) {
    // Read-only filesystem: keep working in memory.
    console.warn("[leadloop] could not persist store:", (error as Error).message);
  }
}

const clone = <T,>(value: T): T => structuredClone(value);

export function createJsonRepositories(): Repositories {
  return {
    leads: {
      async list() {
        return clone(load().leads).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
      async get(id) {
        const lead = load().leads.find((l) => l.id === id);
        return lead ? clone(lead) : undefined;
      },
      async create(lead) {
        const store = load();
        store.leads.unshift(clone(lead));
        if (store.leads.length > MAX_LEADS) store.leads.length = MAX_LEADS;
        persist(store);
        return clone(lead);
      },
      async update(id, updater) {
        const store = load();
        const index = store.leads.findIndex((l) => l.id === id);
        if (index === -1) return undefined;
        const next = { ...updater(clone(store.leads[index])), updatedAt: new Date().toISOString() };
        store.leads[index] = next;
        persist(store);
        return clone(next);
      },
    },
    settings: {
      async get() {
        return clone(load().settings);
      },
      async save(settings) {
        const store = load();
        store.settings = clone(settings);
        persist(store);
        return clone(settings);
      },
    },
    workflows: {
      async get() {
        return clone(load().workflow);
      },
      async save(graph) {
        const store = load();
        store.workflow = { ...clone(graph), updatedAt: new Date().toISOString() };
        persist(store);
        return clone(store.workflow);
      },
    },
  };
}

/** Reset the demo data (used by the "Reset demo" action). */
export function resetJsonStore() {
  const store = freshStore();
  globalStore.__leadloopStore = store;
  persist(store);
}
