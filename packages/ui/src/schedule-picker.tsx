"use client";

import type { Schedule, ScheduleCadence } from "@understudy/domain";
import { cn } from "./cn";

const CADENCES: { value: ScheduleCadence; label: string }[] = [
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "manual", label: "Manual" },
];

export interface SchedulePickerProps {
  value: Schedule;
  onChange: (next: Schedule) => void;
  className?: string;
  readOnly?: boolean;
}

export function SchedulePicker({
  value,
  onChange,
  className,
  readOnly = false,
}: SchedulePickerProps) {
  return (
    <div className={cn("space-y-5", className)}>
      <fieldset disabled={readOnly}>
        <legend className="text-sm font-medium text-ink">Run this check</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {CADENCES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => onChange({ ...value, cadence: c.value })}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-sm transition",
                value.cadence === c.value
                  ? "border-ink bg-ink text-accent-foreground"
                  : "border-border bg-surface text-ink-muted hover:border-ink/20",
              )}
              aria-pressed={value.cadence === c.value}
            >
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>

      {value.cadence === "daily" || value.cadence === "weekly" ? (
        <label className="block text-sm">
          <span className="font-medium text-ink">At</span>
          <input
            type="time"
            value={value.timeLocal ?? "09:00"}
            disabled={readOnly}
            onChange={(e) => onChange({ ...value, timeLocal: e.target.value })}
            className="mt-2 block h-11 rounded-xl border border-border bg-surface px-3 text-ink"
          />
        </label>
      ) : null}

      <div>
        <p className="text-sm font-medium text-ink">Timezone</p>
        <p className="mt-1 text-sm text-ink-muted">{value.timezone} (auto-detected)</p>
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-1"
          checked={value.onlyWhileChromeOpen}
          disabled={readOnly}
          onChange={(e) =>
            onChange({ ...value, onlyWhileChromeOpen: e.target.checked })
          }
        />
        <span>
          <span className="font-medium text-ink">Only while Chrome is open</span>
          <span className="mt-1 block text-ink-muted">
            Understudy currently runs inside your browser, so your computer must be awake.
          </span>
        </span>
      </label>
    </div>
  );
}
