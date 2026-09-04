"use client";

import { Suspense, use } from "react";
import { FlowDetailView } from "@/components/app/flow-detail-view";

function FlowDetailPageInner({ flowId }: { flowId: string }) {
  return <FlowDetailView flowId={flowId} />;
}

export default function FlowDetailPage({
  params,
}: {
  params: Promise<{ flowId: string }>;
}) {
  const { flowId } = use(params);
  return (
    <Suspense
      fallback={
        <div className="animate-pulse space-y-6" aria-hidden>
          <div className="h-8 w-64 rounded-lg bg-surface-muted" />
          <div className="grid gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-2xl bg-surface-muted" />
            ))}
          </div>
        </div>
      }
    >
      <FlowDetailPageInner flowId={flowId} />
    </Suspense>
  );
}
