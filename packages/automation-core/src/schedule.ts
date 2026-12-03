import { nextRunAfterResume, type Flow, type ScheduleService } from "@understudy/domain";

/** Deterministic next-run calculator for demo schedules. */
export class DemoScheduleService implements ScheduleService {
  computeNextRun(flow: Flow, from: Date = new Date()): Date | null {
    if (flow.schedule.cadence === "manual" || flow.status === "paused") return null;
    return nextRunAfterResume(flow.schedule, from);
  }
}
