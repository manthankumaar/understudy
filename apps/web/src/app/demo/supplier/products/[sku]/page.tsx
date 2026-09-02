"use client";

import { Suspense, use } from "react";
import { SupplierProductDetailPage } from "@/components/demo/supplier-portal";

function Inner({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = use(params);
  return <SupplierProductDetailPage sku={sku} />;
}

export default function DemoProductPage({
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
