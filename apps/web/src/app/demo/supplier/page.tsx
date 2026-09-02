import { Suspense } from "react";
import { SupplierProductsPage } from "@/components/demo/supplier-portal";

export default function DemoSupplierPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-ink-muted">Loading portal…</div>}>
      <SupplierProductsPage />
    </Suspense>
  );
}
