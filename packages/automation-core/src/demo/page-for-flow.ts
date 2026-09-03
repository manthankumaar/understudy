import type { Flow, PlainLanguageStep } from "@understudy/domain";
import type { ElementSnapshot, ReplayScenario } from "../types";
import {
  buildGenericPage,
  buildSupplierPage,
  type DemoPageState,
} from "./scenarios";

/** Taught supplier demos often land as domain `localhost`. */
export function isSupplierLikeFlow(flow: Flow): boolean {
  if (flow.id === "flow_supplier_inventory") return true;
  if (flow.domain.includes("supplier")) return true;

  const haystack = [
    flow.name,
    flow.domain,
    ...flow.steps.map((s) => `${s.summary} ${s.technical?.url ?? ""}`),
    ...flow.trackedFields.map((f) => f.name),
  ]
    .join(" ")
    .toLowerCase();

  return (
    haystack.includes("/demo/supplier") ||
    haystack.includes("supplier") ||
    haystack.includes("mx master") ||
    haystack.includes("inventory") ||
    haystack.includes("stock")
  );
}

function enrichFromSteps(
  page: DemoPageState,
  steps: PlainLanguageStep[],
): DemoPageState {
  const elements = [...page.elements];
  const seen = new Set(
    elements.map((e) => `${e.selectorHint ?? ""}|${e.accessibleName ?? ""}`),
  );

  for (const step of steps) {
    const name =
      step.technical?.accessibleName ??
      step.summary.match(/[“"]([^”"]+)[”"]/)?.[1];
    const selectorHint = step.technical?.selectorHint;
    if (!name && !selectorHint) continue;

    const key = `${selectorHint ?? ""}|${name ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const snapshot: ElementSnapshot = {
      id: `taught_${step.id}`,
      text: name ?? step.summary,
      accessibleName: name,
      nearbyLabel: name,
      selectorHint,
      tagName: step.kind === "click" ? "a" : "span",
      clickable: step.kind === "click",
      visible: true,
    };
    elements.push(snapshot);
  }

  return { ...page, elements };
}

export function buildPageForFlow(
  flow: Flow,
  scenario: ReplayScenario,
): DemoPageState {
  const base = isSupplierLikeFlow(flow)
    ? buildSupplierPage(scenario)
    : buildGenericPage(flow.domain);
  return enrichFromSteps(base, flow.steps);
}
