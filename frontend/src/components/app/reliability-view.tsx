"use client";

import { useQuery } from "@tanstack/react-query";
import { runReliabilitySuite } from "@understudy/automation-core";
import { EvaluationCaseRow, MetricCard } from "@understudy/ui";

export function ReliabilityView() {
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["reliability-suite"],
    queryFn: () => runReliabilitySuite(),
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6" aria-hidden>
        <div className="h-10 w-72 rounded-lg bg-surface-muted" />
        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-surface-muted" />
          ))}
        </div>
        <div className="h-80 rounded-2xl bg-surface-muted" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8">
        <h1 className="font-display text-3xl text-ink">Reliability suite</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Couldn’t run the evaluation suite. Retry in a moment.
        </p>
        <button
          type="button"
          className="mt-4 text-sm font-medium text-accent hover:underline"
          onClick={() => void refetch()}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent">
            Engineering evidence
          </p>
          <h1 className="mt-2 font-display text-3xl tracking-tight text-ink md:text-4xl">
            Understudy Reliability Suite
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Deterministic mutation scenarios against the supplier demo flow. Lab
            results — not production telemetry. Silent wrong values must stay at
            zero.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted disabled:opacity-60"
        >
          {isFetching ? "Running…" : "Re-run suite"}
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Scenarios" value={data.total} />
        <MetricCard
          label="Correct extraction"
          value={data.pass}
          tone="healthy"
        />
        <MetricCard
          label="Correct refusal"
          value={data.correctlyRefused}
          tone="healthy"
        />
        <MetricCard
          label="Recovered"
          value={data.recovered}
          tone="neutral"
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Mutation survival"
          value={`${(data.mutationSurvival * 100).toFixed(1)}%`}
          tone="healthy"
        />
        <MetricCard
          label="Silent wrong rate"
          value={`${(data.silentWrongRate * 100).toFixed(0)}%`}
          tone={data.silentWrong === 0 ? "healthy" : "attention"}
        />
        <MetricCard
          label="Correct refusal rate"
          value={`${(data.correctRefusalRate * 100).toFixed(0)}%`}
          tone="healthy"
        />
      </div>

      {data.silentWrong > 0 ? (
        <p className="mt-4 rounded-xl border border-[#9b3d3d]/25 bg-[#f8e8e8] px-4 py-3 text-sm text-[#9b3d3d]">
          Suite detected {data.silentWrong} silent wrong value
          {data.silentWrong === 1 ? "" : "s"}. That violates the product thesis.
        </p>
      ) : (
        <p className="mt-4 rounded-xl border border-[#1f7a4d]/20 bg-[#e8f6ee] px-4 py-3 text-sm text-[#1f7a4d]">
          Silent wrong values: 0. Understudy refused or recovered instead of
          guessing.
        </p>
      )}

      <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-xl text-ink">Scenarios</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Each case runs the DemoAutomationEngine against a supplier portal
          mutation.
        </p>
        <div className="mt-4">
          {data.results.map((result) => (
            <EvaluationCaseRow
              key={result.case.id}
              label={result.case.label}
              description={result.case.description}
              outcome={result.outcome}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
