import {
  createAutomationService,
  DemoScheduleService,
  type AutomationProgressEvent,
  type ReplayScenario,
} from "@understudy/automation-core";
import { httpFlowRepository } from "@/lib/repositories/http-flow-repository";
import { httpRunRepository } from "@/lib/repositories/http-run-repository";

const SCENARIO_KEY = "understudy.demoScenario";

export function getDemoScenario(): ReplayScenario {
  if (typeof window === "undefined") return "normal";
  const raw = window.localStorage.getItem(SCENARIO_KEY);
  if (
    raw === "normal" ||
    raw === "selector-drift" ||
    raw === "dom-reorder" ||
    raw === "overlay" ||
    raw === "sold-out" ||
    raw === "wrong-type" ||
    raw === "missing" ||
    raw === "extreme-value" ||
    raw === "duplicate-label" ||
    raw === "locale-change"
  ) {
    return raw;
  }
  return "normal";
}

export function setDemoScenario(scenario: ReplayScenario): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SCENARIO_KEY, scenario);
}

export const automationService = createAutomationService({
  flows: httpFlowRepository,
  runs: httpRunRepository,
  schedule: new DemoScheduleService(),
  instant: false,
  getScenario: () => getDemoScenario(),
});

export type { AutomationProgressEvent };
