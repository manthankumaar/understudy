import type { Flow, Run, Schedule } from "@understudy/domain";
import type { AutomationProgressEvent } from "@understudy/automation-core";
import { mockFlowRepository } from "@/lib/repositories/mock-flow-repository";
import { mockRunRepository } from "@/lib/repositories/mock-run-repository";
import { automationService } from "@/lib/services/automation-service";

export async function getFlowDetail(flowId: string) {
  const flow = await mockFlowRepository.getById(flowId);
  if (!flow) return null;
  const runs = await mockRunRepository.listByFlow(flowId);
  return { flow, runs };
}

export async function getRunDetail(flowId: string, runId: string) {
  const flow = await mockFlowRepository.getById(flowId);
  const run = await mockRunRepository.getById(runId);
  if (!flow || !run || run.flowId !== flowId) return null;
  return { flow, run };
}

export async function pauseFlow(flowId: string) {
  return mockFlowRepository.pause(flowId);
}

export async function saveFlowSchedule(flowId: string, schedule: Schedule): Promise<Flow> {
  const flow = await mockFlowRepository.getById(flowId);
  if (!flow) throw new Error("Flow not found");
  return mockFlowRepository.save({ ...flow, schedule });
}

export async function runFlowNow(
  flowId: string,
  options?: {
    instant?: boolean;
    onProgress?: (event: AutomationProgressEvent) => void;
  },
): Promise<Run> {
  return automationService.runNow(flowId, options);
}

export async function approveSoldOutMapping(flowId: string, fieldId: string) {
  const flow = await mockFlowRepository.getById(flowId);
  if (!flow) throw new Error("Flow not found");
  const trackedFields = flow.trackedFields.map((field) => {
    if (field.id !== fieldId) return field;
    return {
      ...field,
      contract: {
        ...field.contract,
        mappings: { ...field.contract.mappings, "Sold out": 0 },
      },
      status: "healthy" as const,
      latestValue: 0,
      changeLabel: "Mapped “Sold out” → 0",
    };
  });
  return mockFlowRepository.save({
    ...flow,
    status: "healthy",
    trackedFields,
  });
}

/** User confirms a recovered target looked correct. */
export async function confirmRecovery(flowId: string, fieldId?: string) {
  const flow = await mockFlowRepository.getById(flowId);
  if (!flow) throw new Error("Flow not found");
  const trackedFields = flow.trackedFields.map((field) => {
    if (fieldId && field.id !== fieldId) return field;
    if (field.status !== "recovered") return field;
    return {
      ...field,
      status: "healthy" as const,
      changeLabel: field.changeLabel ?? "Recovery confirmed",
    };
  });
  return mockFlowRepository.save({
    ...flow,
    status: "healthy",
    trackedFields,
    lastChangeSummary: "Recovery confirmed by user",
  });
}

/** Leave a quarantined/failed value unresolved for now. */
export async function keepUnresolved(flowId: string) {
  const flow = await mockFlowRepository.getById(flowId);
  if (!flow) throw new Error("Flow not found");
  return mockFlowRepository.save({
    ...flow,
    status:
      flow.status === "quarantined" || flow.status === "needs_attention"
        ? flow.status
        : "needs_attention",
    lastChangeSummary: "Left unresolved — needs human follow-up",
  });
}
