"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatRelativeTime, formatTrackedValue } from "@understudy/shared";
import {
  ContractViolationCard,
  EmptyState,
  RecoveryExplanationCard,
  RunTimeline,
  StatusBadge,
  ValueDiff,
} from "@understudy/ui";
import { ArrowLeft, Play } from "lucide-react";
import type { FlowStatus, Run } from "@understudy/domain";
import {
  approveSoldOutMapping,
  getRunDetail,
  runFlowNow,
} from "@/lib/services/flow-service";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

function runStatusToFlow(status: Run["status"]): FlowStatus {
  if (status === "failed") return "needs_attention";
  if (status === "running" || status === "pending") return "healthy";
  return status;
}

export function RunDetailView({
  flowId,
  runId,
}: {
  flowId: string;
  runId: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["run", flowId, runId],
    queryFn: () => getRunDetail(flowId, runId),
    refetchInterval: (query) =>
      query.state.data?.run.status === "running" ? 200 : false,
  });

  const mapMutation = useMutation({
    mutationFn: (fieldId: string) => approveSoldOutMapping(flowId, fieldId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["flow", flowId] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const rerunMutation = useMutation({
    mutationFn: () =>
      runFlowNow(flowId, {
        onProgress: (event) => {
          if (event.type === "run_started") {
            void queryClient.invalidateQueries({
              queryKey: ["run", flowId, event.runId],
            });
            router.push(`/flows/${flowId}/runs/${event.runId}`);
          }
          if (
            event.type === "step_started" ||
            event.type === "step_completed" ||
            event.type === "field_extracted" ||
            event.type === "run_completed"
          ) {
            void queryClient.invalidateQueries({ queryKey: ["run", flowId] });
          }
        },
      }),
    onSuccess: (run) => {
      void queryClient.invalidateQueries({ queryKey: ["flow", flowId] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["run", flowId, run.id] });
    },
  });

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4" aria-hidden>
        <div className="h-8 w-56 rounded-lg bg-surface-muted" />
        <div className="h-64 rounded-2xl bg-surface-muted" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <EmptyState
        title="Run not found"
        description="This run isn’t in the demo workspace."
        action={
          <Button asChild variant="secondary">
            <Link href={`/flows/${flowId}`}>Back to flow</Link>
          </Button>
        }
      />
    );
  }

  const { flow, run } = data;
  const isLive = run.status === "running";
  const violation = run.results.find((r) => r.violation)?.violation;
  const recovery =
    run.status === "recovered"
      ? (run.results.find((r) => r.recovery)?.recovery ??
        run.steps.find((s) => s.recovery)?.recovery)
      : undefined;
  const failedStep = run.steps.find((s) => s.status === "failed");

  return (
    <div>
      <Link
        href={`/flows/${flowId}`}
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        {flow.name}
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl tracking-tight text-ink">Run detail</h1>
            <StatusBadge status={runStatusToFlow(run.status)} />
          </div>
          <p className="mt-2 text-sm text-ink-muted">
            {isLive ? "Running now" : `Started ${formatRelativeTime(run.startedAt)}`}
            {!isLive && run.durationMs != null
              ? ` · ${(run.durationMs / 1000).toFixed(1)}s`
              : null}
          </p>
          {run.summary ? (
            <p className="mt-1 text-sm text-ink">{run.summary}</p>
          ) : null}
        </div>
        <Button
          size="sm"
          onClick={() => rerunMutation.mutate()}
          disabled={
            rerunMutation.isPending || flow.status === "paused" || isLive
          }
        >
          <Play className="size-3.5" aria-hidden />
          {rerunMutation.isPending || isLive ? "Running…" : "Run again"}
        </Button>
      </div>

      {isLive ? (
        <div
          className="mt-6 rounded-2xl border border-accent/20 bg-accent/5 px-4 py-3"
          role="status"
          aria-live="polite"
        >
          <p className="text-sm font-semibold text-ink">Live run in progress</p>
          <p className="mt-1 text-sm text-ink-muted">
            Steps and timestamps update as Understudy walks the recorded path.
          </p>
        </div>
      ) : null}

      {run.status === "failed" && failedStep ? (
        <div
          className="mt-6 rounded-2xl border border-status-quarantined/25 bg-status-quarantined-bg px-4 py-3"
          role="status"
        >
          <p className="text-sm font-semibold text-status-quarantined">
            Stopped at “{failedStep.label}”
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            {failedStep.detail ??
              "Understudy couldn’t find this step on the page and refused to continue."}
          </p>
        </div>
      ) : null}

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="overflow-visible rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-xl text-ink">Execution timeline</h2>
          <div className="mt-6 overflow-visible">
            <RunTimeline steps={run.steps} />
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-xl text-ink">Results</h2>
            {run.results.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">
                {isLive
                  ? "Values will appear as extractions finish."
                  : `No values were extracted${
                      run.status === "failed" ? " because the run stopped early." : "."
                    }`}
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {run.results.map((result) => (
                  <li
                    key={result.fieldId}
                    className="border-b border-border/70 pb-4 last:border-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-ink">{result.fieldName}</p>
                      <span className="text-xs uppercase tracking-wide text-ink-subtle">
                        {result.status}
                      </span>
                    </div>
                    {result.status === "quarantined" || result.status === "failed" ? (
                      <p className="mt-1 text-sm text-status-quarantined">Withheld</p>
                    ) : (
                      <p className="mt-1 font-display text-2xl text-ink">
                        {formatTrackedValue(
                          result.value,
                          typeof result.value === "number" ? "number" : "text",
                        )}
                      </p>
                    )}
                    <ValueDiff
                      className="mt-2"
                      previous={result.previousValue}
                      current={result.value}
                      type={typeof result.value === "number" ? "number" : "text"}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>

          {recovery ? (
            <RecoveryExplanationCard
              recovery={recovery}
              actions={
                <>
                  <Button size="sm">Looks right</Button>
                  <Button size="sm" variant="secondary">
                    Review target
                  </Button>
                </>
              }
            />
          ) : null}

          {violation ? (
            <ContractViolationCard
              violation={violation}
              actions={
                <>
                  <Button
                    size="sm"
                    onClick={() => mapMutation.mutate(violation.fieldId)}
                    disabled={mapMutation.isPending || mapMutation.isSuccess}
                  >
                    {mapMutation.isSuccess
                      ? "Mapping saved"
                      : `Treat “${violation.foundRaw}” as 0`}
                  </Button>
                  <Button size="sm" variant="secondary">
                    Keep unresolved
                  </Button>
                  <Button size="sm" variant="ghost" asChild>
                    <Link href={`/flows/${flowId}?tab=automation`}>Repair check</Link>
                  </Button>
                </>
              }
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
