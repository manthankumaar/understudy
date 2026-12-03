"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  ContractViolationCard,
  EmptyState,
  RecordedStepList,
  RunTimeline,
  StatusBadge,
  TrackedValueCard,
} from "@understudy/ui";
import { ArrowLeft, Play, Check } from "lucide-react";
import { parseNumber, primaryNumericText, type FlowStatus, type Run } from "@understudy/domain";
import {
  acceptFoundValue,
  approveSoldOutMapping,
  commitVerification,
  getFlowDetail,
  keepUnresolved,
  runFlowNow,
  type FieldDecision,
} from "@/lib/services/flow-service";
import { httpFlowRepository } from "@/lib/repositories/http-flow-repository";
import { Button } from "@/components/ui/button";

function runStatusToFlow(status: Run["status"]): FlowStatus {
  if (status === "failed") return "needs_attention";
  if (status === "running" || status === "pending") return "healthy";
  return status;
}

export function VerifyFlowView({ flowId }: { flowId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [replay, setReplay] = useState<Run | null>(null);
  const [decisions, setDecisions] = useState<Record<string, FieldDecision>>({});

  const { data, isLoading, isError } = useQuery({
    queryKey: ["flow", flowId],
    queryFn: () => getFlowDetail(flowId),
  });

  const replayMutation = useMutation({
    mutationFn: () => runFlowNow(flowId),
    onSuccess: (run) => {
      setReplay(run);
      setDecisions({});
      void queryClient.invalidateQueries({ queryKey: ["flow", flowId] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const persistFlowQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ["flow", flowId] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const acceptMutation = useMutation({
    mutationFn: ({ fieldId, foundRaw }: { fieldId: string; foundRaw: string }) =>
      acceptFoundValue(flowId, fieldId, foundRaw),
    onSuccess: (_flow, variables) => {
      setDecisions((current) => ({
        ...current,
        [variables.fieldId]: {
          fieldId: variables.fieldId,
          kind: "accept",
          foundRaw: variables.foundRaw,
        },
      }));
      persistFlowQueries();
    },
  });

  const mapMutation = useMutation({
    mutationFn: ({ fieldId, foundRaw }: { fieldId: string; foundRaw: string }) =>
      approveSoldOutMapping(flowId, fieldId),
    onSuccess: (_flow, variables) => {
      setDecisions((current) => ({
        ...current,
        [variables.fieldId]: {
          fieldId: variables.fieldId,
          kind: "map_zero",
          foundRaw: variables.foundRaw,
        },
      }));
      persistFlowQueries();
    },
  });

  const keepUnresolvedMutation = useMutation({
    mutationFn: ({ fieldId, foundRaw }: { fieldId: string; foundRaw: string }) =>
      keepUnresolved(flowId, fieldId, foundRaw),
    onSuccess: (_flow, variables) => {
      setDecisions((current) => ({
        ...current,
        [variables.fieldId]: {
          fieldId: variables.fieldId,
          kind: "unresolved",
          foundRaw: variables.foundRaw,
        },
      }));
      persistFlowQueries();
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!replay) throw new Error("Replay this check before saving.");
      const remaining: FieldDecision[] = replay.results.flatMap((result) => {
        if (!result.violation) return [];
        if (decisions[result.fieldId]) return [];
        return [
          {
            fieldId: result.fieldId,
            kind: "unresolved" as const,
            foundRaw: result.violation.foundRaw,
          },
        ];
      });
      return commitVerification(
        flowId,
        [...Object.values(decisions), ...remaining],
        replay,
      );
    },
    onSuccess: () => {
      persistFlowQueries();
      router.push(`/flows/${flowId}?taught=1`);
    },
  });

  const discardMutation = useMutation({
    mutationFn: async () => {
      await httpFlowRepository.delete(flowId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      router.push("/dashboard");
    },
  });

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4" aria-hidden>
        <div className="h-8 w-64 rounded-lg bg-surface-muted" />
        <div className="h-64 rounded-2xl bg-surface-muted" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <EmptyState
        title="Check not found"
        description="This taught flow isn’t in the workspace anymore."
        action={
          <Button asChild variant="secondary">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        }
      />
    );
  }

  const { flow } = data;
  const violations =
    replay?.results.filter((result) => {
      if (!result.violation) return false;
      const decision = decisions[result.fieldId];
      if (decision) return false;
      const field = flow.trackedFields.find((item) => item.id === result.fieldId);
      return !(
        field?.changeLabel?.startsWith("Accepted") ||
        field?.changeLabel?.startsWith("Unresolved") ||
        field?.changeLabel?.startsWith("Mapped")
      );
    }) ?? [];
  const canSave = replay != null && !replayMutation.isPending;
  const verified =
    replay != null &&
    (replay.status === "healthy" || replay.status === "recovered");
  const verifyFailed =
    replay != null &&
    (replay.status === "failed" || replay.status === "quarantined");

  return (
    <div>
      <Link
        href={`/flows/${flowId}`}
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Skip verification
      </Link>

      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent">
          After teaching
        </p>
        <h1 className="mt-2 font-display text-3xl tracking-tight text-ink md:text-4xl">
          Let’s make sure I learned it correctly
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          Replay the recorded path, decide on any withheld values, then save. Accepted
          and unresolved fields are both kept.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-xl text-ink">Recorded steps</h2>
          <div className="mt-4">
            <RecordedStepList steps={flow.steps} />
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-xl text-ink">Tracked values</h2>
          {flow.trackedFields.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">
              No values were tagged during teaching. You can still replay navigation
              steps, then repair the check later.
            </p>
          ) : (
            <div className="mt-4 grid gap-3">
              {flow.trackedFields.map((field) => (
                <TrackedValueCard key={field.id} field={field} />
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-ink">Verification replay</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Uses the demo automation engine against the current scenario.
            </p>
          </div>
          {replay ? <StatusBadge status={runStatusToFlow(replay.status)} /> : null}
        </div>

        {replay ? (
          <div className="mt-6">
            <RunTimeline steps={replay.steps} />
          </div>
        ) : (
          <p className="mt-6 text-sm text-ink-muted">
            No replay yet. Run one before saving this check.
          </p>
        )}

        {verifyFailed ? (
          <p className="mt-4 rounded-xl border border-[#9b3d3d]/25 bg-[#f8e8e8] px-4 py-3 text-sm text-[#9b3d3d]">
            Some values need a decision. Accept the ones that look right, leave the rest
            unresolved, then save — both are kept after reload.
          </p>
        ) : null}

        {violations.length > 0 ? (
          <div className="mt-4 grid gap-3">
            {violations.map((result) => {
              const violation = result.violation!;
              const token =
                primaryNumericText(violation.foundRaw) ?? violation.foundRaw;
              const numeric = parseNumber(token);
              return (
                <ContractViolationCard
                  key={violation.fieldId}
                  violation={violation}
                  actions={
                    <>
                      {numeric != null ? (
                        <Button
                          size="sm"
                          onClick={() =>
                            acceptMutation.mutate({
                              fieldId: violation.fieldId,
                              foundRaw: violation.foundRaw,
                            })
                          }
                          disabled={acceptMutation.isPending}
                        >
                          {acceptMutation.isSuccess &&
                          acceptMutation.variables?.fieldId === violation.fieldId
                            ? "Accepted"
                            : `Accept “${token}”`}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() =>
                            mapMutation.mutate({
                              fieldId: violation.fieldId,
                              foundRaw: violation.foundRaw,
                            })
                          }
                          disabled={mapMutation.isPending}
                        >
                          Treat “{violation.foundRaw}” as 0
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          keepUnresolvedMutation.mutate({
                            fieldId: violation.fieldId,
                            foundRaw: violation.foundRaw,
                          })
                        }
                        disabled={keepUnresolvedMutation.isPending}
                      >
                        Keep unresolved
                      </Button>
                    </>
                  }
                />
              );
            })}
          </div>
        ) : null}

        {verified ? (
          <p className="mt-4 rounded-xl border border-[#1f7a4d]/20 bg-[#e8f6ee] px-4 py-3 text-sm text-[#1f7a4d]">
            Replay succeeded. Save this check to keep the extracted values.
          </p>
        ) : null}

        {saveMutation.isError ? (
          <p className="mt-4 text-sm text-status-quarantined" role="alert">
            {saveMutation.error instanceof Error
              ? saveMutation.error.message
              : "Could not save this check."}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-2">
          <Button
            onClick={() => replayMutation.mutate()}
            disabled={replayMutation.isPending || saveMutation.isPending}
          >
            <Play className="size-3.5" aria-hidden />
            {replayMutation.isPending ? "Replaying…" : "Replay now"}
          </Button>
          <Button
            disabled={!canSave || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            <Check className="size-3.5" aria-hidden />
            {saveMutation.isPending ? "Saving…" : "Save check"}
          </Button>
          <Button
            variant="secondary"
            disabled={discardMutation.isPending}
            onClick={() => discardMutation.mutate()}
          >
            Discard
          </Button>
        </div>
      </section>
    </div>
  );
}
