"use client";

import { use } from "react";
import { VerifyFlowView } from "@/components/app/verify-flow-view";

export default function VerifyFlowPage({
  params,
}: {
  params: Promise<{ flowId: string }>;
}) {
  const { flowId } = use(params);
  return <VerifyFlowView flowId={flowId} />;
}
