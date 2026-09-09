import { formatTrackedValue } from "@understudy/shared";
import type { ValueType } from "@understudy/domain";
import { cn } from "./cn";

export interface ValueDiffProps {
  previous: string | number | null | undefined;
  current: string | number | null | undefined;
  type: ValueType;
  className?: string;
}

export function ValueDiff({ previous, current, type, className }: ValueDiffProps) {
  if (previous === null || previous === undefined) return null;

  const prevLabel = formatTrackedValue(previous, type);
  const currLabel = formatTrackedValue(current ?? null, type);
  if (!prevLabel || prevLabel === "—") return null;

  const changed = prevLabel !== currLabel;

  if (!changed) {
    return (
      <p className={cn("text-xs text-ink-subtle", className)}>No change from last run</p>
    );
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-2 text-sm", className)}>
      <span className="text-ink-subtle line-through decoration-ink-subtle/40">
        {prevLabel}
      </span>
      <span className="text-ink-subtle" aria-hidden>
        →
      </span>
      <span className="font-medium text-ink">{currLabel}</span>
    </div>
  );
}
