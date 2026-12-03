import type { Flow, Run, UserProfile } from "@understudy/domain";

export type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  onboarded: boolean;
  workspace_seeded: boolean;
  password_hash: string | null;
  google_sub?: string | null;
  email_verified_at?: Date | string | null;
  created_at: Date | string;
};

export type FlowRow = {
  id: string;
  user_id: string;
  name: string;
  domain: string;
  status: Flow["status"];
  schedule: Flow["schedule"];
  tracked_fields: Flow["trackedFields"];
  steps: Flow["steps"];
  created_at: Date | string;
  last_run_at: Date | string | null;
  next_run_at: Date | string | null;
  success_rate: number;
  last_change_summary: string | null;
  is_demo_seed?: boolean;
};

export type RunRow = {
  id: string;
  user_id: string;
  flow_id: string;
  status: Run["status"];
  started_at: Date | string;
  completed_at: Date | string | null;
  duration_ms: number | null;
  summary: string | null;
  steps: Run["steps"];
  results: Run["results"];
};

function iso(value: Date | string | null | undefined): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  return value;
}

export function rowToProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email ?? "",
    name: row.full_name ?? row.email?.split("@")[0] ?? "User",
    avatarUrl: row.avatar_url ?? undefined,
    isDemo: false,
    onboarded: row.onboarded,
    createdAt: iso(row.created_at) ?? new Date().toISOString(),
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
    createdAt: iso(row.created_at) ?? new Date().toISOString(),
    lastRunAt: iso(row.last_run_at),
    nextRunAt: iso(row.next_run_at),
    successRate: Number(row.success_rate),
    lastChangeSummary: row.last_change_summary ?? undefined,
  };
}

export function rowToRun(row: RunRow): Run {
  return {
    id: row.id,
    flowId: row.flow_id,
    status: row.status,
    startedAt: iso(row.started_at) ?? new Date().toISOString(),
    completedAt: iso(row.completed_at),
    durationMs: row.duration_ms,
    steps: row.steps ?? [],
    results: row.results ?? [],
    summary: row.summary ?? undefined,
  };
}
