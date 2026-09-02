import type { Flow } from "@understudy/domain";
import { formatRelativeTime, formatTrackedValue } from "@understudy/shared";
import { MoreHorizontal } from "lucide-react";
import type { MouseEvent } from "react";
import { cn } from "./cn";
import { StatusBadge } from "./status-badge";

export interface FlowCardProps {
  flow: Flow;
  href?: string;
  onRunNow?: () => void;
  className?: string;
}

export function FlowCard({ flow, href, onRunNow, className }: FlowCardProps) {
  const primary = flow.trackedFields[0];
  const secondary = flow.trackedFields[1];

  return (
    <article
      className={cn(
        "group rounded-2xl border border-border bg-surface p-5 shadow-[0_1px_0_rgba(18,24,28,0.04)] transition hover:border-ink/15 hover:shadow-sm",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {href ? (
              <h3 className="truncate font-display text-lg text-ink">
                <a
                  href={href}
                  className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                >
                  {flow.name}
                </a>
              </h3>
            ) : (
              <h3 className="truncate font-display text-lg text-ink">{flow.name}</h3>
            )}
            <StatusBadge status={flow.status} />
          </div>
          <p className="mt-1 text-sm text-ink-muted">{flow.domain}</p>
        </div>
        <button
          type="button"
          className="rounded-lg p-1.5 text-ink-muted opacity-0 transition hover:bg-surface-muted group-hover:opacity-100 focus-visible:opacity-100"
          aria-label={`Actions for ${flow.name}`}
          onClick={(e: MouseEvent) => e.preventDefault()}
        >
          <MoreHorizontal className="size-4" />
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {primary ? (
          <div>
            <p className="text-xs text-ink-muted">{primary.name}</p>
            <p
              className={cn(
                "mt-0.5 font-display text-2xl",
                primary.freshness === "stale" ? "text-ink-muted opacity-60" : "text-ink",
              )}
            >
              {formatTrackedValue(primary.latestValue, primary.type)}
            </p>
            <p className="text-xs text-ink-subtle">{primary.changeLabel ?? "No change"}</p>
          </div>
        ) : null}
        {secondary ? (
          <div>
            <p className="text-xs text-ink-muted">{secondary.name}</p>
            <p
              className={cn(
                "mt-0.5 font-display text-2xl",
                secondary.freshness === "stale" ? "text-ink-muted opacity-60" : "text-ink",
              )}
            >
              {formatTrackedValue(secondary.latestValue, secondary.type)}
            </p>
            <p className="text-xs text-ink-subtle">
              {secondary.changeLabel ?? "No change"}
            </p>
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4 text-xs text-ink-muted">
        <p>
          Last checked {formatRelativeTime(flow.lastRunAt)}
          {flow.nextRunAt ? ` · Next ${formatRelativeTime(flow.nextRunAt)}` : null}
        </p>
        <div className="flex items-center gap-2">
          {href ? (
            <a
              href={href}
              className="rounded-full border border-border bg-surface px-3 py-1.5 font-medium text-ink transition hover:border-ink/20 hover:bg-surface-muted"
            >
              View history
            </a>
          ) : null}
          {onRunNow ? (
            <button
              type="button"
              onClick={(e: MouseEvent) => {
                e.preventDefault();
                onRunNow();
              }}
              className="rounded-full border border-border bg-surface px-3 py-1.5 font-medium text-ink transition hover:border-ink/20 hover:bg-surface-muted"
            >
              Run now
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
