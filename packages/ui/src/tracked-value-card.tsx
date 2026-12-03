import type { TrackedField } from "@understudy/domain";
import { formatRelativeTime, formatTrackedValue } from "@understudy/shared";
import { cn } from "./cn";
import { StatusBadge } from "./status-badge";

export interface TrackedValueCardProps {
  field: TrackedField;
  className?: string;
}

export function TrackedValueCard({ field, className }: TrackedValueCardProps) {
  const stale = field.freshness === "stale" || field.status === "stale";

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-surface px-4 py-3 transition-opacity",
        stale && "opacity-55",
        className,
      )}
      title={
        stale
          ? "This value is older than the expected refresh window."
          : undefined
      }
    >
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink" title={field.name}>
            {field.name}
          </p>
          <p
            className={cn(
              "mt-1 font-display text-2xl tracking-tight",
              stale ? "text-ink-muted" : "text-ink",
            )}
          >
            {formatTrackedValue(field.latestValue, field.type)}
          </p>
          {field.changeLabel ? (
            <p className="mt-1 text-xs text-ink-muted">{field.changeLabel}</p>
          ) : (
            <p className="mt-1 text-xs text-ink-subtle">No change</p>
          )}
        </div>
        <StatusBadge status={field.status === "stale" ? "stale" : field.status} />
      </div>
      <p className="mt-3 text-[11px] text-ink-subtle">
        Updated {formatRelativeTime(field.updatedAt)} · Expected {field.expectedCadence}
      </p>
    </div>
  );
}
