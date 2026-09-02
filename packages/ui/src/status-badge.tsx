import type { FlowStatus } from "@understudy/domain";
import { FLOW_STATUS_META } from "@understudy/domain";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  PauseCircle,
  ShieldAlert,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { cn } from "./cn";

const STATUS_ICON: Record<FlowStatus, LucideIcon> = {
  healthy: CheckCircle2,
  recovered: Sparkles,
  needs_attention: AlertTriangle,
  quarantined: ShieldAlert,
  stale: Clock3,
  paused: PauseCircle,
};

const STATUS_CLASS: Record<FlowStatus, string> = {
  healthy: "bg-status-healthy-bg text-status-healthy border-status-healthy/20",
  recovered: "bg-status-recovered-bg text-status-recovered border-status-recovered/20",
  needs_attention:
    "bg-status-attention-bg text-status-attention border-status-attention/25",
  quarantined:
    "bg-status-quarantined-bg text-status-quarantined border-status-quarantined/20",
  stale: "bg-status-stale-bg text-status-stale border-status-stale/25",
  paused: "bg-status-paused-bg text-status-paused border-status-paused/20",
};

export interface StatusBadgeProps {
  status: FlowStatus;
  className?: string;
  showLabel?: boolean;
}

export function StatusBadge({ status, className, showLabel = true }: StatusBadgeProps) {
  const Icon = STATUS_ICON[status];
  const meta = FLOW_STATUS_META[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium tracking-wide",
        STATUS_CLASS[status],
        className,
      )}
      title={meta.help}
      aria-label={`${meta.label}: ${meta.help}`}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {showLabel ? <span>{meta.label}</span> : null}
    </span>
  );
}
