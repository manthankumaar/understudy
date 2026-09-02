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
  const prevLabel = formatTrackedValue(previous ?? null, type);
  const currLabel = formatTrackedValue(current ?? null, type);
  const changed = prevLabel !== currLabel;

  return (
    <div className={cn("flex flex-wrap items-center gap-2 text-sm", className)}>
      <span className="text-ink-subtle line-through decoration-ink-subtle/40">{prevLabel}</span>
      <span className="text-ink-subtle" aria-hidden>
        →
      </span>
      <span className={cn("font-medium", changed ? "text-ink" : "text-ink-muted")}>
        {currLabel}
      </span>
      {!changed ? <span className="text-xs text-ink-subtle">No change</span> : null}
    </div>
  );
}
