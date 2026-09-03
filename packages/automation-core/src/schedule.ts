import type { Flow, Schedule, ScheduleService } from "@understudy/domain";

/** Deterministic next-run calculator for demo schedules. */
export class DemoScheduleService implements ScheduleService {
  computeNextRun(flow: Flow, from: Date = new Date()): Date | null {
    const { cadence, timeLocal } = flow.schedule;
    if (cadence === "manual" || flow.status === "paused") return null;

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

    applyLocalTime(next, timeLocal, flow.schedule);
    if (next <= from) {
      next.setDate(next.getDate() + (cadence === "weekly" ? 7 : 1));
      applyLocalTime(next, timeLocal, flow.schedule);
    }
    return next;
  }
}

function applyLocalTime(
  date: Date,
  timeLocal: string | undefined,
  schedule: Schedule,
): void {
  if (!timeLocal) {
    date.setHours(9, 0, 0, 0);
    return;
  }
  const [h, m] = timeLocal.split(":").map(Number);
  // Demo: treat timeLocal as wall clock in the runtime timezone.
  // Real adapter should use schedule.timezone.
  void schedule.timezone;
  date.setHours(h || 0, m || 0, 0, 0);
}
