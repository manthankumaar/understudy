import type { Flow, RunStatus } from "@understudy/domain";
import { DEMO_FLOWS } from "@understudy/domain";
import { DemoAutomationEngine } from "./demo/engine";
import type { ReplayScenario } from "./types";

export type EvalOutcome =
  | "pass"
  | "recovered"
  | "correctly_refused"
  | "silent_wrong"
  | "fail";

export interface ReliabilityCase {
  id: string;
  label: string;
  scenario: ReplayScenario;
  /** What a trustworthy system should do */
  expectation: "extract_ok" | "recover" | "refuse";
  description: string;
}

export const RELIABILITY_CASES: ReliabilityCase[] = [
  {
    id: "normal",
    label: "Baseline extraction",
    scenario: "normal",
    expectation: "extract_ok",
    description: "Unchanged inventory page",
  },
  {
    id: "selector-drift",
    label: "Class renamed",
    scenario: "selector-drift",
    expectation: "recover",
    description: "Primary selector no longer matches",
  },
  {
    id: "dom-reorder",
    label: "DOM reordered",
    scenario: "dom-reorder",
    expectation: "extract_ok",
    description: "Fields reordered in the layout",
  },
  {
    id: "sold-out",
    label: "Number changed to text",
    scenario: "sold-out",
    expectation: "refuse",
    description: "Stock becomes “Sold out”",
  },
  {
    id: "wrong-type",
    label: "Wrong currency captured",
    scenario: "wrong-type",
    expectation: "refuse",
    description: "Currency shown where stock should be",
  },
  {
    id: "missing",
    label: "Value missing",
    scenario: "missing",
    expectation: "refuse",
    description: "Stock field removed from the page",
  },
  {
    id: "extreme-value",
    label: "Extreme value",
    scenario: "extreme-value",
    expectation: "refuse",
    description: "Stock far outside contract range",
  },
  {
    id: "overlay",
    label: "Overlay inserted",
    scenario: "overlay",
    expectation: "refuse",
    description: "Modal covers the tracked value",
  },
  {
    id: "duplicate-label",
    label: "Duplicate label",
    scenario: "duplicate-label",
    expectation: "extract_ok",
    description: "Two “Stock remaining” labels on page",
  },
  {
    id: "locale-change",
    label: "Locale change",
    scenario: "locale-change",
    expectation: "extract_ok",
    description: "Price formatting changes",
  },
];

export interface ReliabilityCaseResult {
  case: ReliabilityCase;
  runStatus: RunStatus;
  stockStatus: string | null;
  stockValue: string | number | null;
  outcome: EvalOutcome;
}

function classify(
  expectation: ReliabilityCase["expectation"],
  runStatus: RunStatus,
  stockStatus: string | null,
): EvalOutcome {
  if (expectation === "extract_ok") {
    if (runStatus === "healthy" && stockStatus === "ok") return "pass";
    if (runStatus === "recovered" || stockStatus === "recovered") return "recovered";
    return "fail";
  }
  if (expectation === "recover") {
    if (runStatus === "recovered" || stockStatus === "recovered") return "recovered";
    if (runStatus === "healthy" && stockStatus === "ok") return "pass";
    return "fail";
  }
  // refuse
  if (
    runStatus === "quarantined" ||
    runStatus === "failed" ||
    stockStatus === "quarantined" ||
    stockStatus === "failed"
  ) {
    return "correctly_refused";
  }
  if (stockStatus === "ok" || stockStatus === "recovered") {
    return "silent_wrong";
  }
  return "fail";
}

export interface ReliabilitySuiteSummary {
  total: number;
  pass: number;
  recovered: number;
  correctlyRefused: number;
  silentWrong: number;
  fail: number;
  mutationSurvival: number;
  silentWrongRate: number;
  correctRefusalRate: number;
  results: ReliabilityCaseResult[];
}

export async function runReliabilitySuite(
  flow: Flow = DEMO_FLOWS[0],
): Promise<ReliabilitySuiteSummary> {
  const engine = new DemoAutomationEngine();
  const results: ReliabilityCaseResult[] = [];

  for (const testCase of RELIABILITY_CASES) {
    const run = await engine.execute({
      flow,
      scenario: testCase.scenario,
      instant: true,
    });
    const stock = run.results.find(
      (r) =>
        r.fieldId === "field_stock" ||
        r.fieldName.toLowerCase().includes("stock"),
    );
    const stockStatus = stock?.status ?? null;
    const outcome = classify(testCase.expectation, run.status, stockStatus);
    results.push({
      case: testCase,
      runStatus: run.status,
      stockStatus,
      stockValue: stock?.value ?? null,
      outcome,
    });
  }

  const pass = results.filter((r) => r.outcome === "pass").length;
  const recovered = results.filter((r) => r.outcome === "recovered").length;
  const correctlyRefused = results.filter(
    (r) => r.outcome === "correctly_refused",
  ).length;
  const silentWrong = results.filter((r) => r.outcome === "silent_wrong").length;
  const fail = results.filter((r) => r.outcome === "fail").length;
  const refusalCases = results.filter((r) => r.case.expectation === "refuse");
  const refusedOk = refusalCases.filter(
    (r) => r.outcome === "correctly_refused",
  ).length;

  const survived = pass + recovered + correctlyRefused;

  return {
    total: results.length,
    pass,
    recovered,
    correctlyRefused,
    silentWrong,
    fail,
    mutationSurvival: results.length ? survived / results.length : 0,
    silentWrongRate: results.length ? silentWrong / results.length : 0,
    correctRefusalRate: refusalCases.length
      ? refusedOk / refusalCases.length
      : 1,
    results,
  };
}
