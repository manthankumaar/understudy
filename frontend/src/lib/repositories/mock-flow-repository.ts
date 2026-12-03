import type { Flow, FlowRepository } from "@understudy/domain";
import {
  DEMO_FLOWS,
  FLOW_STORAGE_KEY,
  nextRunAfterResume,
  statusAfterResume,
} from "@understudy/domain";

function seed(): Flow[] {
  return structuredClone(DEMO_FLOWS);
}

function read(): Flow[] {
  if (typeof window === "undefined") return seed();
  const raw = window.localStorage.getItem(FLOW_STORAGE_KEY);
  if (!raw) {
    const initial = seed();
    window.localStorage.setItem(FLOW_STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw) as Flow[];
  } catch {
    return seed();
  }
}

function write(flows: Flow[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(FLOW_STORAGE_KEY, JSON.stringify(flows));
}

/** Legacy localStorage FlowRepository — unused by product path (kept for offline experiments). */
export const mockFlowRepository: FlowRepository = {
  async list() {
    return read();
  },
  async getById(id) {
    return read().find((f) => f.id === id) ?? null;
  },
  async save(flow) {
    const flows = read();
    const idx = flows.findIndex((f) => f.id === flow.id);
    if (idx >= 0) flows[idx] = flow;
    else flows.unshift(flow);
    write(flows);
    return flow;
  },
  async delete(id) {
    write(read().filter((f) => f.id !== id));
  },
  async pause(id) {
    const flows = read();
    const flow = flows.find((f) => f.id === id);
    if (!flow) throw new Error("Flow not found");
    flow.status = "paused";
    flow.nextRunAt = null;
    write(flows);
    return flow;
  },
  async resume(id) {
    const flows = read();
    const flow = flows.find((f) => f.id === id);
    if (!flow) throw new Error("Flow not found");
    if (flow.status !== "paused") return flow;
    flow.status = statusAfterResume(flow);
    const next = nextRunAfterResume(flow.schedule);
    flow.nextRunAt = next ? next.toISOString() : null;
    write(flows);
    return flow;
  },
};
