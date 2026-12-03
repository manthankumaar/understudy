import type {
  ExtractionContract,
  Flow,
  PlainLanguageStep,
  TrackedField,
  ValueType,
} from "./types";

/** Neutral teaching payload — produced by the extension, consumed by the web app. */
export interface TaughtSessionInput {
  flowName: string;
  pageUrl: string | null;
  pageTitle: string | null;
  startedAt: string | null;
  steps: Array<{
    kind: "navigate" | "click" | "extract";
    summary: string;
    url?: string;
    selectorHint?: string;
    accessibleName?: string;
    nearbyLabel?: string;
    timestamp: string;
  }>;
  values: Array<{
    name: string;
    rawText: string;
    selectorHint?: string;
    accessibleName?: string;
    nearbyLabel?: string;
    timestamp: string;
  }>;
}

export const FLOW_STORAGE_KEY = "understudy.flows";
export const RUN_STORAGE_KEY = "understudy.runs";
export const PENDING_TAUGHT_FLOW_KEY = "understudy.pendingTaughtFlow";

function hostFromUrl(url: string | null): string {
  if (!url) return "unknown";
  try {
    return new URL(url).hostname;
  } catch {
    return "unknown";
  }
}

function detectType(raw: string): ValueType {
  const trimmed = raw.trim();
  if (/^(true|false|yes|no)$/i.test(trimmed)) return "boolean";
  if (/^[$€£¥₹]/.test(trimmed) || /\d+[.,]\d{2}$/.test(trimmed)) {
    return "currency";
  }
  if (/^-?\d+([.,]\d+)?$/.test(trimmed.replace(/,/g, ""))) return "number";
  return "text";
}

function parseValue(raw: string, type: ValueType): string | number | null {
  if (type === "number" || type === "currency") {
    const n = Number(raw.replace(/[$€£¥₹,\s]/g, ""));
    return Number.isFinite(n) ? n : raw;
  }
  if (type === "boolean") {
    return /^(true|yes)$/i.test(raw.trim()) ? "true" : "false";
  }
  return raw;
}

function defaultContract(
  type: ValueType,
  parsed: string | number | null,
): ExtractionContract {
  if (type === "number" || type === "currency") {
    const n = typeof parsed === "number" ? parsed : 0;
    const floor = type === "currency" ? 1_000_000 : 500;
    const max = Math.max(floor, Math.ceil(Math.abs(n) * 10) || floor);
    const min = n < 0 ? Math.min(0, Math.floor(n * 10)) : 0;
    return {
      type,
      nullable: false,
      min,
      max,
      ...(type === "currency" ? { currencyCode: "INR" as const } : {}),
      mappings: {},
    };
  }
  return { type, nullable: false, mappings: {} };
}

function extractSummary(summary: string, name: string): string {
  if (summary.startsWith("Tracked")) return `Extracted “${name}”`;
  return summary;
}

/**
 * Convert a finished teaching session into a persisted Flow.
 */
export function flowFromTaughtSession(input: TaughtSessionInput): Flow {
  const now = new Date().toISOString();
  const id = `flow_taught_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const domain = hostFromUrl(input.pageUrl);

  const trackedFields: TrackedField[] = input.values.map((value, index) => {
    const type = detectType(value.rawText);
    const parsed = parseValue(value.rawText, type);
    return {
      id: `field_taught_${index + 1}`,
      name: value.name || `Value ${index + 1}`,
      type,
      latestValue: parsed,
      previousValue: null,
      freshness: "fresh",
      updatedAt: value.timestamp || now,
      expectedCadence: "daily",
      status: "healthy",
      contract: defaultContract(type, parsed),
    };
  });

  const steps: PlainLanguageStep[] = input.steps.map((step, index) => {
    const matchedValue =
      step.kind === "extract"
        ? input.values.find((v) => step.summary.includes(v.name))
        : undefined;
    return {
      id: `taught_step_${index + 1}`,
      order: index + 1,
      kind: step.kind,
      summary:
        step.kind === "extract" && matchedValue
          ? extractSummary(step.summary, matchedValue.name)
          : step.summary,
      technical: {
        selectorHint: step.selectorHint,
        url: step.url,
        accessibleName: step.accessibleName ?? matchedValue?.accessibleName,
        nearbyLabel: step.nearbyLabel ?? matchedValue?.nearbyLabel,
      },
    };
  });

  return {
    id,
    name: input.flowName.trim() || `${domain} lookup`,
    domain,
    status: "healthy",
    schedule: {
      cadence: "daily",
      timeLocal: "09:00",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      onlyWhileChromeOpen: true,
    },
    trackedFields,
    steps,
    createdAt: input.startedAt ?? now,
    lastRunAt: null,
    nextRunAt: null,
    successRate: 1,
    lastChangeSummary: "Taught from Chrome extension",
  };
}
