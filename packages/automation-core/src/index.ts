export type {
  AutomationEngine,
  AutomationProgressEvent,
  BrowserDriver,
  ElementSnapshot,
  ExecuteFlowInput,
  FindResult,
  ReplayScenario,
  TargetLocator,
} from "./types";
export { isReplayScenario } from "./types";

export { extractTrackedField } from "./extract";
export {
  rankCandidates,
  resolveTarget,
  scoreCandidate,
  toRecoveryProposal,
} from "./recovery";
export {
  applyRunToFlow,
  assembleRun,
  createRunId,
  deriveRunStatus,
  summarizeRun,
} from "./run-builder";

export { DemoAutomationEngine } from "./demo/engine";
export { DemoBrowserDriver } from "./demo/page-driver";
export { DemoTargetRecoveryService } from "./demo/recovery-service";
export {
  buildGenericPage,
  buildSupplierPage,
} from "./demo/scenarios";
export {
  buildPageForFlow,
  isSupplierLikeFlow,
} from "./demo/page-for-flow";

export {
  createAutomationService,
  runFlowWithScenario,
  type AutomationServiceOptions,
  type LiveAutomationService,
  type RunNowRequest,
} from "./service";
export { DemoScheduleService } from "./schedule";
export {
  RELIABILITY_CASES,
  runReliabilitySuite,
  type EvalOutcome,
  type ReliabilityCase,
  type ReliabilityCaseResult,
  type ReliabilitySuiteSummary,
} from "./reliability";
