"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { Chrome, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getExtensionState, pingExtension, startTeaching } from "@/lib/extension";

export function TeachCheckButton({
  label = "Teach a check",
  align = "end",
}: {
  label?: string;
  align?: "end" | "center";
}) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [promptInstall, setPromptInstall] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!promptInstall) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setPromptInstall(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [promptInstall]);

  async function onTeachClick() {
    setBusy(true);
    setStatus(null);
    try {
      const available = await pingExtension();
      if (!available) {
        setPromptInstall(true);
        return;
      }

      const current = await getExtensionState();
      if (current?.mode && current.mode !== "idle") {
        setStatus("Teaching is already running on this tab.");
        return;
      }

      await startTeaching();
      setStatus("Teaching started. The Understudy bar should appear on this tab.");
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Could not start teaching.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div
        className={
          align === "center"
            ? "flex flex-col items-center gap-2"
            : "flex flex-col items-end gap-2"
        }
      >
        <Button onClick={() => void onTeachClick()} disabled={busy}>
          {busy ? "Starting…" : label}
        </Button>
        {status ? (
          <p className="max-w-xs text-right text-xs text-ink-muted" role="status">
            {status}
          </p>
        ) : null}
      </div>

      {promptInstall ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4"
          role="presentation"
          onClick={() => setPromptInstall(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Chrome className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
                <div>
                  <h2 id={titleId} className="font-display text-xl text-ink">
                    Install the Chrome extension
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    Teaching a check happens in Chrome. Load the Understudy
                    extension, then try this button again.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="rounded-full p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
                onClick={() => setPromptInstall(false)}
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-ink-muted">
              <li>
                From the repo, run{" "}
                <code className="font-mono text-ink">npm run dev:extension</code>
              </li>
              <li>
                Open <code className="font-mono text-ink">chrome://extensions</code>{" "}
                → Developer mode → Load unpacked
              </li>
              <li>
                Select <code className="font-mono text-ink">extension/dist</code>
              </li>
            </ol>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setPromptInstall(false)}>
                I’ll install it
              </Button>
              <Button asChild size="sm" variant="secondary">
                <Link href="/onboarding">Open setup guide</Link>
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
