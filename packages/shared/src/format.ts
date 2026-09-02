import type { Freshness, ScheduleCadence } from "@understudy/domain";

export function formatRelativeTime(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return "Never";
  const then = new Date(iso).getTime();
  const diffSec = Math.round((then - now.getTime()) / 1000);
  const abs = Math.abs(diffSec);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  if (abs < 60) return rtf.format(diffSec, "second");
  const diffMin = Math.round(diffSec / 60);
  if (Math.abs(diffMin) < 60) return rtf.format(diffMin, "minute");
  const diffHr = Math.round(diffMin / 60);
  if (Math.abs(diffHr) < 48) return rtf.format(diffHr, "hour");
  const diffDay = Math.round(diffHr / 24);
  return rtf.format(diffDay, "day");
}

export function formatCurrency(value: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatTrackedValue(
  value: string | number | null,
  type: "number" | "currency" | "text" | "boolean",
): string {
  if (value === null || value === undefined) return "—";
  if (type === "currency" && typeof value === "number") return formatCurrency(value);
  if (type === "number" && typeof value === "number") {
    return new Intl.NumberFormat("en-IN").format(value);
  }
  return String(value);
}

export function greetingForHour(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function freshnessFromUpdatedAt(
  updatedAt: string,
  expectedCadence: ScheduleCadence,
  now = new Date(),
): Freshness {
  const ageMs = now.getTime() - new Date(updatedAt).getTime();
  const day = 24 * 60 * 60 * 1000;
  const windows: Record<ScheduleCadence, { fresh: number; stale: number }> = {
    hourly: { fresh: 2 * 60 * 60 * 1000, stale: 6 * 60 * 60 * 1000 },
    daily: { fresh: 1.5 * day, stale: 3 * day },
    weekly: { fresh: 8 * day, stale: 14 * day },
    manual: { fresh: 7 * day, stale: 21 * day },
  };
  const w = windows[expectedCadence];
  if (ageMs <= w.fresh) return "fresh";
  if (ageMs <= w.stale) return "aging";
  return "stale";
}

export const APP_NAME = "Understudy";
export const APP_TAGLINE = "Record once. Trust run #40.";
