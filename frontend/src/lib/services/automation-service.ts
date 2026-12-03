import {
  createAutomationService,
  DemoAutomationEngine,
  DemoBrowserDriver,
  DemoScheduleService,
  buildPageForFlow,
  isSupplierLikeFlow,
  type AutomationProgressEvent,
  type ReplayScenario,
} from "@understudy/automation-core";
import { httpFlowRepository } from "@/lib/repositories/http-flow-repository";
import { httpRunRepository } from "@/lib/repositories/http-run-repository";
import { ExtensionBrowserDriver } from "@/lib/extension-browser-driver";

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
  engine: new DemoAutomationEngine((flow, scenario) => {
    const useLiveReplay =
      flow.id.startsWith("flow_taught_") && !isSupplierLikeFlow(flow);
    if (useLiveReplay) {
      return new ExtensionBrowserDriver();
    }
    return new DemoBrowserDriver(buildPageForFlow(flow, scenario));
  }),
});

export type { AutomationProgressEvent };
