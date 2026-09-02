import type { PlainLanguageStep } from "@understudy/domain";
import { cn } from "./cn";

export interface RecordedStepListProps {
  steps: PlainLanguageStep[];
  showTechnical?: boolean;
  className?: string;
}

export function RecordedStepList({
  steps,
  showTechnical = false,
  className,
}: RecordedStepListProps) {
  const ordered = [...steps].sort((a, b) => a.order - b.order);

  return (
    <ol className={cn("space-y-3", className)}>
      {ordered.map((step) => (
        <li key={step.id} className="flex gap-3 text-sm">
          <span className="font-mono text-xs text-accent">{step.order}</span>
          <div>
            <p className="text-ink">{step.summary}</p>
            {showTechnical && step.technical ? (
              <pre className="mt-1 overflow-x-auto rounded-lg bg-surface-muted px-2 py-1 font-mono text-[11px] text-ink-muted">
                {JSON.stringify(step.technical, null, 2)}
              </pre>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
