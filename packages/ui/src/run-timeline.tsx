import type { RunStep } from "@understudy/domain";
import { CheckCircle2, Circle, Loader2, ShieldAlert, Sparkles, XCircle } from "lucide-react";
import { cn } from "./cn";
import { RecoveryExplanationCard } from "./recovery-explanation";

const STEP_ICON = {
  pending: Circle,
  running: Loader2,
  success: CheckCircle2,
  recovered: Sparkles,
  failed: XCircle,
  skipped: Circle,
} as const;

export interface RunTimelineProps {
  steps: RunStep[];
  className?: string;
}

export function RunTimeline({ steps, className }: RunTimelineProps) {
  const ordered = [...steps].sort((a, b) => a.order - b.order);

  return (
    <ol className={cn("relative space-y-0", className)} aria-label="Run timeline">
      {ordered.map((step, index) => {
        const Icon = STEP_ICON[step.status];
        const isLast = index === ordered.length - 1;
        return (
          <li key={step.id} className="relative flex gap-4 pb-8 last:pb-0">
            {!isLast ? (
              <span
                className="absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-px bg-border"
                aria-hidden
              />
            ) : null}
            <div
              className={cn(
                "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border bg-surface",
                step.status === "success" && "border-status-healthy/30 text-status-healthy",
                step.status === "recovered" &&
                  "border-status-recovered/30 text-status-recovered",
                step.status === "failed" &&
                  "border-status-quarantined/30 text-status-quarantined",
                step.status === "running" && "border-accent/30 text-accent",
                (step.status === "pending" || step.status === "skipped") &&
                  "border-border text-ink-subtle",
              )}
            >
              <Icon
                className={cn("size-4", step.status === "running" && "animate-spin")}
                aria-hidden
              />
              {step.status === "failed" ? (
                <span className="sr-only">Failed</span>
              ) : null}
            </div>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                {step.startedAt || step.completedAt ? (
                  <time className="font-mono text-[11px] text-ink-subtle">
                    {formatClock(step.startedAt ?? step.completedAt!)}
                  </time>
                ) : null}
                <p className="text-sm font-medium text-ink">{step.label}</p>
              </div>
              {step.detail ? (
                <p className="mt-1 text-sm text-ink-muted">{step.detail}</p>
              ) : null}
              {step.recovery ? (
                <RecoveryExplanationCard recovery={step.recovery} className="mt-3" />
              ) : null}
              {step.status === "failed" && !step.recovery ? (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-status-quarantined">
                  <ShieldAlert className="size-3.5" aria-hidden />
                  Needs review
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function formatClock(iso: string) {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}
