import type { Flow, FlowStatus, Schedule } from "./types";

const FIELD_STATUS_PRIORITY: Exclude<FlowStatus, "paused" | "healthy">[] = [
  "quarantined",
  "needs_attention",
  "recovered",
  "stale",
];

export function statusAfterResume(
  flow: Pick<Flow, "trackedFields">,
): Exclude<FlowStatus, "paused"> {
  for (const status of FIELD_STATUS_PRIORITY) {
    if (flow.trackedFields.some((field) => field.status === status)) {
      return status;
    }
  }
  return "healthy";
}

/** Next scheduled run, ignoring paused status (used when resuming). */
export function nextRunAfterResume(
  schedule: Schedule,
  from: Date = new Date(),
): Date | null {
  const { cadence, timeLocal } = schedule;
  if (cadence === "manual") return null;

  const next = new Date(from);
  if (cadence === "hourly") {
    next.setHours(next.getHours() + 1, 0, 0, 0);
    return next;
  }

  if (cadence === "weekly") {
    next.setDate(next.getDate() + 7);
  } else {
    next.setDate(next.getDate() + 1);
  }

  applyLocalTime(next, timeLocal);
  if (next <= from) {
    next.setDate(next.getDate() + (cadence === "weekly" ? 7 : 1));
    applyLocalTime(next, timeLocal);
  }
  return next;
}

function applyLocalTime(date: Date, timeLocal: string | undefined): void {
  if (!timeLocal) {
    date.setHours(9, 0, 0, 0);
    return;
  }
  const [h, m] = timeLocal.split(":").map(Number);
  date.setHours(h || 0, m || 0, 0, 0);
}
