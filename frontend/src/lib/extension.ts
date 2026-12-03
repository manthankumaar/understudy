type BridgeType =
  | "PING"
  | "START_TEACHING"
  | "GET_STATE"
  | "REPLAY_NAVIGATE"
  | "REPLAY_CLICK"
  | "REPLAY_EXTRACT"
  | "REPLAY_FINISH";

type BridgeResponse<T> = {
  source?: string;
  requestId?: string;
  ok?: boolean;
  response?: T;
  error?: string;
};

export type ExtensionSessionState = {
  mode?: "idle" | "recording" | "selecting_value" | "paused";
};

export type ReplayLocator = {
  selectorHint?: string;
  accessibleName?: string;
  nearbyLabel?: string;
  occurrence?: number;
};

export type ReplayFindResult = {
  raw: string | null;
  find: {
    element: {
      id: string;
      text: string;
      accessibleName?: string;
      nearbyLabel?: string;
      selectorHint?: string;
      tagName?: string;
      visible?: boolean;
    } | null;
    recovered: boolean;
    confidence?: number;
    failureReason?: string;
    recoverySignals?: Array<{ id: string; label: string; matched: boolean }>;
  };
};

function isPresent(): boolean {
  return document.documentElement.dataset.understudy === "ready";
}

function request<T>(
  type: BridgeType,
  payload?: unknown,
  timeoutMs = 800,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const requestId = crypto.randomUUID();
    const timer = window.setTimeout(() => {
      window.removeEventListener("message", onMessage);
      reject(new Error("Extension did not respond"));
    }, timeoutMs);

    function onMessage(event: MessageEvent<BridgeResponse<T>>) {
      const data = event.data;
      if (data?.source !== "understudy-extension" || data.requestId !== requestId) return;
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      if (data.ok) {
        resolve(data.response as T);
        return;
      }
      reject(new Error(data.error ?? "Extension unavailable"));
    }

    window.addEventListener("message", onMessage);
    window.postMessage(
      { source: "understudy-web", type, requestId, payload },
      window.location.origin,
    );
  });
}

export async function pingExtension(): Promise<boolean> {
  if (typeof window === "undefined" || !isPresent()) return false;
  try {
    await request("PING");
    return true;
  } catch {
    return false;
  }
}

export async function getExtensionState(): Promise<ExtensionSessionState | null> {
  if (typeof window === "undefined" || !isPresent()) return null;
  try {
    return await request<ExtensionSessionState>("GET_STATE");
  } catch {
    return null;
  }
}

export async function startTeaching(flowName?: string): Promise<ExtensionSessionState> {
  return request<ExtensionSessionState>("START_TEACHING", { flowName });
}

export async function replayNavigate(url: string): Promise<void> {
  if (!isPresent()) {
    throw new Error(
      "Install or reload the Understudy Chrome extension to replay this check on the live page.",
    );
  }
  await request("REPLAY_NAVIGATE", { url }, 25000);
}

export async function replayClick(locator: ReplayLocator): Promise<ReplayFindResult> {
  return request<ReplayFindResult>("REPLAY_CLICK", locator, 12000);
}

export async function replayExtract(locator: ReplayLocator): Promise<ReplayFindResult> {
  return request<ReplayFindResult>("REPLAY_EXTRACT", locator, 12000);
}

export async function replayFinish(): Promise<void> {
  if (!isPresent()) return;
  try {
    await request("REPLAY_FINISH", undefined, 8000);
  } catch {
    // Closing the live tab is best-effort.
  }
}
