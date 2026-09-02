import type { ContractViolation } from "@understudy/domain";
import type { ReactNode } from "react";
import { cn } from "./cn";

export interface ContractViolationCardProps {
  violation: ContractViolation;
  className?: string;
  actions?: ReactNode;
}

export function ContractViolationCard({
  violation,
  className,
  actions,
}: ContractViolationCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-status-quarantined/25 bg-status-quarantined-bg/70 p-5",
        className,
      )}
      role="alert"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-status-quarantined">
        Result withheld
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink">{violation.message}</p>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-ink-subtle">Expected</dt>
          <dd className="mt-0.5 font-medium text-ink">{violation.expectedSummary}</dd>
          <dd className="text-xs text-ink-muted">{violation.fieldName}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-subtle">Found</dt>
          <dd className="mt-0.5 font-medium text-ink">“{violation.foundRaw}”</dd>
          {violation.nearbyLabel ? (
            <dd className="text-xs text-ink-muted">Nearby label: {violation.nearbyLabel}</dd>
          ) : null}
        </div>
      </dl>
      {actions ? <div className="mt-5 flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
