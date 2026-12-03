import type { Flow } from "@understudy/domain";
import type { ExtensionMessage, RecordingSessionState } from "../shared/messages";
import { EMPTY_SESSION, isExtensionMessage } from "../shared/messages";
import { API_ORIGIN } from "../shared/env";
import { mountRecordingOverlay } from "./overlay";
import { startInteractionCapture, stopInteractionCapture } from "./capture";
import { clickLive, extractLive } from "./replay";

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

async function persistFlowViaApi(flow: Flow): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch(`${API_ORIGIN}/flows`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(flow),
    });
    if (response.status === 401) {
      return {
        ok: false,
        error: "Sign in to Understudy in this browser, then try Save check again.",
      };
    }
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      return { ok: false, error: body?.error ?? `Save failed (${response.status})` };
    }
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not reach Understudy API",
    };
  }
}

function announcePresence(): void {
  if (dead || !isContextAlive()) return;
  document.documentElement.dataset.understudy = "ready";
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
  delete document.documentElement.dataset.understudy;
  showReloadBanner();
}

const PAGE_MESSAGE_TYPES = new Set([
  "PING",
  "START_TEACHING",
  "GET_STATE",
  "REPLAY_NAVIGATE",
  "REPLAY_CLICK",
  "REPLAY_EXTRACT",
  "REPLAY_FINISH",
]);

type PageBridgeRequest = {
  source?: string;
  type?: string;
  requestId?: string;
  payload?: unknown;
};

function replyToPage(
  requestId: string | undefined,
  payload: { ok: boolean; response?: unknown; error?: string },
): void {
  if (!requestId) return;
  window.postMessage(
    { source: "understudy-extension", requestId, ...payload },
    window.location.origin,
  );
}

function onPageMessage(event: MessageEvent<PageBridgeRequest>): void {
  if (event.source !== window) return;
  if (event.origin !== window.location.origin) return;
  const data = event.data;
  if (data?.source !== "understudy-web") return;
  if (!data.type || !PAGE_MESSAGE_TYPES.has(data.type)) return;

  if (dead || !isContextAlive()) {
    replyToPage(data.requestId, { ok: false, error: "Extension unavailable" });
    return;
  }

  const message = {
    type: data.type,
    payload: data.payload,
  } as ExtensionMessage;

  void chrome.runtime
    .sendMessage(message)
    .then((response: unknown) => {
      if (response && typeof response === "object" && "error" in response) {
        replyToPage(data.requestId, {
          ok: false,
          error: String((response as { error: unknown }).error),
        });
        return;
      }
      if (
        data.type === "START_TEACHING" &&
        response &&
        typeof response === "object" &&
        "mode" in response
      ) {
        applyState(response as RecordingSessionState);
      }
      replyToPage(data.requestId, { ok: true, response });
    })
    .catch((error: unknown) => {
      if (isInvalidatedError(error)) disposeOrphanedContentScript();
      replyToPage(data.requestId, {
        ok: false,
        error: error instanceof Error ? error.message : "Extension unavailable",
      });
    });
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
    void persistFlowViaApi(flow).then((result) => {
      if (result.ok) showSavedBanner(flow.name);
      sendResponse(result);
    });
    return true;
  }

  if (message.type === "REPLAY_EXTRACT") {
    void extractLive(message.payload).then((result) => sendResponse(result));
    return true;
  }

  if (message.type === "REPLAY_CLICK") {
    void clickLive(message.payload).then((result) => sendResponse(result));
    return true;
  }

  return false;
});

window.addEventListener("message", onPageMessage);
announcePresence();
void refreshState();
