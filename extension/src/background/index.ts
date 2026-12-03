import {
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
  type ReplayLocator,
} from "../shared/messages";
import { API_ORIGIN, WEB_APP_ORIGIN } from "../shared/env";

const STORAGE_KEY = "understudy.recordingSession";
const FLOWS_API = `${API_ORIGIN}/flows`;

let replayTabId: number | null = null;
let replayTabOwned = false;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
  let persistError: string | undefined;
  if (tabId != null) {
    const result = await persistFlowToTab(tabId, flow);
    persisted = result.ok;
    persistError = result.error;
  }

  // Fallback: open a signed-in web app tab and POST via page cookies.
  if (!persisted) {
    const result = await persistFlowViaWebAppTab(flow);
    persisted = result.ok;
    persistError = result.error ?? persistError;
  }

  if (!persisted) {
    return {
      error:
        persistError ??
        "Could not save into Understudy. Sign in at localhost:3000, keep the demo portal open, then try Save check again.",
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

async function persistFlowToTab(
  tabId: number,
  flow: Flow,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!tab.url?.startsWith(WEB_APP_ORIGIN)) {
      return { ok: false };
    }
  } catch {
    return { ok: false };
  }

  try {
    const response = (await chrome.tabs.sendMessage(tabId, {
      type: "PERSIST_FLOW",
      payload: flow,
    } satisfies ExtensionMessage)) as
      | { ok?: boolean; error?: string }
      | undefined;
    if (response?.ok) return { ok: true };
    if (response?.error) return { ok: false, error: response.error };
  } catch {
    // fall through to executeScript
  }

  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId },
      func: postFlowToApi,
      args: [FLOWS_API, flow],
    });
    const payload = result as { ok?: boolean; error?: string } | undefined;
    return { ok: Boolean(payload?.ok), error: payload?.error };
  } catch {
    return { ok: false };
  }
}

async function persistFlowViaWebAppTab(
  flow: Flow,
): Promise<{ ok: boolean; error?: string }> {
  const tab = await chrome.tabs.create({
    url: `${WEB_APP_ORIGIN}/dashboard`,
    active: false,
  });
  if (!tab.id) return { ok: false };

  const tabId = tab.id;
  const result = await waitForTabComplete(tabId)
    .then(() =>
      chrome.scripting.executeScript({
        target: { tabId },
        func: postFlowToApi,
        args: [FLOWS_API, flow],
      }),
    )
    .then((results) => {
      const payload = results[0]?.result as
        | { ok?: boolean; error?: string }
        | undefined;
      return { ok: Boolean(payload?.ok), error: payload?.error };
    })
    .catch(() => ({ ok: false as const }));

  try {
    await chrome.tabs.remove(tabId);
  } catch {
    // ignore
  }
  return result;
}

function waitForTabComplete(tabId: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      reject(new Error("Tab load timeout"));
    }, 20000);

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

async function waitForTabLoad(tabId: number): Promise<void> {
  let sawLoading = false;
  for (let i = 0; i < 80; i += 1) {
    const tab = await chrome.tabs.get(tabId);
    if (tab.status === "loading") sawLoading = true;
    if (tab.status === "complete" && (sawLoading || i > 3)) return;
    await sleep(250);
  }
  throw new Error("Timed out waiting for the page to load.");
}

async function replayNavigate(url: string): Promise<{ ok: true }> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("This check has no valid page URL to replay.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Can only replay http(s) pages.");
  }

  const refreshFeed = parsed.hostname.includes("youtube.com");
  const existing =
    replayTabId != null
      ? await chrome.tabs.get(replayTabId).catch(() => undefined)
      : undefined;

  let tabId = existing?.id ?? null;
  if (tabId == null) {
    const created = await chrome.tabs.create({ url, active: true });
    if (!created.id) throw new Error("Could not open a tab to replay this check.");
    tabId = created.id;
    replayTabOwned = true;
    await waitForTabLoad(tabId);
  } else {
    await chrome.tabs.update(tabId, { url, active: true });
    await waitForTabLoad(tabId);
    if (refreshFeed) {
      await chrome.tabs.reload(tabId);
      await waitForTabLoad(tabId);
    }
  }

  replayTabId = tabId;
  await sleep(refreshFeed ? 2500 : 600);
  return { ok: true };
}

async function replayFinish(): Promise<{ ok: true }> {
  const tabId = replayTabId;
  const owned = replayTabOwned;
  replayTabId = null;
  replayTabOwned = false;
  if (owned && tabId != null) {
    await sleep(600);
    await chrome.tabs.remove(tabId).catch(() => undefined);
  }
  return { ok: true };
}

async function sendReplayToTab(
  type: "REPLAY_CLICK" | "REPLAY_EXTRACT",
  locator: ReplayLocator,
): Promise<unknown> {
  if (replayTabId == null) {
    throw new Error("Open the page first — nothing is being replayed yet.");
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    try {
      return await chrome.tabs.sendMessage(replayTabId, {
        type,
        payload: locator,
      } satisfies ExtensionMessage);
    } catch (error) {
      lastError = error;
      await sleep(400);
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Could not reach the live page. Reload the Understudy extension and try again.");
}

async function postFlowToApi(
  apiUrl: string,
  flow: Flow,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(flow),
    });
    if (response.status === 401) {
      return {
        ok: false,
        error: "Sign in to Understudy at localhost:3000, then try again.",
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
      error: error instanceof Error ? error.message : "Network error",
    };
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
        nearbyLabel: value.nearbyLabel,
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
  const host = safeHost(url);
  const raw = title?.trim();
  if (!raw) return `${host} lookup`;
  const first =
    raw.split(/\s+[|\-–—:]\s+/)[0]?.trim() ||
    raw.split(":")[0]?.trim() ||
    raw;
  const clipped =
    first.length > 42 ? `${first.slice(0, 39).trimEnd()}…` : first;
  if (/lookup$/i.test(clipped)) return clipped;
  return `${clipped} lookup`;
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
        case "REPLAY_NAVIGATE":
          sendResponse(await replayNavigate(message.payload.url));
          break;
        case "REPLAY_CLICK":
          sendResponse(await sendReplayToTab("REPLAY_CLICK", message.payload));
          break;
        case "REPLAY_EXTRACT":
          sendResponse(await sendReplayToTab("REPLAY_EXTRACT", message.payload));
          break;
        case "REPLAY_FINISH":
          sendResponse(await replayFinish());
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
  if (replayTabId === tabId) {
    replayTabId = null;
    replayTabOwned = false;
  }
  void (async () => {
    const state = await loadState();
    if (state.tabId === tabId && state.mode !== "idle") {
      await saveState(EMPTY_SESSION);
    }
  })();
});
