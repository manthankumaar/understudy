import type { Flow, Run } from "@understudy/domain";

export type FlowRow = {
  id: string;
  user_id: string;
  name: string;
  domain: string;
  status: Flow["status"];
  schedule: Flow["schedule"];
  tracked_fields: Flow["trackedFields"];
  steps: Flow["steps"];
  created_at: string;
  last_run_at: string | null;
  next_run_at: string | null;
  success_rate: number;
  last_change_summary: string | null;
  is_demo_seed?: boolean;
};

export type RunRow = {
  id: string;
  user_id: string;
  flow_id: string;
  status: Run["status"];
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  summary: string | null;
  steps: Run["steps"];
  results: Run["results"];
};

export function flowToRow(
  flow: Flow,
  userId: string,
  opts?: { isDemoSeed?: boolean },
): Omit<FlowRow, "user_id"> & { user_id: string } {
  return {
    id: flow.id,
    user_id: userId,
    name: flow.name,
    domain: flow.domain,
    status: flow.status,
    schedule: flow.schedule,
    tracked_fields: flow.trackedFields,
    steps: flow.steps,
    created_at: flow.createdAt,
    last_run_at: flow.lastRunAt,
    next_run_at: flow.nextRunAt,
    success_rate: flow.successRate,
    last_change_summary: flow.lastChangeSummary ?? null,
    is_demo_seed: opts?.isDemoSeed ?? false,
  };
}

export function rowToFlow(row: FlowRow): Flow {
  return {
    id: row.id,
    name: row.name,
    domain: row.domain,
    status: row.status,
    schedule: row.schedule,
    trackedFields: row.tracked_fields ?? [],
    steps: row.steps ?? [],
    createdAt: row.created_at,
    lastRunAt: row.last_run_at,
    nextRunAt: row.next_run_at,
    successRate: row.success_rate,
    lastChangeSummary: row.last_change_summary ?? undefined,
  };
}

export function runToRow(run: Run, userId: string): RunRow {
  return {
    id: run.id,
    user_id: userId,
    flow_id: run.flowId,
    status: run.status,
    started_at: run.startedAt,
    completed_at: run.completedAt,
    duration_ms: run.durationMs,
    summary: run.summary ?? null,
    steps: run.steps,
    results: run.results,
  };
}

export function rowToRun(row: RunRow): Run {
  return {
    id: row.id,
    flowId: row.flow_id,
    status: row.status,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    durationMs: row.duration_ms,
    steps: row.steps ?? [],
    results: row.results ?? [],
    summary: row.summary ?? undefined,
  };
}
