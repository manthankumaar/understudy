import { cn } from "./cn";

export type EvaluationOutcome =
  | "pass"
  | "recovered"
  | "correctly_refused"
  | "silent_wrong"
  | "fail";

export interface EvaluationCaseRowProps {
  label: string;
  description?: string;
  outcome: EvaluationOutcome;
  className?: string;
}

const OUTCOME_META: Record<
  EvaluationOutcome,
  { label: string; className: string }
> = {
  pass: {
    label: "PASS",
    className: "bg-[#e8f6ee] text-[#1f7a4d] border-[#1f7a4d]/20",
  },
  recovered: {
    label: "RECOVERED",
    className: "bg-[#e7f3f8] text-[#2f6f8f] border-[#2f6f8f]/20",
  },
  correctly_refused: {
    label: "CORRECTLY REFUSED",
    className: "bg-[#e8f6ee] text-[#1f7a4d] border-[#1f7a4d]/20",
  },
  silent_wrong: {
    label: "SILENT WRONG",
    className: "bg-[#f8e8e8] text-[#9b3d3d] border-[#9b3d3d]/20",
  },
  fail: {
    label: "FAIL",
    className: "bg-[#f8e8e8] text-[#9b3d3d] border-[#9b3d3d]/20",
  },
};

export function EvaluationCaseRow({
  label,
  description,
  outcome,
  className,
}: EvaluationCaseRowProps) {
  const meta = OUTCOME_META[outcome];
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-b border-border/70 py-3 last:border-0",
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">{label}</p>
        {description ? (
          <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
        ) : null}
      </div>
      <span
        className={cn(
          "shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-wide",
          meta.className,
        )}
      >
        {meta.label}
      </span>
    </div>
  );
}
