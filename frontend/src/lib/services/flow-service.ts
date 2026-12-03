import {
  contractAcceptingValue,
  parseNumber,
  primaryNumericText,
  type Flow,
  type Run,
  type Schedule,
} from "@understudy/domain";
import type { AutomationProgressEvent } from "@understudy/automation-core";
import { httpFlowRepository } from "@/lib/repositories/http-flow-repository";
import { httpRunRepository } from "@/lib/repositories/http-run-repository";
import { automationService } from "@/lib/services/automation-service";
import { ensureWorkspaceSeeded } from "@/lib/services/workspace-seed";

export async function getFlowDetail(flowId: string) {
  await ensureWorkspaceSeeded();
  const flow = await httpFlowRepository.getById(flowId);
  if (!flow) return null;
  const runs = await httpRunRepository.listByFlow(flowId);
  return { flow, runs };
}

export async function getRunDetail(flowId: string, runId: string) {
  await ensureWorkspaceSeeded();
  const flow = await httpFlowRepository.getById(flowId);
  const run = await httpRunRepository.getById(runId);
  if (!flow || !run || run.flowId !== flowId) return null;
  return { flow, run };
}

export async function pauseFlow(flowId: string) {
  return httpFlowRepository.pause(flowId);
}

export async function resumeFlow(flowId: string) {
  return httpFlowRepository.resume(flowId);
}

export async function deleteFlow(flowId: string) {
  await httpFlowRepository.delete(flowId);
}

export async function saveFlowSchedule(flowId: string, schedule: Schedule): Promise<Flow> {
  const flow = await httpFlowRepository.getById(flowId);
  if (!flow) throw new Error("Flow not found");
  return httpFlowRepository.save({ ...flow, schedule });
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

export type FieldDecision = {
  fieldId: string;
  kind: "accept" | "unresolved" | "map_zero";
  foundRaw: string;
};

function acceptedField(field: Flow["trackedFields"][number], foundRaw: string) {
  const token = primaryNumericText(foundRaw) ?? foundRaw;
  const parsed = parseNumber(token);
  if (parsed == null) {
    return {
      ...field,
      contract: {
        ...field.contract,
        mappings: { ...field.contract.mappings, [foundRaw]: 0 },
      },
      status: "healthy" as const,
      latestValue: 0,
      previousValue: field.latestValue,
      freshness: "fresh" as const,
      updatedAt: new Date().toISOString(),
      changeLabel: `Mapped “${foundRaw}” → 0`,
    };
  }
  const contract = contractAcceptingValue(field.contract, foundRaw);
  return {
    ...field,
    type: contract.type,
    contract,
    latestValue: parsed,
    previousValue: field.latestValue,
    status: "healthy" as const,
    freshness: "fresh" as const,
    updatedAt: new Date().toISOString(),
    changeLabel: `Accepted “${token}”`,
  };
}

function unresolvedField(field: Flow["trackedFields"][number], foundRaw: string) {
  return {
    ...field,
    status: "quarantined" as const,
    latestValue: null,
    previousValue: field.latestValue ?? field.previousValue,
    freshness: "fresh" as const,
    updatedAt: new Date().toISOString(),
    changeLabel: foundRaw
      ? `Unresolved · found “${foundRaw}”`
      : "Left unresolved — needs human follow-up",
  };
}

export async function acceptFoundValue(
  flowId: string,
  fieldId: string,
  foundRaw: string,
): Promise<Flow> {
  const flow = await httpFlowRepository.getById(flowId);
  if (!flow) throw new Error("Flow not found");

  const trackedFields = flow.trackedFields.map((field) =>
    field.id === fieldId ? acceptedField(field, foundRaw) : field,
  );
  const allClear = trackedFields.every(
    (field) => field.status === "healthy" || field.status === "recovered",
  );

  return httpFlowRepository.save({
    ...flow,
    status: allClear ? "healthy" : flow.status === "healthy" ? "quarantined" : flow.status,
    trackedFields,
    lastChangeSummary: trackedFields.find((field) => field.id === fieldId)?.changeLabel,
  });
}

export async function approveSoldOutMapping(flowId: string, fieldId: string) {
  const flow = await httpFlowRepository.getById(flowId);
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
  return httpFlowRepository.save({
    ...flow,
    status: "healthy",
    trackedFields,
  });
}

export async function confirmRecovery(flowId: string, fieldId?: string) {
  const flow = await httpFlowRepository.getById(flowId);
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
  return httpFlowRepository.save({
    ...flow,
    status: "healthy",
    trackedFields,
    lastChangeSummary: "Recovery confirmed by user",
  });
}

export async function keepUnresolved(
  flowId: string,
  fieldId?: string,
  foundRaw?: string,
) {
  const flow = await httpFlowRepository.getById(flowId);
  if (!flow) throw new Error("Flow not found");
  const trackedFields = fieldId
    ? flow.trackedFields.map((field) =>
        field.id === fieldId ? unresolvedField(field, foundRaw ?? "") : field,
      )
    : flow.trackedFields.map((field) =>
        field.status === "quarantined" || field.status === "needs_attention"
          ? unresolvedField(field, field.changeLabel ?? "")
          : field,
      );
  return httpFlowRepository.save({
    ...flow,
    status: "quarantined",
    trackedFields,
    lastChangeSummary: "Left unresolved — needs human follow-up",
  });
}

export async function commitVerification(
  flowId: string,
  decisions: FieldDecision[],
  run?: Run | null,
): Promise<Flow> {
  const flow = await httpFlowRepository.getById(flowId);
  if (!flow) throw new Error("Flow not found");

  const byId = new Map(decisions.map((decision) => [decision.fieldId, decision]));
  const resultByField = new Map(
    (run?.results ?? []).map((result) => [result.fieldId, result]),
  );

  const trackedFields = flow.trackedFields.map((field) => {
    const decision = byId.get(field.id);
    const result = resultByField.get(field.id);
    const foundRaw = decision?.foundRaw || result?.violation?.foundRaw || "";

    if (decision?.kind === "accept") return acceptedField(field, foundRaw);
    if (decision?.kind === "map_zero") {
      return acceptedField(field, foundRaw || "Sold out");
    }
    if (decision?.kind === "unresolved") return unresolvedField(field, foundRaw);

    if (field.changeLabel?.startsWith("Accepted") || field.changeLabel?.startsWith("Mapped")) {
      return field;
    }
    if (result?.violation) return unresolvedField(field, foundRaw);
    if (result?.status === "ok" || result?.status === "recovered") {
      return {
        ...field,
        latestValue: result.value,
        previousValue: field.latestValue,
        status: result.status === "recovered" ? ("recovered" as const) : ("healthy" as const),
        freshness: "fresh" as const,
        updatedAt: new Date().toISOString(),
      };
    }
    return field;
  });

  const unresolved = trackedFields.some(
    (field) => field.status === "quarantined" || field.status === "needs_attention",
  );

  return httpFlowRepository.save({
    ...flow,
    trackedFields,
    status: unresolved ? "quarantined" : "healthy",
    lastChangeSummary: unresolved
      ? "Saved with unresolved values — needs review"
      : "Verification saved",
  });
}
