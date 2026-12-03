import type { Flow, FlowRepository } from "@understudy/domain";
import { ApiError, apiFetch } from "@/lib/api/client";

export const httpFlowRepository: FlowRepository = {
  async list() {
    const data = await apiFetch<{ flows: Flow[] }>("/flows");
    return data.flows;
  },

  async getById(id) {
    try {
      const data = await apiFetch<{ flow: Flow }>(`/flows/${id}`);
      return data.flow;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },

  async save(flow) {
    // POST upserts (on conflict user_id,id)
    const data = await apiFetch<{ flow: Flow }>("/flows", {
      method: "POST",
      body: JSON.stringify(flow),
    });
    return data.flow;
  },

  async delete(id) {
    await apiFetch(`/flows/${id}`, { method: "DELETE" });
  },

  async pause(id) {
    const data = await apiFetch<{ flow: Flow }>(`/flows/${id}/pause`, {
      method: "POST",
    });
    return data.flow;
  },

  async resume(id) {
    const data = await apiFetch<{ flow: Flow }>(`/flows/${id}/resume`, {
      method: "POST",
    });
    return data.flow;
  },
};
