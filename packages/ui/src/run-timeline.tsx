import type { RunStep } from "@understudy/domain";
import {
  Check,
  Circle,
  Loader2,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "./cn";
import { RecoveryExplanationCard } from "./recovery-explanation";

export interface RunTimelineProps {
  steps: RunStep[];
  className?: string;
}

function StepGlyph({ status }: { status: RunStep["status"] }) {
  if (status === "success") {
    return <Check className="size-4 text-[#1f7a4d]" strokeWidth={2.5} aria-hidden />;
  }
  if (status === "failed") {
    return <X className="size-4 text-[#9b3d3d]" strokeWidth={2.5} aria-hidden />;
  }
  if (status === "recovered") {
    return <Sparkles className="size-4 text-[#2f6f8f]" aria-hidden />;
  }
  if (status === "running") {
    return <Loader2 className="size-4 animate-spin text-[#0f766e]" aria-hidden />;
  }
  return <Circle className="size-3.5 text-[#94a3b8]" aria-hidden />;
}

function statusLabel(status: RunStep["status"]): string {
  switch (status) {
    case "success":
      return "Success";
    case "failed":
      return "Failed";
    case "recovered":
      return "Recovered";
    case "running":
      return "Running";
    case "skipped":
      return "Skipped";
    default:
      return "Pending";
  }
}

function detailIsRedundant(label: string, detail: string): boolean {
  return label.trim().toLowerCase() === detail.trim().toLowerCase();
}

export function RunTimeline({ steps, className }: RunTimelineProps) {
  const ordered = [...steps].sort((a, b) => a.order - b.order);

  return (
    <ol className={cn("relative flex flex-col gap-2", className)} aria-label="Run timeline">
      {ordered.map((step, index) => {
        const isLast = index === ordered.length - 1;
        const showDetail =
          Boolean(step.detail) && !detailIsRedundant(step.label, step.detail!);

        return (
          <li key={step.id} className="relative flex items-start gap-4 pb-2">
            {!isLast ? (
              <span
                className="absolute left-[15px] top-9 bottom-[-2.5rem] w-px bg-border"
                aria-hidden
              />
            ) : null}

            <div
              className={cn(
                "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border bg-surface",
                step.status === "success" && "border-[#1f7a4d]/35 bg-[#e8f6ee]",
                step.status === "failed" && "border-[#9b3d3d]/35 bg-[#f8e8e8]",
                step.status === "recovered" && "border-[#2f6f8f]/35 bg-[#e7f3f8]",
                step.status === "running" && "border-[#0f766e]/35",
                (step.status === "pending" || step.status === "skipped") &&
                  "border-border",
              )}
              aria-label={statusLabel(step.status)}
            >
              <StepGlyph status={step.status} />
            </div>

            <div className="min-w-0 flex-1 space-y-3 pb-2">
              <div className="flex items-start justify-between gap-4">
                <p className="text-sm font-medium leading-snug text-ink">{step.label}</p>
                {step.startedAt || step.completedAt ? (
                  <time className="shrink-0 pt-0.5 font-mono text-[11px] tabular-nums text-ink-subtle">
                    {formatClock(step.startedAt ?? step.completedAt!)}
                  </time>
                ) : null}
              </div>

              {showDetail ? (
                <p className="text-sm leading-relaxed text-ink-muted">{step.detail}</p>
              ) : null}

              {step.recovery ? (
                <RecoveryExplanationCard
                  recovery={step.recovery}
                  compact
                  className="mt-2"
                />
              ) : null}

              {step.status === "failed" && !step.recovery ? (
                <p className="inline-flex items-center gap-1.5 pt-1 text-xs text-[#9b3d3d]">
                  <ShieldAlert className="size-3.5 shrink-0" aria-hidden />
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
