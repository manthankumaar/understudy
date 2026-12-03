import type {
  ExtractedResult,
  Flow,
  PlainLanguageStep,
  Run,
  RunStep,
  TrackedField,
} from "@understudy/domain";
import { extractTrackedField } from "../extract";
import {
  assembleRun,
  buildRunStep,
  createRunId,
} from "../run-builder";
import type {
  AutomationEngine,
  BrowserDriver,
  ExecuteFlowInput,
  ReplayScenario,
  StepOutcome,
  TargetLocator,
} from "../types";
import { DemoBrowserDriver } from "./page-driver";
import { buildPageForFlow, isSupplierLikeFlow } from "./page-for-flow";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function quotedName(summary: string): string | undefined {
  const match = summary.match(/[“"]([^”"]+)[”"]/);
  return match?.[1];
}

function locatorFromStep(step: PlainLanguageStep): TargetLocator {
  const fromSummary = quotedName(step.summary);
  return {
    selectorHint: step.technical?.selectorHint,
    accessibleName: step.technical?.accessibleName ?? fromSummary,
    nearbyLabel: step.technical?.nearbyLabel ?? fromSummary,
    url: step.technical?.url,
    summaryHint: step.summary,
  };
}

function fieldForExtractStep(
  flow: Flow,
  step: PlainLanguageStep,
  usedFieldIds: Set<string>,
): TrackedField | undefined {
  const quoted = quotedName(step.summary);
  if (quoted) {
    const byName = flow.trackedFields.find(
      (f) =>
        !usedFieldIds.has(f.id) &&
        f.name.toLowerCase() === quoted.toLowerCase(),
    );
    if (byName) return byName;
  }
  return flow.trackedFields.find((f) => !usedFieldIds.has(f.id));
}

function guessSelectorForField(flow: Flow, field: TrackedField): string | undefined {
  if (flow.id === "flow_supplier_inventory") {
    if (field.id === "field_stock") return "js-stock-remaining";
    if (field.id === "field_price") return "js-price";
  }
  if (!isSupplierLikeFlow(flow)) return undefined;
  const name = field.name.toLowerCase();
  if (name.includes("stock") || name.includes("qty")) return "js-stock-remaining";
  if (name.includes("price")) return "js-price";
  return undefined;
}

/**
 * Scenario-driven automation engine.
 * Uses BrowserDriver abstractions so a real Chrome driver can replace the demo later.
 */
export class DemoAutomationEngine implements AutomationEngine {
  constructor(private readonly driverFactory?: (flow: Flow, scenario: ReplayScenario) => BrowserDriver) {}

  async execute(input: ExecuteFlowInput): Promise<Run> {
    const scenario = input.scenario ?? "normal";
    const flow = input.flow;
    const runId = createRunId();
    const startedAt = new Date().toISOString();
    const driver =
      this.driverFactory?.(flow, scenario) ??
      new DemoBrowserDriver(buildPageForFlow(flow, scenario));

    input.onProgress?.({
      type: "run_started",
      runId,
      flowId: flow.id,
      scenario,
    });

    const runSteps: RunStep[] = [];
    const results: ExtractedResult[] = [];
    const usedFieldIds = new Set<string>();
    let aborted = false;

    try {
      for (const step of [...flow.steps].sort((a, b) => a.order - b.order)) {
        input.onProgress?.({ type: "step_started", step });
        const stepStarted = new Date().toISOString();
        // Short think-time so the running step is visible before completion.
        if (!input.instant) await sleep(280);

        const outcome = await this.runStep(step, flow, driver, usedFieldIds, results);
        const stepCompleted = new Date().toISOString();
        const runStep = buildRunStep(step, outcome, {
          startedAt: stepStarted,
          completedAt: stepCompleted,
        });
        runSteps.push(runStep);
        input.onProgress?.({ type: "step_completed", step: runStep });

        if (outcome.extracted) {
          results.push(outcome.extracted);
          usedFieldIds.add(outcome.extracted.fieldId);
          input.onProgress?.({
            type: "field_extracted",
            result: outcome.extracted,
          });
        }

        if (outcome.status === "failed" && step.kind !== "extract") {
          aborted = true;
          break;
        }

        // Pace between steps so timestamps advance in the live timeline.
        if (!input.instant && !aborted) await sleep(420);
      }

      // Only backfill missing extracts when the path completed.
      if (!aborted) {
        for (const field of flow.trackedFields) {
          if (usedFieldIds.has(field.id)) continue;
          const { raw, find } = await driver.extractText({
            accessibleName: field.name,
            nearbyLabel: field.name,
            expectedType: field.type,
            selectorHint: `js-${field.id}`,
          });
          const extracted = extractTrackedField({ field, raw, find });
          results.push(extracted);
          usedFieldIds.add(field.id);
          input.onProgress?.({ type: "field_extracted", result: extracted });
        }
      }

      const completedAt = new Date().toISOString();
      const run = assembleRun({
        runId,
        flow,
        startedAt,
        completedAt,
        steps: runSteps,
        results,
      });
      input.onProgress?.({ type: "run_completed", run });
      return run;
    } finally {
      try {
        await driver.dispose?.();
      } catch {
        // Live tab cleanup must not hide the run result.
      }
    }
  }

  private async runStep(
    step: PlainLanguageStep,
    flow: Flow,
    driver: BrowserDriver,
    usedFieldIds: Set<string>,
    _results: ExtractedResult[],
  ): Promise<StepOutcome> {
    if (step.kind === "navigate") {
      const url =
        step.technical?.url ?? `https://${flow.domain}/`;
      await driver.navigate(url);
      return { status: "success", detail: `Opened ${flow.domain}` };
    }

    if (step.kind === "click") {
      const find = await driver.click(locatorFromStep(step));
      if (!find.element) {
        return {
          status: "failed",
          detail:
            find.failureReason ??
            `Couldn’t find “${locatorFromStep(step).accessibleName ?? step.summary}” on the page`,
        };
      }
      if (find.recovered && find.recoverySignals && find.confidence != null) {
        return {
          status: "recovered",
          detail: "Click target recovered via alternate signals",
          recovery: {
            summary: "Recovered automatically",
            originalMatch: "Primary selector no longer matched",
            confidence: find.confidence,
            recoveredUsing: find.recoverySignals,
          },
        };
      }
      return { status: "success" };
    }

    // extract
    const field = fieldForExtractStep(flow, step, usedFieldIds);
    if (!field) {
      return { status: "skipped", detail: "No remaining tracked field" };
    }

    const extractOccurrence = flow.steps.filter(
      (candidate) => candidate.kind === "extract" && candidate.order < step.order,
    ).length;

    const locator: TargetLocator = {
      ...locatorFromStep(step),
      nearbyLabel: field.name,
      expectedType: field.type,
      selectorHint:
        step.technical?.selectorHint ?? guessSelectorForField(flow, field),
      occurrence: extractOccurrence,
    };
    if (isSupplierLikeFlow(flow)) {
      locator.accessibleName = field.name;
      locator.nearbyLabel = field.name;
    }

    // Invoice flow: recorded selector intentionally stale to demo recovery
    if (flow.id === "flow_invoice_balance") {
      locator.selectorHint = "span.balance-legacy";
    }

    const { raw, find } = await driver.extractText(locator);
    const extracted = extractTrackedField({ field, raw, find });

    if (extracted.status === "quarantined" || extracted.status === "failed") {
      return {
        status: "failed",
        detail: extracted.violation
          ? `${extracted.violation.message}`
          : "Extraction failed",
        extracted,
      };
    }

    if (extracted.status === "recovered") {
      return {
        status: "recovered",
        detail: "The page changed since the original recording.",
        recovery: extracted.recovery,
        extracted,
      };
    }

    return {
      status: "success",
      detail: "Extraction contract passed",
      extracted,
    };
  }
}
