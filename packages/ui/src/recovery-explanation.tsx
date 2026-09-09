import type { RecoveryExplanation } from "@understudy/domain";
import { Check, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "./cn";

export interface RecoveryExplanationCardProps {
  recovery: RecoveryExplanation;
  className?: string;
  actions?: ReactNode;
  /** Tighter layout for embedding inside the run timeline */
  compact?: boolean;
}

export function RecoveryExplanationCard({
  recovery,
  className,
  actions,
  compact = false,
}: RecoveryExplanationCardProps) {
  const pct = Math.round(recovery.confidence * 100);

  return (
    <div
      className={cn(
        "relative isolate rounded-2xl border border-status-recovered/25 bg-status-recovered-bg/60",
        compact ? "p-3.5" : "p-5",
        className,
      )}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-status-recovered">
        Recovered automatically
      </p>
      {!compact && recovery.summary.toLowerCase() !== "recovered automatically" ? (
        <p className="mt-2 text-sm leading-relaxed text-ink">{recovery.summary}</p>
      ) : null}
      <p className={cn("text-xs text-ink-muted", compact ? "mt-2" : "mt-4")}>
        <span className="font-medium text-ink">Original match:</span>{" "}
        {recovery.originalMatch}
      </p>
      <div className={cn(compact ? "mt-3" : "mt-4")}>
        <p className="text-xs font-medium text-ink">Recovered using</p>
        <ul className="mt-2 space-y-1.5">
          {recovery.recoveredUsing.map((signal) => (
            <li key={signal.id} className="flex items-start gap-2 text-sm text-ink-muted">
              {signal.matched ? (
                <Check className="mt-0.5 size-3.5 shrink-0 text-status-healthy" aria-hidden />
              ) : (
                <X className="mt-0.5 size-3.5 shrink-0 text-status-quarantined" aria-hidden />
              )}
              <span className="leading-snug">{signal.label}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className={cn("text-xs text-ink-subtle", compact ? "mt-3" : "mt-4")}>
        Matching score: <span className="font-medium text-ink">{pct}%</span>
        <span className="ml-1">(internal score, not a calibrated probability)</span>
      </p>
      {actions ? <div className="mt-5 flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
