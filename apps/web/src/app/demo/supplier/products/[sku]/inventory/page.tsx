"use client";

import { Suspense, use } from "react";
import { SupplierInventoryPage } from "@/components/demo/supplier-portal";

function Inner({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = use(params);
  return <SupplierInventoryPage sku={sku} />;
}

export default function DemoInventoryPage({
  params,
}: {
  params: Promise<{ sku: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading…</div>}>
      <Inner params={params} />
    </Suspense>
  );
}
