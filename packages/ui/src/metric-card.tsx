import { cn } from "./cn";

export interface MetricCardProps {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "default" | "healthy" | "attention" | "neutral";
  className?: string;
}

const TONE: Record<NonNullable<MetricCardProps["tone"]>, string> = {
  default: "border-border bg-surface",
  healthy: "border-status-healthy/20 bg-status-healthy-bg/40",
  attention: "border-status-attention/25 bg-status-attention-bg/50",
  neutral: "border-border bg-surface-muted",
};

export function MetricCard({
  label,
  value,
  hint,
  tone = "default",
  className,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border px-5 py-4 shadow-[0_1px_0_rgba(18,24,28,0.04)]",
        TONE[tone],
        className,
      )}
    >
      <p className="text-xs font-medium uppercase tracking-[0.08em] text-ink-muted">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl tracking-tight text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-ink-subtle">{hint}</p> : null}
    </div>
  );
}
