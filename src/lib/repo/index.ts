import "server-only";

import { createJsonRepositories } from "./json-store";
import type { Repositories } from "./repository";

export type { LeadRepository, Repositories, SettingsRepository, WorkflowRepository } from "./repository";
export { resetJsonStore } from "./json-store";

let repos: Repositories | null = null;

/** Single access point for persistence. Swap the implementation here. */
export function getRepositories(): Repositories {
  repos ??= createJsonRepositories();
  return repos;
}
