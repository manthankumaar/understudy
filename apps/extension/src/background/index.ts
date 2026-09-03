import {
  FLOW_STORAGE_KEY,
  PENDING_TAUGHT_FLOW_KEY,
  flowFromTaughtSession,
  type Flow,
} from "@understudy/domain";
import {
  EMPTY_SESSION,
  isExtensionMessage,
  type ExtensionMessage,
  type RecordedStepDraft,
  type RecordedValueDraft,
  type RecordingSessionState,
} from "../shared/messages";

const STORAGE_KEY = "understudy.recordingSession";
const WEB_APP_ORIGIN = "http://localhost:3000";

async function loadState(): Promise<RecordingSessionState> {
  const result = await chrome.storage.session.get(STORAGE_KEY);
  return (result[STORAGE_KEY] as RecordingSessionState | undefined) ?? EMPTY_SESSION;
}

async function saveState(state: RecordingSessionState): Promise<void> {
  await chrome.storage.session.set({ [STORAGE_KEY]: state });
  await broadcast(state);
}

async function broadcast(state: RecordingSessionState): Promise<void> {
  const message: ExtensionMessage = { type: "STATE_CHANGED", payload: state };
  try {
    await chrome.runtime.sendMessage(message);
  } catch {
    // popup may be closed
  }
  if (state.tabId != null) {
    try {
      await chrome.tabs.sendMessage(state.tabId, message);
    } catch {
      // content script may not be ready
    }
  }
}

async function getActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function startTeaching(flowName?: string): Promise<RecordingSessionState> {
  const tab = await getActiveTab();
  if (!tab?.id || !tab.url) {
    throw new Error("Open a portal page, then start teaching.");
  }

  const now = new Date().toISOString();
  const navigateStep: RecordedStepDraft = {
    kind: "navigate",
    summary: `Opened ${safeHost(tab.url)}`,
    url: tab.url,
    timestamp: now,
  };

  const next: RecordingSessionState = {
    mode: "recording",
    tabId: tab.id,
    startedAt: now,
    flowName: flowName?.trim() || deriveFlowName(tab.title, tab.url),
    pageUrl: tab.url,
    pageTitle: tab.title ?? null,
    steps: [navigateStep],
    values: [],
    lastSavedFlowId: null,
    lastSavedOpenUrl: null,
  };

  await saveState(next);
  return next;
}

async function stopTeaching(): Promise<RecordingSessionState> {
  const next: RecordingSessionState = { ...EMPTY_SESSION };
  await saveState(next);
  return next;
}

async function finishTeaching(): Promise<
  RecordingSessionState | { error: string }
> {
  const current = await loadState();
  if (current.mode === "idle") {
    return { error: "Nothing to save — start teaching first." };
  }
  if (current.steps.length === 0) {
    return { error: "Record at least one step before finishing." };
  }

  const flow = flowFromTaughtSession({
    flowName: current.flowName,
    pageUrl: current.pageUrl,
    pageTitle: current.pageTitle,
    startedAt: current.startedAt,
    steps: current.steps,
    values: current.values,
  });

  const tabId = current.tabId;
  const openUrl = `${WEB_APP_ORIGIN}/flows/${flow.id}/verify`;

  await chrome.storage.local.set({ [PENDING_TAUGHT_FLOW_KEY]: flow });

  let persisted = false;
  if (tabId != null) {
    persisted = await persistFlowToTab(tabId, flow);
  }

  // Always also write via a localhost tab so the web app can read it.
  if (!persisted) {
    persisted = await persistFlowViaWebAppTab(flow);
  }

  if (!persisted) {
    return {
      error:
        "Could not save into the web app. Keep the demo portal open on localhost:3000, then try Done again.",
    };
  }

  await chrome.tabs.create({ url: openUrl, active: true });

  const next: RecordingSessionState = {
    ...EMPTY_SESSION,
    lastSavedFlowId: flow.id,
    lastSavedOpenUrl: openUrl,
  };
  await saveState(next);

  try {
    await chrome.runtime.sendMessage({
      type: "FLOW_SAVED",
      payload: { flowId: flow.id, openUrl },
    } satisfies ExtensionMessage);
  } catch {
    // popup may be closed
  }

  return next;
}

async function persistFlowToTab(tabId: number, flow: Flow): Promise<boolean> {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!tab.url?.startsWith(WEB_APP_ORIGIN)) {
      return false;
    }
  } catch {
    return false;
  }

  try {
    const response = (await chrome.tabs.sendMessage(tabId, {
      type: "PERSIST_FLOW",
      payload: flow,
    } satisfies ExtensionMessage)) as { ok?: boolean } | undefined;
    if (response?.ok) return true;
  } catch {
    // fall through to executeScript
  }

  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId },
      func: upsertFlowInLocalStorage,
      args: [FLOW_STORAGE_KEY, flow],
    });
    return Boolean(result);
  } catch {
    return false;
  }
}

async function persistFlowViaWebAppTab(flow: Flow): Promise<boolean> {
  const tab = await chrome.tabs.create({
    url: `${WEB_APP_ORIGIN}/dashboard`,
    active: false,
  });
  if (!tab.id) return false;

  const tabId = tab.id;
  const ok = await waitForTabComplete(tabId)
    .then(() =>
      chrome.scripting.executeScript({
        target: { tabId },
        func: upsertFlowInLocalStorage,
        args: [FLOW_STORAGE_KEY, flow],
      }),
    )
    .then((results) => Boolean(results[0]?.result))
    .catch(() => false);

  // Leave the helper tab; the finished-flow tab will be focused separately.
  try {
    await chrome.tabs.remove(tabId);
  } catch {
    // ignore
  }
  return ok;
}

function waitForTabComplete(tabId: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      reject(new Error("Tab load timeout"));
    }, 15000);

    function listener(
      updatedTabId: number,
      info: { status?: string },
    ): void {
      if (updatedTabId === tabId && info.status === "complete") {
        clearTimeout(timeout);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    }

    chrome.tabs.get(tabId).then((tab) => {
      if (tab.status === "complete") {
        clearTimeout(timeout);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
        return;
      }
      chrome.tabs.onUpdated.addListener(listener);
    }, reject);
  });
}

function upsertFlowInLocalStorage(key: string, flow: Flow): boolean {
  try {
    const raw = localStorage.getItem(key);
    let flows: Flow[] = [];
    if (raw) {
      try {
        flows = JSON.parse(raw) as Flow[];
        if (!Array.isArray(flows)) flows = [];
      } catch {
        flows = [];
      }
    }
    const idx = flows.findIndex((f) => f.id === flow.id);
    if (idx >= 0) flows[idx] = flow;
    else flows.unshift(flow);
    localStorage.setItem(key, JSON.stringify(flows));
    return true;
  } catch {
    return false;
  }
}

async function setMode(
  mode: RecordingSessionState["mode"],
): Promise<RecordingSessionState> {
  const current = await loadState();
  if (current.mode === "idle" && mode !== "idle") {
    return current;
  }
  const next = { ...current, mode };
  await saveState(next);
  return next;
}

async function appendStep(step: RecordedStepDraft): Promise<RecordingSessionState> {
  const current = await loadState();
  if (current.mode !== "recording") return current;
  const next = { ...current, steps: [...current.steps, step] };
  await saveState(next);
  return next;
}

async function appendValue(value: RecordedValueDraft): Promise<RecordingSessionState> {
  const current = await loadState();
  if (current.mode !== "selecting_value" && current.mode !== "recording") {
    return current;
  }
  const next: RecordingSessionState = {
    ...current,
    mode: "recording",
    values: [...current.values, value],
    steps: [
      ...current.steps,
      {
        kind: "extract",
        summary: `Tracked “${value.name}” = ${value.rawText}`,
        selectorHint: value.selectorHint,
        accessibleName: value.accessibleName,
        timestamp: value.timestamp,
      },
    ],
  };
  await saveState(next);
  return next;
}

async function undoLastStep(): Promise<RecordingSessionState> {
  const current = await loadState();
  if (current.steps.length <= 1) return current;
  const removed = current.steps[current.steps.length - 1];
  const nextSteps = current.steps.slice(0, -1);
  const nextValues =
    removed.kind === "extract" ? current.values.slice(0, -1) : current.values;
  const next = { ...current, steps: nextSteps, values: nextValues };
  await saveState(next);
  return next;
}

function safeHost(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "page";
  }
}

function deriveFlowName(title: string | undefined, url: string): string {
  if (title?.trim()) return `${title.trim()} lookup`;
  return `${safeHost(url)} lookup`;
}

chrome.runtime.onInstalled.addListener(() => {
  void saveState(EMPTY_SESSION);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!isExtensionMessage(message)) return false;

  void (async () => {
    try {
      switch (message.type) {
        case "PING":
          sendResponse({ ok: true });
          break;
        case "GET_STATE":
          sendResponse(await loadState());
          break;
        case "START_TEACHING":
          sendResponse(await startTeaching(message.payload?.flowName));
          break;
        case "STOP_TEACHING":
          sendResponse(await stopTeaching());
          break;
        case "FINISH_TEACHING":
          sendResponse(await finishTeaching());
          break;
        case "PAUSE_TEACHING":
          sendResponse(await setMode("paused"));
          break;
        case "RESUME_TEACHING":
          sendResponse(await setMode("recording"));
          break;
        case "ENTER_VALUE_SELECT":
          sendResponse(await setMode("selecting_value"));
          break;
        case "CANCEL_VALUE_SELECT":
          sendResponse(await setMode("recording"));
          break;
        case "UNDO_LAST_STEP":
          sendResponse(await undoLastStep());
          break;
        case "RECORD_STEP":
          sendResponse(await appendStep(message.payload));
          break;
        case "RECORD_VALUE":
          sendResponse(await appendValue(message.payload));
          break;
        default:
          sendResponse(await loadState());
      }
    } catch (error) {
      sendResponse({
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  })();

  return true;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void (async () => {
    const state = await loadState();
    if (state.tabId === tabId && state.mode !== "idle") {
      await saveState(EMPTY_SESSION);
    }
  })();
});
