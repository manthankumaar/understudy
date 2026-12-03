"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FlowStatus, Run, Schedule } from "@understudy/domain";
import type { ReplayScenario } from "@understudy/automation-core";
import { formatRelativeTime, formatTrackedValue } from "@understudy/shared";
import {
  EmptyState,
  MetricCard,
  RecordedStepList,
  SchedulePicker,
  StatusBadge,
  TrackedValueCard,
} from "@understudy/ui";
import { MoreHorizontal, Pause, Play, ArrowLeft, Trash2 } from "lucide-react";
import {
  deleteFlow,
  getFlowDetail,
  pauseFlow,
  resumeFlow,
  runFlowNow,
  saveFlowSchedule,
} from "@/lib/services/flow-service";
import {
  getDemoScenario,
  setDemoScenario,
} from "@/lib/services/automation-service";
import { SUPPLIER_SCENARIOS } from "@/lib/demo/supplier";
import { ConfirmDeleteDialog } from "@/components/app/confirm-delete-dialog";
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
  const searchParams = useSearchParams();
  const justTaught = searchParams.get("taught") === "1";
  const [tab, setTab] = useState<TabKey>("overview");
  const [showTechnical, setShowTechnical] = useState(false);
  const [scenario, setScenario] = useState<ReplayScenario>("normal");
  const [showTaughtBanner, setShowTaughtBanner] = useState(justTaught);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const queryClient = useQueryClient();

  useEffect(() => {
    setScenario(getDemoScenario());
  }, []);

  useEffect(() => {
    if (!justTaught) return;
    setShowTaughtBanner(true);
    // Drop the query param so refresh doesn't keep the banner sticky forever.
    router.replace(`/flows/${flowId}`, { scroll: false });
  }, [justTaught, flowId, router]);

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

  const resumeMutation = useMutation({
    mutationFn: () => resumeFlow(flowId),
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

  const runNowMutation = useMutation({
    mutationFn: () =>
      runFlowNow(flowId, {
        onProgress: (event) => {
          if (event.type === "run_started") {
            void queryClient.invalidateQueries({
              queryKey: ["run", flowId, event.runId],
            });
            router.push(`/flows/${flowId}/runs/${event.runId}`);
          }
        },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["flow", flowId] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteFlow(flowId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      router.replace("/dashboard");
    },
  });

  useEffect(() => {
    if (!menuOpen) return;
    function onPointer(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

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
        description="This check may have been deleted, or the link is out of date."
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

      {showTaughtBanner ? (
        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/20 bg-accent/5 px-4 py-3"
          role="status"
        >
          <div>
            <p className="text-sm font-semibold text-ink">Check saved from Chrome</p>
            <p className="text-xs text-ink-muted">
              Teaching session is now a flow in your workspace. Run it anytime from here.
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setShowTaughtBanner(false)}
          >
            Dismiss
          </Button>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-3">
            <h1
              className="min-w-0 truncate font-display text-3xl tracking-tight text-ink md:text-4xl"
              title={flow.name}
            >
              {flow.name}
            </h1>
            <StatusBadge className="shrink-0" status={flow.status} />
          </div>
          <p className="mt-1 text-sm text-ink-muted">{flow.domain}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {flow.status === "paused" ? (
            <Button
              size="sm"
              onClick={() => resumeMutation.mutate()}
              disabled={resumeMutation.isPending}
            >
              <Play className="size-3.5" aria-hidden />
              {resumeMutation.isPending ? "Resuming…" : "Resume"}
            </Button>
          ) : (
            <>
              <Button
                size="sm"
                onClick={() => runNowMutation.mutate()}
                disabled={runNowMutation.isPending}
                title={`Demo scenario: ${scenario}`}
              >
                <Play className="size-3.5" aria-hidden />
                {runNowMutation.isPending ? "Running…" : "Run now"}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => pauseMutation.mutate()}
                disabled={pauseMutation.isPending}
              >
                <Pause className="size-3.5" aria-hidden />
                Pause
              </Button>
            </>
          )}
          <div className="relative" ref={menuRef}>
            <Button
              size="icon"
              variant="ghost"
              aria-label="More actions"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <MoreHorizontal className="size-4" />
            </Button>
            {menuOpen ? (
              <div
                id={menuId}
                role="menu"
                className="absolute right-0 z-20 mt-1 min-w-44 rounded-xl border border-border bg-surface p-1 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-status-quarantined hover:bg-status-quarantined-bg"
                  onClick={() => {
                    setMenuOpen(false);
                    deleteMutation.reset();
                    setConfirmDelete(true);
                  }}
                >
                  <Trash2 className="size-3.5" aria-hidden />
                  Delete check
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {pauseMutation.isError || resumeMutation.isError ? (
        <p className="mt-3 text-sm text-status-quarantined" role="alert">
          {pauseMutation.isError
            ? pauseMutation.error instanceof Error
              ? pauseMutation.error.message
              : "Could not pause this check."
            : resumeMutation.error instanceof Error
              ? resumeMutation.error.message
              : "Could not resume this check."}
        </p>
      ) : null}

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

            {flow.id === "flow_supplier_inventory" ? (
              <div className="rounded-2xl border border-border bg-surface-muted/40 p-4">
                <label className="block text-sm font-medium text-ink" htmlFor="demo-scenario">
                  Demo replay scenario
                </label>
                <p className="mt-1 text-xs text-ink-muted">
                  Mirrors `/demo/supplier` mutations. Used by Run now.
                </p>
                <select
                  id="demo-scenario"
                  className="mt-3 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                  value={scenario}
                  onChange={(e) => {
                    const next = e.target.value as ReplayScenario;
                    setScenario(next);
                    setDemoScenario(next);
                  }}
                >
                  {SUPPLIER_SCENARIOS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} — {s.description}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {runNowMutation.isError ? (
              <p className="text-sm text-status-quarantined" role="alert">
                {runNowMutation.error instanceof Error
                  ? runNowMutation.error.message
                  : "Run failed"}
              </p>
            ) : null}

            <div className="rounded-2xl border border-status-quarantined/20 bg-status-quarantined-bg/40 p-5">
              <h3 className="text-sm font-medium text-ink">Delete this automation</h3>
              <p className="mt-1 text-sm text-ink-muted">
                Removes the recorded workflow, this check, and its run history.
              </p>
              <Button
                className="mt-4"
                size="sm"
                variant="danger"
                onClick={() => {
                  deleteMutation.reset();
                  setConfirmDelete(true);
                }}
              >
                <Trash2 className="size-3.5" aria-hidden />
                Delete automation
              </Button>
            </div>
          </div>
        ) : null}

        {tab === "settings" ? (
          <div className="max-w-xl space-y-6">
            <div className="rounded-2xl border border-border bg-surface p-6">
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

            <div className="rounded-2xl border border-status-quarantined/20 bg-surface p-6">
              <h2 className="font-display text-xl text-ink">Delete check</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Permanently remove “{flow.name}”, its automation, and all runs.
              </p>
              <Button
                className="mt-5"
                size="sm"
                variant="danger"
                onClick={() => {
                  deleteMutation.reset();
                  setConfirmDelete(true);
                }}
              >
                <Trash2 className="size-3.5" aria-hidden />
                Delete check
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      {confirmDelete ? (
        <ConfirmDeleteDialog
          title={`Delete “${flow.name}”?`}
          description="This removes the check, its recorded automation, and run history. This cannot be undone."
          confirmLabel="Delete check"
          busy={deleteMutation.isPending}
          error={
            deleteMutation.isError
              ? deleteMutation.error instanceof Error
                ? deleteMutation.error.message
                : "Could not delete this check."
              : null
          }
          onCancel={() => {
            if (!deleteMutation.isPending) setConfirmDelete(false);
          }}
          onConfirm={() => deleteMutation.mutate()}
        />
      ) : null}
    </div>
  );
}
