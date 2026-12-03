"use client";

import { use } from "react";
import { RunDetailView } from "@/components/app/run-detail-view";

export default function RunDetailPage({
  params,
}: {
  params: Promise<{ flowId: string; runId: string }>;
}) {
  const { flowId, runId } = use(params);
  return <RunDetailView flowId={flowId} runId={runId} />;
}
