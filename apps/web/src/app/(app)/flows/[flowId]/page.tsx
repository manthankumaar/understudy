"use client";

import { use } from "react";
import { FlowDetailView } from "@/components/app/flow-detail-view";

export default function FlowDetailPage({
  params,
}: {
  params: Promise<{ flowId: string }>;
}) {
  const { flowId } = use(params);
  return <FlowDetailView flowId={flowId} />;
}
