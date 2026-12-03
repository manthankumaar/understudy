export type RecordingMode = "idle" | "recording" | "selecting_value" | "paused";

export type ExtensionMessage =
  | { type: "GET_STATE" }
  | { type: "START_TEACHING"; payload?: { flowName?: string } }
  | { type: "STOP_TEACHING" }
  | { type: "FINISH_TEACHING" }
  | { type: "PAUSE_TEACHING" }
  | { type: "RESUME_TEACHING" }
  | { type: "ENTER_VALUE_SELECT" }
  | { type: "CANCEL_VALUE_SELECT" }
  | { type: "UNDO_LAST_STEP" }
  | { type: "RECORD_STEP"; payload: RecordedStepDraft }
  | { type: "RECORD_VALUE"; payload: RecordedValueDraft }
  | { type: "STATE_CHANGED"; payload: RecordingSessionState }
  | { type: "PERSIST_FLOW"; payload: unknown }
  | { type: "FLOW_SAVED"; payload: { flowId: string; openUrl: string } }
  | { type: "PING" }
  | { type: "REPLAY_NAVIGATE"; payload: { url: string } }
  | { type: "REPLAY_CLICK"; payload: ReplayLocator }
  | { type: "REPLAY_EXTRACT"; payload: ReplayLocator }
  | { type: "REPLAY_FINISH" };

export type ReplayLocator = {
  selectorHint?: string;
  accessibleName?: string;
  nearbyLabel?: string;
  occurrence?: number;
};

export interface RecordedStepDraft {
  kind: "navigate" | "click" | "extract";
  summary: string;
  url?: string;
  selectorHint?: string;
  accessibleName?: string;
  nearbyLabel?: string;
  timestamp: string;
}

export interface RecordedValueDraft {
  name: string;
  rawText: string;
  selectorHint?: string;
  accessibleName?: string;
  nearbyLabel?: string;
  timestamp: string;
}

export interface RecordingSessionState {
  mode: RecordingMode;
  tabId: number | null;
  startedAt: string | null;
  flowName: string;
  pageUrl: string | null;
  pageTitle: string | null;
  steps: RecordedStepDraft[];
  values: RecordedValueDraft[];
  lastSavedFlowId?: string | null;
  lastSavedOpenUrl?: string | null;
}

export const EMPTY_SESSION: RecordingSessionState = {
  mode: "idle",
  tabId: null,
  startedAt: null,
  flowName: "Untitled lookup",
  pageUrl: null,
  pageTitle: null,
  steps: [],
  values: [],
  lastSavedFlowId: null,
  lastSavedOpenUrl: null,
};

export function isExtensionMessage(value: unknown): value is ExtensionMessage {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    typeof (value as { type: unknown }).type === "string"
  );
}
