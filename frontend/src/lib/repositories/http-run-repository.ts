import type { Run, RunRepository } from "@understudy/domain";
import { ApiError, apiFetch } from "@/lib/api/client";

export const httpRunRepository: RunRepository = {
  async listByFlow(flowId) {
    const data = await apiFetch<{ runs: Run[] }>(`/runs/by-flow/${flowId}`);
    return data.runs;
  },

  async getById(runId) {
    try {
      const data = await apiFetch<{ run: Run }>(`/runs/${runId}`);
      return data.run;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },

  async save(run) {
    const data = await apiFetch<{ run: Run }>("/runs", {
      method: "POST",
      body: JSON.stringify(run),
    });
    return data.run;
  },

  async listRecent(limit = 20) {
    const data = await apiFetch<{ runs: Run[] }>(`/runs/recent?limit=${limit}`);
    return data.runs;
  },
};
