import type {
  ExtractedResult,
  Flow,
  PlainLanguageStep,
  Run,
  RunStatus,
  RunStep,
} from "@understudy/domain";
import type { StepOutcome } from "./types";

export function createRunId(): string {
  return `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function deriveRunStatus(
  results: ExtractedResult[],
  steps: RunStep[] = [],
): RunStatus {
  if (steps.some((s) => s.status === "failed")) {
    if (results.some((r) => r.status === "quarantined")) return "quarantined";
    return "failed";
  }
  if (results.some((r) => r.status === "quarantined")) return "quarantined";
  if (results.some((r) => r.status === "failed")) return "failed";
  if (results.some((r) => r.status === "recovered")) return "recovered";
  if (results.some((r) => r.status === "stale")) return "stale";
  if (results.length === 0 && steps.some((s) => s.kind === "extract")) {
    return "failed";
  }
  return "healthy";
}

export function summarizeRun(
  status: RunStatus,
  results: ExtractedResult[],
  steps: RunStep[] = [],
): string {
  if (status === "quarantined") {
    const violation = results.find((r) => r.violation)?.violation;
    return violation
      ? `Result withheld — ${violation.foundRaw}`
      : "Result withheld — contract violation";
  }
  if (status === "failed") {
    const failedStep = [...steps].reverse().find((s) => s.status === "failed");
    return failedStep?.detail
      ? `Run failed — ${failedStep.detail}`
      : "Run failed — target not found";
  }
  if (status === "recovered") return "Recovered automatically";
  if (results.length === 0) return "No values extracted";
  return "Extraction contracts passed";
}

export function buildRunStep(
  step: PlainLanguageStep,
  outcome: StepOutcome,
  timestamps: { startedAt: string; completedAt: string },
): RunStep {
  return {
    id: `rs_${step.id}`,
    order: step.order,
    kind: step.kind,
    label: step.summary,
    status: outcome.status,
    detail: outcome.detail,
    recovery: outcome.recovery,
    startedAt: timestamps.startedAt,
    completedAt: timestamps.completedAt,
  };
}

export function assembleRun(input: {
  runId: string;
  flow: Flow;
  startedAt: string;
  completedAt: string;
  steps: RunStep[];
  results: ExtractedResult[];
}): Run {
  const status = deriveRunStatus(input.results, input.steps);
  const durationMs =
    +new Date(input.completedAt) - +new Date(input.startedAt);
  return {
    id: input.runId,
    flowId: input.flow.id,
    status,
    startedAt: input.startedAt,
    completedAt: input.completedAt,
    durationMs: Math.max(0, durationMs),
    steps: input.steps,
    results: input.results,
    summary: summarizeRun(status, input.results, input.steps),
  };
}

/** Apply run results onto the flow’s tracked fields + status. */
export function applyRunToFlow(flow: Flow, run: Run): Flow {
  const byField = new Map(run.results.map((r) => [r.fieldId, r]));
  const trackedFields = flow.trackedFields.map((field) => {
    const result = byField.get(field.id);
    if (!result) return field;

    if (result.status === "quarantined" || result.status === "failed") {
      const resolvedByUser =
        field.changeLabel?.startsWith("Accepted") ||
        field.changeLabel?.startsWith("Unresolved") ||
        field.changeLabel?.startsWith("Mapped");
      if (resolvedByUser) return field;

      const found = result.violation?.foundRaw;
      return {
        ...field,
        previousValue: field.latestValue,
        latestValue: null,
        status:
          result.status === "quarantined"
            ? ("quarantined" as const)
            : ("needs_attention" as const),
        freshness: "fresh" as const,
        updatedAt: run.completedAt ?? run.startedAt,
        changeLabel:
          result.status === "quarantined"
            ? found && found !== "(not found)"
              ? `Unresolved · found “${found}”`
              : "Result withheld"
            : "Extraction failed",
      };
    }

    const nextValue = result.value;
    const prev = field.latestValue;
    let changeLabel = field.changeLabel;
    if (nextValue !== prev && prev != null && nextValue != null) {
      if (typeof nextValue === "number" && typeof prev === "number") {
        const delta = nextValue - prev;
        changeLabel = `${delta > 0 ? "↑" : "↓"} ${Math.abs(delta)} since last run`;
      } else {
        changeLabel = "Changed since last run";
      }
    }

    return {
      ...field,
      previousValue: field.latestValue,
      latestValue: nextValue,
      status:
        result.status === "recovered"
          ? ("recovered" as const)
          : ("healthy" as const),
      freshness: "fresh" as const,
      updatedAt: run.completedAt ?? run.startedAt,
      changeLabel,
    };
  });

  const flowStatus =
    run.status === "failed"
      ? ("needs_attention" as const)
      : run.status === "pending" || run.status === "running"
        ? flow.status
        : run.status;

  return {
    ...flow,
    trackedFields,
    status: flowStatus,
    lastRunAt: run.completedAt ?? run.startedAt,
    lastChangeSummary: run.summary,
  };
}
