export type FlowStatus =
  | "healthy"
  | "recovered"
  | "needs_attention"
  | "quarantined"
  | "stale"
  | "paused";

export type RunStatus =
  | "healthy"
  | "recovered"
  | "failed"
  | "quarantined"
  | "stale"
  | "running"
  | "pending";

export type StepStatus =
  | "pending"
  | "running"
  | "success"
  | "recovered"
  | "failed"
  | "skipped";

export type ValueType = "number" | "currency" | "text" | "boolean";

export type Freshness = "fresh" | "aging" | "stale" | "unknown";

export type ScheduleCadence = "hourly" | "daily" | "weekly" | "manual";

export type StepKind = "navigate" | "click" | "extract";

export interface Schedule {
  cadence: ScheduleCadence;
  timeLocal?: string; // HH:mm
  timezone: string;
  onlyWhileChromeOpen: boolean;
}

export interface ExtractionContract {
  type: ValueType;
  nullable: boolean;
  min?: number;
  max?: number;
  format?: string;
  currencyCode?: string;
  /** User-approved mappings from unexpected raw values → canonical values */
  mappings: Record<string, string | number | null>;
}

export interface TrackedField {
  id: string;
  name: string;
  type: ValueType;
  latestValue: string | number | null;
  previousValue: string | number | null;
  unitLabel?: string;
  freshness: Freshness;
  updatedAt: string; // ISO
  expectedCadence: ScheduleCadence;
  contract: ExtractionContract;
  status: FlowStatus;
  changeLabel?: string; // e.g. "↓ 4 since yesterday"
}

export interface PlainLanguageStep {
  id: string;
  order: number;
  kind: StepKind;
  summary: string; // "Clicked “MX Master 3S”"
  technical?: {
    selectorHint?: string;
    url?: string;
    accessibleName?: string;
    nearbyLabel?: string;
  };
}

export interface Flow {
  id: string;
  name: string;
  domain: string;
  status: FlowStatus;
  schedule: Schedule;
  trackedFields: TrackedField[];
  steps: PlainLanguageStep[];
  createdAt: string;
  lastRunAt: string | null;
  nextRunAt: string | null;
  successRate: number; // 0–1
  lastChangeSummary?: string;
}

export interface RecoverySignal {
  id: string;
  label: string;
  matched: boolean;
}

export interface RecoveryExplanation {
  summary: string;
  originalMatch: string;
  recoveredUsing: RecoverySignal[];
  confidence: number; // internal matching score 0–1, not calibrated probability
}

export interface ContractViolation {
  fieldId: string;
  fieldName: string;
  expectedSummary: string;
  foundRaw: string;
  nearbyLabel?: string;
  message: string;
}

export interface ExtractedResult {
  fieldId: string;
  fieldName: string;
  value: string | number | null;
  previousValue?: string | number | null;
  status: "ok" | "recovered" | "quarantined" | "stale" | "failed";
  recovery?: RecoveryExplanation;
  violation?: ContractViolation;
}

export interface RunStep {
  id: string;
  order: number;
  kind: StepKind;
  label: string;
  status: StepStatus;
  startedAt?: string;
  completedAt?: string;
  detail?: string;
  recovery?: RecoveryExplanation;
}

export interface Run {
  id: string;
  flowId: string;
  status: RunStatus;
  startedAt: string;
  completedAt: string | null;
  durationMs: number | null;
  steps: RunStep[];
  results: ExtractedResult[];
  summary?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  isDemo: boolean;
  onboarded: boolean;
  createdAt: string;
}

export interface DashboardSummary {
  healthyFlows: number;
  needsAttention: number;
  changesDetected: number;
  runsToday: number;
}

export interface RecoveryProposal {
  candidateDescription: string;
  confidence: number;
  signals: string[];
  fieldId: string;
}

export const FLOW_STATUS_META: Record<
  FlowStatus,
  { label: string; help: string }
> = {
  healthy: {
    label: "Healthy",
    help: "Last run succeeded and values match their extraction contracts.",
  },
  recovered: {
    label: "Recovered",
    help: "The page changed, but Understudy found the same field using other signals.",
  },
  needs_attention: {
    label: "Needs attention",
    help: "Something needs a human decision before results can be trusted.",
  },
  quarantined: {
    label: "Quarantined",
    help: "A value violated its contract and was withheld instead of saved.",
  },
  stale: {
    label: "Stale",
    help: "This value is older than the expected refresh window.",
  },
  paused: {
    label: "Paused",
    help: "This check is paused and will not run on a schedule.",
  },
};
