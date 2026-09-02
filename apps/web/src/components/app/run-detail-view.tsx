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
import { ArrowLeft } from "lucide-react";
import type { FlowStatus, Run } from "@understudy/domain";
import {
  approveSoldOutMapping,
  getRunDetail,
} from "@/lib/services/flow-service";
import { Button } from "@/components/ui/button";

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
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["run", flowId, runId],
    queryFn: () => getRunDetail(flowId, runId),
  });

  const mapMutation = useMutation({
    mutationFn: (fieldId: string) => approveSoldOutMapping(flowId, fieldId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["flow", flowId] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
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
  const violation = run.results.find((r) => r.violation)?.violation;
  const recovery =
    run.results.find((r) => r.recovery)?.recovery ??
    run.steps.find((s) => s.recovery)?.recovery;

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
            Started {formatRelativeTime(run.startedAt)}
            {run.durationMs != null ? ` · ${(run.durationMs / 1000).toFixed(1)}s` : null}
          </p>
          {run.summary ? (
            <p className="mt-1 text-sm text-ink">{run.summary}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-xl text-ink">Execution timeline</h2>
          <div className="mt-6">
            <RunTimeline steps={run.steps} />
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-xl text-ink">Results</h2>
            <ul className="mt-4 space-y-4">
              {run.results.map((result) => (
                <li key={result.fieldId} className="border-b border-border/70 pb-4 last:border-0">
                  <p className="text-sm font-medium text-ink">{result.fieldName}</p>
                  {result.status === "quarantined" ? (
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
