import {
  DEMO_FLOWS,
  FLOW_STORAGE_KEY,
  type Flow,
} from "@understudy/domain";
import type { ExtensionMessage, RecordingSessionState } from "../shared/messages";
import { EMPTY_SESSION, isExtensionMessage } from "../shared/messages";
import { mountRecordingOverlay } from "./overlay";
import { startInteractionCapture, stopInteractionCapture } from "./capture";

let state: RecordingSessionState = EMPTY_SESSION;
let teardownOverlay: (() => void) | null = null;
let dead = false;

function isContextAlive(): boolean {
  try {
    return Boolean(chrome.runtime?.id);
  } catch {
    return false;
  }
}

function isInvalidatedError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes("Extension context invalidated") ||
    message.includes("context invalidated") ||
    message.includes("Receiving end does not exist")
  );
}

function showReloadBanner(): void {
  if (document.getElementById("understudy-reload-banner")) return;
  const banner = document.createElement("div");
  banner.id = "understudy-reload-banner";
  Object.assign(banner.style, {
    position: "fixed",
    top: "16px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: "2147483647",
    padding: "10px 14px",
    borderRadius: "10px",
    background: "#0b1220",
    color: "#f8fafc",
    fontFamily:
      '"IBM Plex Sans", ui-sans-serif, system-ui, -apple-system, sans-serif',
    fontSize: "13px",
    boxShadow: "0 12px 40px rgba(2, 8, 23, 0.35)",
    border: "1px solid rgba(148, 163, 184, 0.3)",
  } as CSSStyleDeclaration);
  banner.textContent =
    "Understudy was updated — refresh this tab to keep teaching.";
  document.documentElement.appendChild(banner);
  window.setTimeout(() => banner.remove(), 8000);
}

function showSavedBanner(flowName: string): void {
  if (document.getElementById("understudy-saved-banner")) return;
  const banner = document.createElement("div");
  banner.id = "understudy-saved-banner";
  Object.assign(banner.style, {
    position: "fixed",
    top: "16px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: "2147483647",
    padding: "10px 14px",
    borderRadius: "10px",
    background: "#0f766e",
    color: "#f0fdfa",
    fontFamily:
      '"IBM Plex Sans", ui-sans-serif, system-ui, -apple-system, sans-serif',
    fontSize: "13px",
    boxShadow: "0 12px 40px rgba(2, 8, 23, 0.35)",
  } as CSSStyleDeclaration);
  banner.textContent = `Saved “${flowName}” to your Understudy workspace.`;
  document.documentElement.appendChild(banner);
  window.setTimeout(() => banner.remove(), 5000);
}

function persistFlowLocally(flow: Flow): boolean {
  try {
    const raw = window.localStorage.getItem(FLOW_STORAGE_KEY);
    let flows: Flow[] = [];
    if (!raw) {
      flows = structuredClone(DEMO_FLOWS);
    } else {
      try {
        const parsed = JSON.parse(raw) as Flow[];
        flows = Array.isArray(parsed) ? parsed : structuredClone(DEMO_FLOWS);
      } catch {
        flows = structuredClone(DEMO_FLOWS);
      }
    }
    const idx = flows.findIndex((f) => f.id === flow.id);
    if (idx >= 0) flows[idx] = flow;
    else flows.unshift(flow);
    window.localStorage.setItem(FLOW_STORAGE_KEY, JSON.stringify(flows));
    return true;
  } catch {
    return false;
  }
}

function disposeOrphanedContentScript(): void {
  if (dead) return;
  dead = true;
  stopInteractionCapture();
  if (teardownOverlay) {
    teardownOverlay();
    teardownOverlay = null;
  }
  state = EMPTY_SESSION;
  showReloadBanner();
}

async function refreshState(): Promise<void> {
  try {
    if (!isContextAlive()) {
      disposeOrphanedContentScript();
      return;
    }
    const response = (await chrome.runtime.sendMessage({
      type: "GET_STATE",
    } satisfies ExtensionMessage)) as RecordingSessionState;
    applyState(response);
  } catch (error) {
    if (isInvalidatedError(error)) disposeOrphanedContentScript();
  }
}

function applyState(next: RecordingSessionState): void {
  if (dead) return;
  state = next;
  const shouldShow = next.mode !== "idle";

  if (shouldShow && !teardownOverlay) {
    teardownOverlay = mountRecordingOverlay({
      getState: () => state,
      onPause: () => void send({ type: "PAUSE_TEACHING" }),
      onResume: () => void send({ type: "RESUME_TEACHING" }),
      onStop: () => void send({ type: "FINISH_TEACHING" }),
      onUndo: () => void send({ type: "UNDO_LAST_STEP" }),
      onTrackValue: () => void send({ type: "ENTER_VALUE_SELECT" }),
      onCancelSelect: () => void send({ type: "CANCEL_VALUE_SELECT" }),
    });
  }

  if (!shouldShow && teardownOverlay) {
    teardownOverlay();
    teardownOverlay = null;
  }

  if (next.mode === "recording" || next.mode === "selecting_value") {
    startInteractionCapture({
      mode: next.mode,
      onStep: (payload) => void send({ type: "RECORD_STEP", payload }),
      onValue: (payload) => void send({ type: "RECORD_VALUE", payload }),
    });
  } else {
    stopInteractionCapture();
  }

  window.dispatchEvent(
    new CustomEvent("understudy:state", { detail: next }),
  );
}

async function send(message: ExtensionMessage): Promise<void> {
  if (dead || !isContextAlive()) {
    disposeOrphanedContentScript();
    return;
  }
  try {
    const response = await chrome.runtime.sendMessage(message);
    if (response && typeof response === "object" && "error" in response) {
      console.warn("[understudy]", (response as { error: string }).error);
      return;
    }
    if (response && typeof response === "object" && "mode" in response) {
      applyState(response as RecordingSessionState);
    }
  } catch (error) {
    if (isInvalidatedError(error)) {
      disposeOrphanedContentScript();
      return;
    }
    console.warn("[understudy]", error);
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (dead || !isContextAlive()) return false;
  if (!isExtensionMessage(message)) return false;

  if (message.type === "STATE_CHANGED") {
    applyState(message.payload);
    return false;
  }

  if (message.type === "PERSIST_FLOW") {
    const flow = message.payload as Flow;
    const ok = persistFlowLocally(flow);
    if (ok) showSavedBanner(flow.name);
    sendResponse({ ok });
    return true;
  }

  return false;
});

void refreshState();
