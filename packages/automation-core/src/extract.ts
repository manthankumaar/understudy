import { validateContract, primaryNumericText } from "@understudy/domain";
import type {
  ContractViolation,
  ExtractedResult,
  TrackedField,
} from "@understudy/domain";
import type { FindResult } from "./types";

/**
 * Turn a raw page string into an ExtractedResult.
 * Prefers quarantine over silent wrong values.
 */
export function extractTrackedField(input: {
  field: TrackedField;
  raw: string | null;
  find: FindResult;
}): ExtractedResult {
  const { field, raw, find } = input;

  if (!find.element && find.failureReason) {
    return {
      fieldId: field.id,
      fieldName: field.name,
      value: null,
      previousValue: field.latestValue,
      status: "failed",
      violation: {
        fieldId: field.id,
        fieldName: field.name,
        expectedSummary: summarizeContract(field),
        foundRaw: "(not found)",
        nearbyLabel: field.name,
        message: "I couldn’t find this field on the page.",
      },
    };
  }

  const candidate =
    (field.contract.type === "number" || field.contract.type === "currency") && raw
      ? (primaryNumericText(raw) ?? raw)
      : raw;
  const validation = validateContract(candidate, field.contract);

  if (!validation.ok) {
    const violation: ContractViolation = {
      fieldId: field.id,
      fieldName: field.name,
      expectedSummary: validation.expectedSummary,
      foundRaw: validation.foundRaw,
      nearbyLabel: find.element?.nearbyLabel ?? field.name,
      message:
        validation.reason === "out_of_range"
          ? `I found “${validation.foundRaw}”, which is outside the expected ${validation.expectedSummary} range.`
          : `I found “${validation.foundRaw}” and didn’t want to guess.`,
    };
    return {
      fieldId: field.id,
      fieldName: field.name,
      value: null,
      previousValue: field.latestValue,
      status: "quarantined",
      violation,
    };
  }

  if (find.recovered && find.recoverySignals && find.confidence != null) {
    return {
      fieldId: field.id,
      fieldName: field.name,
      value: validation.value,
      previousValue: field.latestValue,
      status: "recovered",
      recovery: {
        summary: "Recovered automatically",
        originalMatch: "Primary selector no longer matched",
        confidence: find.confidence,
        recoveredUsing: find.recoverySignals,
      },
    };
  }

  return {
    fieldId: field.id,
    fieldName: field.name,
    value: validation.value,
    previousValue: field.latestValue,
    status: "ok",
  };
}

function summarizeContract(field: TrackedField): string {
  const c = field.contract;
  const parts = [c.type.charAt(0).toUpperCase() + c.type.slice(1)];
  if (c.min !== undefined || c.max !== undefined) {
    parts.push(`${c.min ?? "−∞"}–${c.max ?? "∞"}`);
  }
  if (!c.nullable) parts.push("not empty");
  return parts.join(" · ");
}
