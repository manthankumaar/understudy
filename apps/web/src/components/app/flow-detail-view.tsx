"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FlowStatus, Run, Schedule } from "@understudy/domain";
import { formatRelativeTime, formatTrackedValue } from "@understudy/shared";
import {
  EmptyState,
  MetricCard,
  RecordedStepList,
  SchedulePicker,
  StatusBadge,
  TrackedValueCard,
} from "@understudy/ui";
import { MoreHorizontal, Pause, Play, ArrowLeft } from "lucide-react";
import { getFlowDetail, pauseFlow, saveFlowSchedule } from "@/lib/services/flow-service";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type TabKey = "overview" | "history" | "automation" | "settings";

const TABS: { key: TabKey; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "history", label: "History" },
  { key: "automation", label: "Automation" },
  { key: "settings", label: "Settings" },
];

function runStatusToFlow(status: Run["status"]): FlowStatus {
  if (status === "failed") return "needs_attention";
  if (status === "running" || status === "pending") return "healthy";
  return status;
}

function formatDuration(ms: number | null) {
  if (ms == null) return "—";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function FlowDetailView({ flowId }: { flowId: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("overview");
  const [showTechnical, setShowTechnical] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["flow", flowId],
    queryFn: () => getFlowDetail(flowId),
  });

  const pauseMutation = useMutation({
    mutationFn: () => pauseFlow(flowId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["flow", flowId] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const scheduleMutation = useMutation({
    mutationFn: (schedule: Schedule) => saveFlowSchedule(flowId, schedule),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["flow", flowId] });
    },
  });

  const latestRun = data?.runs[0] ?? null;

  const overviewMetrics = useMemo(() => {
    if (!data) return null;
    const { flow } = data;
    return {
      lastRun: formatRelativeTime(flow.lastRunAt),
      nextRun: flow.nextRunAt ? formatRelativeTime(flow.nextRunAt) : "Not scheduled",
      successRate: `${Math.round(flow.successRate * 100)}%`,
      fields: flow.trackedFields.length,
    };
  }, [data]);

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6" aria-hidden>
        <div className="h-8 w-64 rounded-lg bg-surface-muted" />
        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-surface-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <EmptyState
        title="Flow not found"
        description="This check may have been deleted, or the demo workspace hasn’t seeded it yet."
        action={
          <Button asChild variant="secondary">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        }
      />
    );
  }

  const { flow, runs } = data;

  return (
    <div>
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Dashboard
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl tracking-tight text-ink md:text-4xl">
              {flow.name}
            </h1>
            <StatusBadge status={flow.status} />
          </div>
          <p className="mt-1 text-sm text-ink-muted">{flow.domain}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              if (latestRun) router.push(`/flows/${flow.id}/runs/${latestRun.id}`);
            }}
            disabled={!latestRun}
          >
            <Play className="size-3.5" aria-hidden />
            Run now
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => pauseMutation.mutate()}
            disabled={flow.status === "paused" || pauseMutation.isPending}
          >
            <Pause className="size-3.5" aria-hidden />
            Pause
          </Button>
          <Button size="icon" variant="ghost" aria-label="More actions">
            <MoreHorizontal className="size-4" />
          </Button>
        </div>
      </div>

      <div
        className="mt-8 flex flex-wrap gap-1 border-b border-border pb-px"
        role="tablist"
        aria-label="Flow sections"
      >
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition",
              tab === t.key
                ? "border-accent text-ink"
                : "border-transparent text-ink-muted hover:text-ink",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-8" role="tabpanel">
        {tab === "overview" && overviewMetrics ? (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard label="Last run" value={overviewMetrics.lastRun} />
              <MetricCard label="Next run" value={overviewMetrics.nextRun} />
              <MetricCard label="Success rate" value={overviewMetrics.successRate} tone="healthy" />
              <MetricCard label="Fields tracked" value={overviewMetrics.fields} tone="neutral" />
            </div>

            <section>
              <h2 className="font-display text-xl text-ink">Tracked values</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {flow.trackedFields.map((field) => (
                  <TrackedValueCard key={field.id} field={field} />
                ))}
              </div>
            </section>

            {latestRun ? (
              <section className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-lg text-ink">Latest run</h2>
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/flows/${flow.id}/runs/${latestRun.id}`}>Open run</Link>
                  </Button>
                </div>
                <p className="mt-2 text-sm text-ink-muted">
                  {latestRun.summary ?? "Completed"} · {formatRelativeTime(latestRun.startedAt)}
                </p>
              </section>
            ) : null}
          </div>
        ) : null}

        {tab === "history" ? (
          <div>
            {runs.length === 0 ? (
              <EmptyState
                title="No runs yet"
                description="Your first verified run will appear here."
              />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
                <table className="min-w-full text-left text-sm">
                  <thead className="border-b border-border bg-surface-muted/50 text-xs uppercase tracking-wide text-ink-subtle">
                    <tr>
                      <th className="px-4 py-3 font-medium">Timestamp</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Duration</th>
                      <th className="px-4 py-3 font-medium">Values</th>
                      <th className="px-4 py-3 font-medium">Recovery</th>
                      <th className="px-4 py-3 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs.map((run) => {
                      const values = run.results
                        .map((r) =>
                          r.value === null
                            ? `${r.fieldName}: withheld`
                            : `${r.fieldName}: ${formatTrackedValue(r.value, "text")}`,
                        )
                        .join(" · ");
                      const recovered = run.results.some((r) => r.status === "recovered");
                      return (
                        <tr key={run.id} className="border-b border-border/70 last:border-0">
                          <td className="px-4 py-3 text-ink">
                            {new Date(run.startedAt).toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={runStatusToFlow(run.status)} />
                          </td>
                          <td className="px-4 py-3 text-ink-muted">
                            {formatDuration(run.durationMs)}
                          </td>
                          <td className="max-w-xs truncate px-4 py-3 text-ink-muted">
                            {values || "—"}
                          </td>
                          <td className="px-4 py-3 text-ink-muted">
                            {recovered ? "Yes" : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <Link
                              href={`/flows/${flow.id}/runs/${run.id}`}
                              className="font-medium text-accent hover:underline"
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}

        {tab === "automation" ? (
          <div className="max-w-2xl space-y-6">
            <div>
              <h2 className="font-display text-xl text-ink">Recorded workflow</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Plain language by default. Raw selectors stay hidden unless you ask.
              </p>
            </div>
            <RecordedStepList steps={flow.steps} showTechnical={showTechnical} />
            <button
              type="button"
              className="text-sm font-medium text-accent hover:underline"
              onClick={() => setShowTechnical((v) => !v)}
              aria-expanded={showTechnical}
            >
              {showTechnical ? "Hide technical details" : "Technical details"}
            </button>
          </div>
        ) : null}

        {tab === "settings" ? (
          <div className="max-w-xl rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-xl text-ink">Schedule</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Demo scheduler stores intent only — Chrome alarms come later.
            </p>
            <SchedulePicker
              className="mt-6"
              value={flow.schedule}
              onChange={(schedule) => scheduleMutation.mutate(schedule)}
            />
            {scheduleMutation.isSuccess ? (
              <p className="mt-4 text-xs text-status-healthy" role="status">
                Schedule saved
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
