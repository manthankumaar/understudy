import type { ExtractionContract, ValueType } from "./types";

export type ContractValidationResult =
  | { ok: true; value: string | number | null; mapped: boolean }
  | {
      ok: false;
      reason: "type_mismatch" | "out_of_range" | "null_not_allowed" | "empty";
      foundRaw: string;
      expectedSummary: string;
    };

function expectedSummary(contract: ExtractionContract): string {
  const parts: string[] = [capitalize(contract.type)];
  if (contract.type === "number" || contract.type === "currency") {
    if (contract.min !== undefined || contract.max !== undefined) {
      parts.push(`${contract.min ?? "−∞"}–${contract.max ?? "∞"}`);
    }
  }
  if (contract.nullable) parts.push("nullable");
  return parts.join(" · ");
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function detectType(raw: string): ValueType | "unknown" {
  const trimmed = raw.trim();
  if (trimmed === "") return "unknown";
  if (/^(true|false|yes|no)$/i.test(trimmed)) return "boolean";
  if (/^[$€£¥₹]/.test(trimmed) || /\d+[.,]\d{2}$/.test(trimmed)) return "currency";
  if (/^-?\d+([.,]\d+)?$/.test(trimmed.replace(/,/g, ""))) return "number";
  return "text";
}

function parseNumber(raw: string): number | null {
  const cleaned = raw.replace(/[$€£¥₹,\s]/g, "").trim();
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/**
 * Validates a raw extracted string against a field contract.
 * Prefers refusal over silent coercion — except approved mappings.
 */
export function validateContract(
  raw: string | null | undefined,
  contract: ExtractionContract,
): ContractValidationResult {
  const foundRaw = raw ?? "";
  const summary = expectedSummary(contract);

  if (raw === null || raw === undefined || foundRaw.trim() === "") {
    if (contract.nullable) {
      return { ok: true, value: null, mapped: false };
    }
    return {
      ok: false,
      reason: "null_not_allowed",
      foundRaw: foundRaw || "(empty)",
      expectedSummary: summary,
    };
  }

  const mapped = contract.mappings[foundRaw] ?? contract.mappings[foundRaw.trim()];
  if (mapped !== undefined) {
    return { ok: true, value: mapped, mapped: true };
  }

  const detected = detectType(foundRaw);

  if (contract.type === "number") {
    if (detected !== "number" && detected !== "currency") {
      return {
        ok: false,
        reason: "type_mismatch",
        foundRaw,
        expectedSummary: summary,
      };
    }
    const n = parseNumber(foundRaw);
    if (n === null) {
      return { ok: false, reason: "type_mismatch", foundRaw, expectedSummary: summary };
    }
    if (contract.min !== undefined && n < contract.min) {
      return { ok: false, reason: "out_of_range", foundRaw, expectedSummary: summary };
    }
    if (contract.max !== undefined && n > contract.max) {
      return { ok: false, reason: "out_of_range", foundRaw, expectedSummary: summary };
    }
    return { ok: true, value: n, mapped: false };
  }

  if (contract.type === "currency") {
    if (detected !== "currency" && detected !== "number") {
      return {
        ok: false,
        reason: "type_mismatch",
        foundRaw,
        expectedSummary: summary,
      };
    }
    const n = parseNumber(foundRaw);
    if (n === null) {
      return { ok: false, reason: "type_mismatch", foundRaw, expectedSummary: summary };
    }
    if (contract.min !== undefined && n < contract.min) {
      return { ok: false, reason: "out_of_range", foundRaw, expectedSummary: summary };
    }
    if (contract.max !== undefined && n > contract.max) {
      return { ok: false, reason: "out_of_range", foundRaw, expectedSummary: summary };
    }
    return { ok: true, value: n, mapped: false };
  }

  if (contract.type === "boolean") {
    if (detected !== "boolean") {
      return {
        ok: false,
        reason: "type_mismatch",
        foundRaw,
        expectedSummary: summary,
      };
    }
    return {
      ok: true,
      value: /^(true|yes)$/i.test(foundRaw.trim()) ? "true" : "false",
      mapped: false,
    };
  }

  // text
  return { ok: true, value: foundRaw, mapped: false };
}

export function isSuspiciousValue(
  raw: string,
  contract: ExtractionContract,
): boolean {
  return !validateContract(raw, contract).ok;
}
