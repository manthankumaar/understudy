import type { RecordingSessionState } from "../shared/messages";

type OverlayApi = {
  getState: () => RecordingSessionState;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onUndo: () => void;
  onTrackValue: () => void;
  onCancelSelect: () => void;
};

export function mountRecordingOverlay(api: OverlayApi): () => void {
  const existing = document.getElementById("understudy-recording-root");
  if (existing) existing.remove();

  const root = document.createElement("div");
  root.id = "understudy-recording-root";
  Object.assign(root.style, {
    all: "initial",
    position: "fixed",
    left: "50%",
    bottom: "24px",
    transform: "translateX(-50%)",
    zIndex: "2147483647",
    fontFamily:
      '"IBM Plex Sans", ui-sans-serif, system-ui, -apple-system, sans-serif',
  } as CSSStyleDeclaration);

  const shadow = root.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      * { box-sizing: border-box; font-family: inherit; }
      .bar {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        min-width: min(720px, calc(100vw - 32px));
        border-radius: 14px;
        background: #0b1220;
        color: #f8fafc;
        box-shadow: 0 18px 50px rgba(2, 8, 23, 0.45);
        border: 1px solid rgba(148, 163, 184, 0.25);
      }
      .brand {
        font-weight: 700;
        letter-spacing: -0.02em;
        font-size: 13px;
        color: #5eead4;
        white-space: nowrap;
      }
      .status {
        font-size: 12px;
        color: #cbd5e1;
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .pulse {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: #14b8a6;
        box-shadow: 0 0 0 0 rgba(20, 184, 166, 0.6);
        animation: pulse 1.6s infinite;
        flex: none;
      }
      .pulse.paused { background: #f59e0b; animation: none; }
      .pulse.selecting { background: #38bdf8; }
      @keyframes pulse {
        0% { box-shadow: 0 0 0 0 rgba(20, 184, 166, 0.55); }
        70% { box-shadow: 0 0 0 10px rgba(20, 184, 166, 0); }
        100% { box-shadow: 0 0 0 0 rgba(20, 184, 166, 0); }
      }
      button {
        border: 0;
        border-radius: 9px;
        padding: 7px 10px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        background: #1e293b;
        color: #e2e8f0;
      }
      button:hover { background: #334155; }
      button.primary { background: #0f766e; color: white; }
      button.primary:hover { background: #0d9488; }
      button.danger { background: #7f1d1d; color: #fecaca; }
      button.danger:hover { background: #991b1b; }
      .steps {
        margin-top: 8px;
        max-height: 140px;
        overflow: auto;
        padding: 10px 12px;
        border-radius: 12px;
        background: rgba(15, 23, 42, 0.92);
        color: #e2e8f0;
        border: 1px solid rgba(148, 163, 184, 0.2);
        font-size: 12px;
        line-height: 1.45;
      }
      .steps li { margin: 0 0 6px; }
      .steps li:last-child { margin-bottom: 0; }
      .wrap { display: flex; flex-direction: column; gap: 0; }
    </style>
    <div class="wrap">
      <div class="bar">
        <div class="pulse" id="pulse"></div>
        <div class="brand">Understudy</div>
        <div class="status" id="status">Recording…</div>
        <button type="button" id="track">Track value</button>
        <button type="button" id="undo">Undo</button>
        <button type="button" id="pause">Pause</button>
        <button type="button" class="danger" id="stop">Save check</button>
      </div>
      <ol class="steps" id="steps"></ol>
    </div>
  `;

  document.documentElement.appendChild(root);

  const statusEl = shadow.getElementById("status")!;
  const stepsEl = shadow.getElementById("steps")!;
  const pulseEl = shadow.getElementById("pulse")!;
  const pauseBtn = shadow.getElementById("pause") as HTMLButtonElement;
  const trackBtn = shadow.getElementById("track") as HTMLButtonElement;

  const render = () => {
    const state = api.getState();
    const modeLabel =
      state.mode === "paused"
        ? "Paused"
        : state.mode === "selecting_value"
          ? "Click the value to track"
          : `Teaching “${state.flowName}” · ${state.steps.length} step${state.steps.length === 1 ? "" : "s"}`;
    statusEl.textContent = modeLabel;
    pulseEl.className =
      "pulse" +
      (state.mode === "paused" ? " paused" : "") +
      (state.mode === "selecting_value" ? " selecting" : "");
    pauseBtn.textContent = state.mode === "paused" ? "Resume" : "Pause";
    trackBtn.textContent =
      state.mode === "selecting_value" ? "Cancel select" : "Track value";
    stepsEl.innerHTML = state.steps
      .map((step) => `<li>${escapeHtml(step.summary)}</li>`)
      .join("");
  };

  pauseBtn.addEventListener("click", () => {
    const mode = api.getState().mode;
    if (mode === "paused") api.onResume();
    else api.onPause();
  });
  trackBtn.addEventListener("click", () => {
    if (api.getState().mode === "selecting_value") api.onCancelSelect();
    else api.onTrackValue();
  });
  shadow.getElementById("undo")!.addEventListener("click", () => api.onUndo());
  shadow.getElementById("stop")!.addEventListener("click", () => api.onStop());

  const onState = () => render();
  window.addEventListener("understudy:state", onState);
  render();

  return () => {
    window.removeEventListener("understudy:state", onState);
    root.remove();
  };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
