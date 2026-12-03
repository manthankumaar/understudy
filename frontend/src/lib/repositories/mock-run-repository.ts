import type { Run, RunRepository } from "@understudy/domain";
import { DEMO_RUNS, RUN_STORAGE_KEY } from "@understudy/domain";

function seed(): Run[] {
  return structuredClone(DEMO_RUNS);
}

function read(): Run[] {
  if (typeof window === "undefined") return seed();
  const raw = window.localStorage.getItem(RUN_STORAGE_KEY);
  if (!raw) {
    const initial = seed();
    window.localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw) as Run[];
  } catch {
    return seed();
  }
}

function write(runs: Run[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(runs));
}

/** Legacy localStorage RunRepository — unused by product path (kept for offline experiments). */
export const mockRunRepository: RunRepository = {
  async listByFlow(flowId) {
    return read()
      .filter((r) => r.flowId === flowId)
      .sort((a, b) => +new Date(b.startedAt) - +new Date(a.startedAt));
  },
  async getById(runId) {
    return read().find((r) => r.id === runId) ?? null;
  },
  async save(run) {
    const runs = read();
    const idx = runs.findIndex((r) => r.id === run.id);
    if (idx >= 0) runs[idx] = run;
    else runs.unshift(run);
    write(runs);
    return run;
  },
  async listRecent(limit = 20) {
    return read()
      .sort((a, b) => +new Date(b.startedAt) - +new Date(a.startedAt))
      .slice(0, limit);
  },
};
