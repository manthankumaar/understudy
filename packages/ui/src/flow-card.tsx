"use client";

import type { Flow } from "@understudy/domain";
import { formatRelativeTime, formatTrackedValue } from "@understudy/shared";
import { MoreHorizontal } from "lucide-react";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { cn } from "./cn";
import { StatusBadge } from "./status-badge";

export interface FlowCardProps {
  flow: Flow;
  href?: string;
  onRunNow?: () => void;
  onDelete?: () => void;
  className?: string;
}

export function FlowCard({ flow, href, onRunNow, onDelete, className }: FlowCardProps) {
  const primary = flow.trackedFields[0];
  const secondary = flow.trackedFields[1];
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!menuOpen) return;
    function onPointer(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <article
      className={cn(
        "group min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-[0_1px_0_rgba(18,24,28,0.04)] transition hover:border-ink/15 hover:shadow-sm",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            {href ? (
              <h3 className="min-w-0 flex-1 font-display text-lg text-ink">
                <a
                  href={href}
                  title={flow.name}
                  className="block truncate rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                >
                  {flow.name}
                </a>
              </h3>
            ) : (
              <h3
                className="min-w-0 flex-1 truncate font-display text-lg text-ink"
                title={flow.name}
              >
                {flow.name}
              </h3>
            )}
            <StatusBadge className="shrink-0" status={flow.status} />
          </div>
          <p className="mt-1 truncate text-sm text-ink-muted">{flow.domain}</p>
        </div>
        {onDelete ? (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              className="rounded-lg p-1.5 text-ink-muted transition hover:bg-surface-muted group-hover:opacity-100 focus-visible:opacity-100 sm:opacity-0"
              aria-label={`Actions for ${flow.name}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={(e: MouseEvent) => {
                e.preventDefault();
                e.stopPropagation();
                setMenuOpen((open) => !open);
              }}
            >
              <MoreHorizontal className="size-4" />
            </button>
            {menuOpen ? (
              <div
                id={menuId}
                role="menu"
                className="absolute right-0 z-20 mt-1 min-w-40 rounded-xl border border-border bg-surface p-1 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="w-full rounded-lg px-3 py-2 text-left text-sm text-status-quarantined hover:bg-status-quarantined-bg"
                  onClick={(e: MouseEvent) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setMenuOpen(false);
                    onDelete();
                  }}
                >
                  Delete check
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {primary ? (
          <div>
            <p className="truncate text-xs text-ink-muted" title={primary.name}>
              {primary.name}
            </p>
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
            <p className="truncate text-xs text-ink-muted" title={secondary.name}>
              {secondary.name}
            </p>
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
              {flow.status === "paused" ? "Resume" : "Run now"}
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
