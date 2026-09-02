import type { Freshness } from "@understudy/domain";
import { cn } from "./cn";

const LABELS: Record<Freshness, string> = {
  fresh: "Fresh",
  aging: "Aging",
  stale: "Stale",
  unknown: "Unknown",
};

export interface FreshnessIndicatorProps {
  freshness: Freshness;
  className?: string;
}

export function FreshnessIndicator({ freshness, className }: FreshnessIndicatorProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[11px] font-medium",
        freshness === "fresh" && "text-status-healthy",
        freshness === "aging" && "text-status-attention",
        freshness === "stale" && "text-status-stale",
        freshness === "unknown" && "text-ink-subtle",
        className,
      )}
      title={
        freshness === "stale"
          ? "This value is older than the expected refresh window."
          : undefined
      }
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          freshness === "fresh" && "bg-status-healthy",
          freshness === "aging" && "bg-status-attention",
          freshness === "stale" && "bg-status-stale",
          freshness === "unknown" && "bg-ink-subtle",
        )}
        aria-hidden
      />
      {LABELS[freshness]}
    </span>
  );
}
