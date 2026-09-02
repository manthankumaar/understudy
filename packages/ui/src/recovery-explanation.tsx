import type { RecoveryExplanation } from "@understudy/domain";
import { Check, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "./cn";

export interface RecoveryExplanationCardProps {
  recovery: RecoveryExplanation;
  className?: string;
  actions?: ReactNode;
}

export function RecoveryExplanationCard({
  recovery,
  className,
  actions,
}: RecoveryExplanationCardProps) {
  const pct = Math.round(recovery.confidence * 100);

  return (
    <div
      className={cn(
        "rounded-2xl border border-status-recovered/25 bg-status-recovered-bg/60 p-5",
        className,
      )}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-status-recovered">
        Recovered automatically
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink">{recovery.summary}</p>
      <p className="mt-4 text-xs text-ink-muted">
        <span className="font-medium text-ink">Original match:</span> {recovery.originalMatch}
      </p>
      <div className="mt-4">
        <p className="text-xs font-medium text-ink">Recovered using</p>
        <ul className="mt-2 space-y-1.5">
          {recovery.recoveredUsing.map((signal) => (
            <li key={signal.id} className="flex items-center gap-2 text-sm text-ink-muted">
              {signal.matched ? (
                <Check className="size-3.5 text-status-healthy" aria-hidden />
              ) : (
                <X className="size-3.5 text-status-quarantined" aria-hidden />
              )}
              {signal.label}
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-4 text-xs text-ink-subtle">
        Matching score: <span className="font-medium text-ink">{pct}%</span>
        <span className="ml-1">(internal score, not a calibrated probability)</span>
      </p>
      {actions ? <div className="mt-5 flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
