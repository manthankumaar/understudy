import type {
  ExtractedResult,
  Flow,
  PlainLanguageStep,
  Run,
  RunStep,
  StepStatus,
  ValueType,
} from "@understudy/domain";

/** Demo / eval mutation scenarios aligned with the supplier portal. */
export type ReplayScenario =
  | "normal"
  | "selector-drift"
  | "dom-reorder"
  | "overlay"
  | "sold-out"
  | "wrong-type"
  | "missing"
  | "extreme-value"
  | "duplicate-label"
  | "locale-change";

export interface TargetLocator {
  selectorHint?: string;
  accessibleName?: string;
  nearbyLabel?: string;
  expectedType?: ValueType;
  url?: string;
  /** Free-text from the recorded plain-language step */
  summaryHint?: string;
  /** 0-based index among matching live elements (feed slots, repeated cards). */
  occurrence?: number;
}

export interface ElementSnapshot {
  id: string;
  text: string;
  accessibleName?: string;
  nearbyLabel?: string;
  selectorHint?: string;
  tagName?: string;
  clickable?: boolean;
  /** Hidden behind overlay / removed from page */
  visible?: boolean;
}

export interface FindResult {
  element: ElementSnapshot | null;
  recovered: boolean;
  recoverySignals?: Array<{ id: string; label: string; matched: boolean }>;
  confidence?: number;
  failureReason?: string;
}

export interface BrowserDriver {
  navigate(url: string): Promise<void>;
  click(target: TargetLocator): Promise<FindResult>;
  find(target: TargetLocator): Promise<FindResult>;
  extractText(target: TargetLocator): Promise<{
    raw: string | null;
    find: FindResult;
  }>;
  getUrl(): string;
  /** Release live tabs/resources after a run. Optional for in-memory drivers. */
  dispose?(): Promise<void>;
}

export type AutomationProgressEvent =
  | {
      type: "run_started";
      runId: string;
      flowId: string;
      scenario: ReplayScenario;
    }
  | {
      type: "step_started";
      step: PlainLanguageStep;
    }
  | {
      type: "step_completed";
      step: RunStep;
    }
  | {
      type: "field_extracted";
      result: ExtractedResult;
    }
  | {
      type: "run_completed";
      run: Run;
    };

export interface ExecuteFlowInput {
  flow: Flow;
  scenario?: ReplayScenario;
  /** Skip artificial delays (tests / CI). Default false for demo feel. */
  instant?: boolean;
  onProgress?: (event: AutomationProgressEvent) => void;
}

export interface AutomationEngine {
  execute(input: ExecuteFlowInput): Promise<Run>;
}

export interface StepOutcome {
  status: StepStatus;
  detail?: string;
  recovery?: RunStep["recovery"];
  extracted?: ExtractedResult;
}

export function isReplayScenario(value: string): value is ReplayScenario {
  return (
    value === "normal" ||
    value === "selector-drift" ||
    value === "dom-reorder" ||
    value === "overlay" ||
    value === "sold-out" ||
    value === "wrong-type" ||
    value === "missing" ||
    value === "extreme-value" ||
    value === "duplicate-label" ||
    value === "locale-change"
  );
}
