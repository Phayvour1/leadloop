import "server-only";
import { sampleWorkspaceData, starterWorkspaceData } from "@/lib/seed";
import { workspaceStore } from "./stores";
import { WorkspaceRepository } from "./workspace-repository";

const globalForRepo = globalThis as unknown as { __llRepos?: Map<string, WorkspaceRepository> };
const repos = (globalForRepo.__llRepos ??= new Map());

export const isSampleWorkspace = (workspace: string) => workspace.startsWith("sample-");

/** The repository for one workspace. Sample workspaces start seeded; real ones start empty. */
export function getRepository(workspace: string): WorkspaceRepository {
  let repo = repos.get(workspace);
  if (!repo) {
    repo = new WorkspaceRepository(workspace, workspaceStore(), isSampleWorkspace(workspace) ? () => sampleWorkspaceData() : () => starterWorkspaceData());
    repos.set(workspace, repo);
    if (repos.size > 2000) repos.delete(repos.keys().next().value!);
  }
  return repo;
}

export { MAX_LEADS } from "./workspace-repository";
export type { Repository, WorkspaceData } from "./types";
