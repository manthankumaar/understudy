import { useEffect, useMemo, useState, type CSSProperties } from "react";
import type {
  ExtensionMessage,
  RecordingSessionState,
} from "../shared/messages";
import { EMPTY_SESSION } from "../shared/messages";

async function send<T = RecordingSessionState>(
  message: ExtensionMessage,
): Promise<T> {
  return chrome.runtime.sendMessage(message) as Promise<T>;
}

export function PopupApp() {
  const [state, setState] = useState<RecordingSessionState>(EMPTY_SESSION);
  const [flowName, setFlowName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void send({ type: "GET_STATE" })
      .then((next) => {
        setState(next);
        if (next.flowName) setFlowName(next.flowName);
      })
      .catch(() => setError("Could not reach the extension worker."));

    const onMessage = (message: ExtensionMessage) => {
      if (message.type === "STATE_CHANGED") setState(message.payload);
    };
    chrome.runtime.onMessage.addListener(onMessage);
    return () => chrome.runtime.onMessage.removeListener(onMessage);
  }, []);

  const isTeaching = state.mode !== "idle";

  const statusCopy = useMemo(() => {
    if (state.mode === "recording") return "Listening on this tab";
    if (state.mode === "paused") return "Paused — resume when ready";
    if (state.mode === "selecting_value") return "Click a value on the page";
    return "Ready to learn a recurring lookup";
  }, [state.mode]);

  async function startTeaching() {
    setBusy(true);
    setError(null);
    try {
      const next = await send<RecordingSessionState | { error: string }>({
        type: "START_TEACHING",
        payload: { flowName: flowName || undefined },
      });
      if (next && "error" in next) {
        setError(next.error);
        return;
      }
      setState(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start teaching");
    } finally {
      setBusy(false);
    }
  }

  async function finishTeaching() {
    setBusy(true);
    setError(null);
    try {
      const next = await send<RecordingSessionState | { error: string }>({
        type: "FINISH_TEACHING",
      });
      if (next && "error" in next) {
        setError(next.error);
        return;
      }
      setState(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save check");
    } finally {
      setBusy(false);
    }
  }

  async function discardTeaching() {
    setBusy(true);
    setError(null);
    try {
      setState(await send({ type: "STOP_TEACHING" }));
      setFlowName("");
    } finally {
      setBusy(false);
    }
  }

  /** Clears leftover "last saved" banner so another check can be taught. */
  async function teachAnother() {
    setBusy(true);
    setError(null);
    try {
      setState(await send({ type: "STOP_TEACHING" }));
      setFlowName("");
    } finally {
      setBusy(false);
    }
  }

  const justSaved = Boolean(state.lastSavedFlowId && state.mode === "idle");

  return (
    <main style={styles.shell}>
      <header style={styles.header}>
        <div style={styles.brandMark}>U</div>
        <div>
          <div style={styles.brand}>Understudy</div>
          <div style={styles.tagline}>Record once. Trust run #40.</div>
        </div>
      </header>

      <section style={styles.card}>
        <p style={styles.eyebrow}>Chrome teaching</p>
        <h1 style={styles.title}>
          {isTeaching
            ? "Teaching in progress"
            : justSaved
              ? "Check saved"
              : "Teach me what you check"}
        </h1>
        <p style={styles.body}>
          {isTeaching
            ? statusCopy
            : justSaved
              ? "Opened in your Understudy workspace. You can teach another check anytime."
              : statusCopy}
        </p>

        {justSaved ? (
          <>
            <p style={styles.hint}>
              Last saved: {state.lastSavedFlowId}
            </p>
            {state.lastSavedOpenUrl ? (
              <a
                href={state.lastSavedOpenUrl}
                target="_blank"
                rel="noreferrer"
                style={styles.link}
              >
                Open saved check
              </a>
            ) : null}
            <button
              type="button"
              style={styles.primary}
              disabled={busy}
              onClick={() => void teachAnother()}
            >
              Teach another check
            </button>
            <p style={styles.hint}>
              If the web app says “Check not found”, the flow was deleted (e.g.
              database reset). Teach again to create a new one.
            </p>
          </>
        ) : null}

        {!isTeaching && !justSaved ? (
          <>
            <label style={styles.label} htmlFor="flow-name">
              Flow name
            </label>
            <input
              id="flow-name"
              value={flowName}
              onChange={(e) => setFlowName(e.target.value)}
              placeholder="Supplier stock lookup"
              style={styles.input}
            />
            <button
              type="button"
              style={styles.primary}
              disabled={busy}
              onClick={() => void startTeaching()}
            >
              {busy ? "Starting…" : "Start teaching"}
            </button>
            <p style={styles.hint}>
              Open the supplier portal tab first. Understudy will watch clicks and
              let you tag the values that matter. Teach on localhost:3000 so the
              check can save into the web app.
            </p>
          </>
        ) : null}

        {isTeaching ? (
          <>
            <div style={styles.metaRow}>
              <span>Flow</span>
              <strong>{state.flowName}</strong>
            </div>
            <div style={styles.metaRow}>
              <span>Steps</span>
              <strong>{state.steps.length}</strong>
            </div>
            <div style={styles.metaRow}>
              <span>Values</span>
              <strong>{state.values.length}</strong>
            </div>
            <ul style={styles.stepList}>
              {state.steps.slice(-5).map((step, index) => (
                <li key={`${step.timestamp}-${index}`}>{step.summary}</li>
              ))}
            </ul>
            <button
              type="button"
              style={styles.primary}
              disabled={busy}
              onClick={() => void finishTeaching()}
            >
              {busy ? "Saving…" : "Save check"}
            </button>
            <button
              type="button"
              style={styles.danger}
              disabled={busy}
              onClick={() => void discardTeaching()}
            >
              Discard
            </button>
          </>
        ) : null}

        {error ? <p style={styles.error}>{error}</p> : null}
      </section>

      <footer style={styles.footer}>
        Saves to the local Understudy workspace on localhost:3000
      </footer>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  shell: {
    padding: 16,
    display: "flex",
    flexDirection: "column",
    gap: 14,
    minHeight: 420,
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    display: "grid",
    placeItems: "center",
    background: "#0f766e",
    color: "white",
    fontWeight: 700,
  },
  brand: {
    fontWeight: 700,
    letterSpacing: "-0.03em",
    fontSize: 16,
  },
  tagline: {
    color: "#64748b",
    fontSize: 12,
  },
  card: {
    background: "rgba(255,255,255,0.9)",
    border: "1px solid #e2e8f0",
    borderRadius: 16,
    padding: 16,
    display: "flex",
    flexDirection: "column",
    gap: 10,
    boxShadow: "0 10px 30px rgba(15, 23, 42, 0.06)",
  },
  eyebrow: {
    margin: 0,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    fontSize: 11,
    color: "#0f766e",
    fontWeight: 700,
  },
  title: {
    margin: 0,
    fontSize: 20,
    letterSpacing: "-0.03em",
    lineHeight: 1.2,
  },
  body: {
    margin: 0,
    color: "#475569",
    fontSize: 13,
    lineHeight: 1.45,
  },
  label: {
    fontSize: 12,
    fontWeight: 600,
    color: "#334155",
  },
  input: {
    border: "1px solid #cbd5e1",
    borderRadius: 10,
    padding: "10px 12px",
    outline: "none",
  },
  primary: {
    border: 0,
    borderRadius: 11,
    padding: "11px 14px",
    background: "#0f766e",
    color: "white",
    fontWeight: 700,
    cursor: "pointer",
  },
  danger: {
    border: 0,
    borderRadius: 11,
    padding: "11px 14px",
    background: "#7f1d1d",
    color: "#fecaca",
    fontWeight: 700,
    cursor: "pointer",
  },
  link: {
    color: "#0f766e",
    fontWeight: 700,
    fontSize: 13,
    textDecoration: "underline",
  },
  hint: {
    margin: 0,
    color: "#64748b",
    fontSize: 12,
    lineHeight: 1.4,
  },
  metaRow: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 13,
    color: "#64748b",
  },
  stepList: {
    margin: 0,
    paddingLeft: 18,
    color: "#334155",
    fontSize: 12,
    lineHeight: 1.45,
  },
  error: {
    margin: 0,
    color: "#b91c1c",
    fontSize: 12,
  },
  footer: {
    marginTop: "auto",
    color: "#94a3b8",
    fontSize: 11,
    textAlign: "center",
  },
};
