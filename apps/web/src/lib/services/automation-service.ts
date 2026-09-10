import {
  createAutomationService,
  DemoScheduleService,
  type AutomationProgressEvent,
  type ReplayScenario,
} from "@understudy/automation-core";
import { supabaseFlowRepository } from "@/lib/repositories/supabase-flow-repository";
import { supabaseRunRepository } from "@/lib/repositories/supabase-run-repository";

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
  flows: supabaseFlowRepository,
  runs: supabaseRunRepository,
  schedule: new DemoScheduleService(),
  // Live pacing so Run now / Run again timestamps advance in the UI.
  instant: false,
  getScenario: () => getDemoScenario(),
});

export type { AutomationProgressEvent };
