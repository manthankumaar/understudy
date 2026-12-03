import type {
  AutomationService,
  Flow,
  FlowRepository,
  Run,
  RunRepository,
  ScheduleService,
} from "@understudy/domain";
import { DemoAutomationEngine } from "./demo/engine";
import { applyRunToFlow } from "./run-builder";
import type {
  AutomationEngine,
  AutomationProgressEvent,
  ReplayScenario,
} from "./types";
import { isReplayScenario } from "./types";

export interface RunNowRequest {
  instant?: boolean;
  onProgress?: (event: AutomationProgressEvent) => void;
}

export interface AutomationServiceOptions {
  flows: FlowRepository;
  runs: RunRepository;
  engine?: AutomationEngine;
  /** Default mutation scenario for demo runs */
  defaultScenario?: ReplayScenario;
  instant?: boolean;
  /** Optional: update nextRunAt after a successful schedule-aware run */
  schedule?: ScheduleService;
  getScenario?: (flow: Flow) => ReplayScenario | undefined;
}

export interface LiveAutomationService extends AutomationService {
  runNow(flowId: string, options?: RunNowRequest): Promise<Run>;
}

export function createAutomationService(
  options: AutomationServiceOptions,
): LiveAutomationService {
  const engine = options.engine ?? new DemoAutomationEngine();

  return {
    async runNow(flowId: string, runOptions?: RunNowRequest): Promise<Run> {
      const flow = await options.flows.getById(flowId);
      if (!flow) throw new Error(`Flow not found: ${flowId}`);
      if (flow.status === "paused") {
        throw new Error("This check is paused. Resume it before running.");
      }

      const scenario =
        options.getScenario?.(flow) ??
        options.defaultScenario ??
        "normal";

      const instant = runOptions?.instant ?? options.instant ?? false;
      let draft: Run | null = null;

      const run = await engine.execute({
        flow,
        scenario,
        instant,
        onProgress: (event) => {
          if (event.type === "run_started") {
            draft = {
              id: event.runId,
              flowId: flow.id,
              status: "running",
              startedAt: new Date().toISOString(),
              completedAt: null,
              durationMs: null,
              steps: flow.steps.map((step) => ({
                id: `rs_${step.id}`,
                order: step.order,
                kind: step.kind,
                label: step.summary,
                status: "pending",
              })),
              results: [],
              summary: "Running…",
            };
            void options.runs.save(draft);
          }

          if (event.type === "step_started" && draft) {
            draft = {
              ...draft,
              steps: draft.steps.map((step) =>
                step.order === event.step.order
                  ? {
                      ...step,
                      status: "running",
                      startedAt: new Date().toISOString(),
                    }
                  : step,
              ),
            };
            void options.runs.save(draft);
          }

          if (event.type === "step_completed" && draft) {
            draft = {
              ...draft,
              steps: draft.steps.map((step) =>
                step.id === event.step.id || step.order === event.step.order
                  ? event.step
                  : step,
              ),
            };
            void options.runs.save(draft);
          }

          if (event.type === "field_extracted" && draft) {
            draft = {
              ...draft,
              results: [
                ...draft.results.filter((r) => r.fieldId !== event.result.fieldId),
                event.result,
              ],
            };
            void options.runs.save(draft);
          }

          runOptions?.onProgress?.(event);
        },
      });

      await options.runs.save(run);
      const latest = (await options.flows.getById(flowId)) ?? flow;
      const updated = applyRunToFlow(latest, run);
      if (options.schedule) {
        const next = options.schedule.computeNextRun(updated, new Date());
        updated.nextRunAt = next ? next.toISOString() : null;
      }
      await options.flows.save(updated);
      return run;
    },
  };
}

/** Helper for UI: run with an explicit eval scenario. */
export async function runFlowWithScenario(input: {
  flows: FlowRepository;
  runs: RunRepository;
  flowId: string;
  scenario: string;
  engine?: AutomationEngine;
  instant?: boolean;
}): Promise<Run> {
  const scenario = isReplayScenario(input.scenario)
    ? input.scenario
    : "normal";
  const service = createAutomationService({
    flows: input.flows,
    runs: input.runs,
    engine: input.engine,
    defaultScenario: scenario,
    instant: input.instant ?? true,
  });
  return service.runNow(input.flowId);
}
