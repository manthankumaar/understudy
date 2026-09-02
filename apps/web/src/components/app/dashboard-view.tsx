"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Flow, FlowStatus } from "@understudy/domain";
import { greetingForHour } from "@understudy/shared";
import { EmptyState, FlowCard, MetricCard, StatusBadge } from "@understudy/ui";
import { Binoculars } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { getDashboardData } from "@/lib/services/dashboard-service";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type FilterKey = "all" | "healthy" | "attention" | "changed";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "healthy", label: "Healthy" },
  { key: "attention", label: "Attention" },
  { key: "changed", label: "Changed" },
];

function matchesFilter(flow: Flow, filter: FilterKey): boolean {
  if (filter === "all") return true;
  if (filter === "healthy") return flow.status === "healthy" || flow.status === "recovered";
  if (filter === "attention") {
    return (
      flow.status === "needs_attention" ||
      flow.status === "quarantined" ||
      flow.status === "stale"
    );
  }
  return Boolean(flow.lastChangeSummary);
}

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-8" aria-hidden>
      <div className="h-10 w-72 rounded-lg bg-surface-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-surface-muted" />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-56 rounded-2xl bg-surface-muted" />
        ))}
      </div>
    </div>
  );
}

export function DashboardView() {
  const { user } = useAuth();
  const router = useRouter();
  const [filter, setFilter] = useState<FilterKey>("all");
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["dashboard"],
    queryFn: getDashboardData,
  });

  const filtered = useMemo(
    () => (data?.flows ?? []).filter((f) => matchesFilter(f, filter)),
    [data?.flows, filter],
  );

  if (isLoading) return <DashboardSkeleton />;

  if (isError || !data) {
    return (
      <EmptyState
        title="Couldn’t load your checks"
        description="A temporary issue prevented Understudy from reading your workspace. Nothing was changed."
        action={
          <Button onClick={() => void refetch()} disabled={isFetching}>
            Retry
          </Button>
        }
      />
    );
  }

  const { summary, flows } = data;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl tracking-tight text-ink md:text-4xl">
            {greetingForHour()}, {user?.name ?? "there"}
          </h1>
          <p className="mt-2 text-sm text-ink-muted md:text-base">
            Here’s what changed since your last check.
          </p>
        </div>
        <Button asChild>
          <Link href="/onboarding">Teach a check</Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Healthy flows" value={summary.healthyFlows} tone="healthy" />
        <MetricCard
          label="Needs attention"
          value={summary.needsAttention}
          tone={summary.needsAttention > 0 ? "attention" : "default"}
        />
        <MetricCard label="Changes detected" value={summary.changesDetected} />
        <MetricCard label="Runs today" value={summary.runsToday} tone="neutral" />
      </div>

      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-2xl text-ink">Your checks</h2>
          <div
            className="flex flex-wrap gap-1 rounded-full border border-border bg-surface p-1"
            role="tablist"
            aria-label="Filter checks"
          >
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-medium transition",
                  filter === f.key
                    ? "bg-ink text-accent-foreground"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {flows.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              icon={<Binoculars className="size-8" />}
              title="Nothing is being watched yet."
              description="Teach Understudy your first recurring check."
              action={
                <Button asChild>
                  <Link href="/onboarding">Teach my first check</Link>
                </Button>
              }
            />
          </div>
        ) : filtered.length === 0 ? (
          <p className="mt-8 text-sm text-ink-muted">No checks match this filter.</p>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {filtered.map((flow) => (
              <FlowCard
                key={flow.id}
                flow={flow}
                href={`/flows/${flow.id}`}
                onRunNow={() => {
                  router.push(`/flows/${flow.id}`);
                }}
              />
            ))}
          </div>
        )}
      </section>

      <section className="mt-12 rounded-2xl border border-border bg-surface p-5">
        <h3 className="text-sm font-medium text-ink">Status legend</h3>
        <p className="mt-1 text-xs text-ink-muted">
          Status is never communicated by color alone — each badge includes an icon and
          label.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              "healthy",
              "recovered",
              "needs_attention",
              "quarantined",
              "stale",
              "paused",
            ] as FlowStatus[]
          ).map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
        </div>
      </section>
    </div>
  );
}
