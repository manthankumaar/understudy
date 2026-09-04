"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  parseScenario,
  resolveInventory,
  SUPPLIER_SCENARIOS,
  type SupplierScenario,
} from "@/lib/demo/supplier";
import { setDemoScenario } from "@/lib/services/automation-service";
import { cn } from "@/lib/utils";

function useScenario(): [SupplierScenario, (next: SupplierScenario) => void] {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const scenario = parseScenario(searchParams.get("scenario"));

  useEffect(() => {
    setDemoScenario(scenario);
  }, [scenario]);

  function setScenario(next: SupplierScenario) {
    setDemoScenario(next);
    const params = new URLSearchParams(searchParams.toString());
    params.set("scenario", next);
    router.replace(`${pathname}?${params.toString()}`);
  }

  return [scenario, setScenario];
}

function PortalChrome({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  const [scenario, setScenario] = useScenario();
  const isDev = process.env.NODE_ENV !== "production";

  return (
    <div className="min-h-screen bg-[#f0f2f4] text-[#1b1f23]">
      <header className="border-b border-[#cfd5da] bg-[#1f4b6e] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div>
            <p className="text-sm font-semibold tracking-wide">Northwind Supplier Portal</p>
            <p className="text-[11px] text-white/70">vendor.supplier-demo.local</p>
          </div>
          <nav className="flex gap-4 text-sm text-white/85">
            <Link href={`/demo/supplier?scenario=${scenario}`} className="hover:text-white">
              Products
            </Link>
            <span className="text-white/40">Orders</span>
            <span className="text-white/40">Support</span>
          </nav>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-6 lg:grid-cols-[220px_1fr]">
        <aside className="rounded border border-[#cfd5da] bg-white p-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5c6b76]">
            Catalog
          </p>
          <ul className="mt-2 space-y-1 text-[#334049]">
            <li className="rounded bg-[#e8eef3] px-2 py-1.5 font-medium">Products</li>
            <li className="px-2 py-1.5 text-[#7a8790]">Warehouses</li>
            <li className="px-2 py-1.5 text-[#7a8790]">Invoices</li>
          </ul>
        </aside>

        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h1 className="text-xl font-semibold text-[#1b1f23]">{title}</h1>
            <Link
              href="/dashboard"
              className="text-xs text-[#1f4b6e] underline-offset-2 hover:underline"
            >
              Back to Understudy
            </Link>
          </div>
          {children}
        </div>
      </div>

      {isDev ? (
        <div className="fixed bottom-4 right-4 z-50 w-72 rounded-xl border border-[#9aa7b2] bg-[#101417] p-3 text-white shadow-xl">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9ad7c2]">
            Demo controls
          </p>
          <p className="mt-1 text-[11px] text-white/60">
            Development / demo only — not shown as product UI.
          </p>
          <label className="mt-3 block text-xs text-white/80">
            Scenario
            <select
              className="mt-1 w-full rounded border border-white/20 bg-[#1a2024] px-2 py-1.5 text-sm"
              value={scenario}
              onChange={(e) => setScenario(e.target.value as SupplierScenario)}
            >
              {SUPPLIER_SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <p className="mt-2 text-[11px] text-white/55">
            {SUPPLIER_SCENARIOS.find((s) => s.id === scenario)?.description}
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function SupplierProductsPage() {
  const searchParams = useSearchParams();
  const scenario = parseScenario(searchParams.get("scenario"));

  return (
    <PortalChrome title="Products">
      <div className="overflow-hidden rounded border border-[#cfd5da] bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[#cfd5da] bg-[#e8eef3] text-xs uppercase tracking-wide text-[#5c6b76]">
            <tr>
              <th className="px-3 py-2 font-semibold">SKU</th>
              <th className="px-3 py-2 font-semibold">Product</th>
              <th className="px-3 py-2 font-semibold">Warehouse</th>
              <th className="px-3 py-2 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[#e4e8eb]">
              <td className="px-3 py-3 font-mono text-xs">LOG-MX3S-GRAPHITE</td>
              <td className="px-3 py-3">Logitech MX Master 3S</td>
              <td className="px-3 py-3">Pune DC-2</td>
              <td className="px-3 py-3">
                <Link
                  href={`/demo/supplier/products/LOG-MX3S-GRAPHITE?scenario=${scenario}`}
                  className="text-[#1f4b6e] underline"
                >
                  Open
                </Link>
              </td>
            </tr>
            <tr>
              <td className="px-3 py-3 font-mono text-xs text-[#8a969e]">LOG-K380-GRAY</td>
              <td className="px-3 py-3 text-[#8a969e]">Logitech K380 (demo stub)</td>
              <td className="px-3 py-3 text-[#8a969e]">Delhi DC-1</td>
              <td className="px-3 py-3 text-[#8a969e]">—</td>
            </tr>
          </tbody>
        </table>
      </div>
    </PortalChrome>
  );
}

export function SupplierProductDetailPage({ sku }: { sku: string }) {
  const searchParams = useSearchParams();
  const scenario = parseScenario(searchParams.get("scenario"));

  return (
    <PortalChrome title="Product detail">
      <div className="rounded border border-[#cfd5da] bg-white p-5">
        <p className="text-xs uppercase tracking-wide text-[#5c6b76]">SKU</p>
        <p className="font-mono text-sm">{sku}</p>
        <h2 className="mt-4 text-lg font-semibold">Logitech MX Master 3S</h2>
        <p className="mt-2 max-w-lg text-sm text-[#5c6b76]">
          Quiet clicks, MagSpeed scrolling, USB-C rechargeable. Graphite finish.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/demo/supplier/products/${sku}/inventory?scenario=${scenario}`}
            className="rounded border border-[#1f4b6e] bg-[#1f4b6e] px-3 py-2 text-sm font-medium text-white"
          >
            Inventory
          </Link>
          <Link
            href={`/demo/supplier?scenario=${scenario}`}
            className="rounded border border-[#cfd5da] bg-white px-3 py-2 text-sm"
          >
            Back to products
          </Link>
        </div>
      </div>
    </PortalChrome>
  );
}

export function SupplierInventoryPage({ sku }: { sku: string }) {
  const searchParams = useSearchParams();
  const scenario = parseScenario(searchParams.get("scenario"));
  const resolved = useMemo(() => resolveInventory(scenario), [scenario]);
  const [dismissedOverlay, setDismissedOverlay] = useState(false);
  const { product, stockClassName, priceLabel, showOverlay, reorder, duplicateLabel, hideStock } =
    resolved;

  const stockBlock = !hideStock ? (
    <div className={cn(!reorder && "order-1")}>
      <p className="text-xs uppercase tracking-wide text-[#5c6b76]">Stock remaining</p>
      <p
        className={cn("mt-1 text-3xl font-semibold tabular-nums", stockClassName)}
        data-testid="stock-remaining"
        data-field="stock-remaining"
      >
        {product.stock === null ? "—" : product.stock}
      </p>
    </div>
  ) : (
    <div className="rounded border border-dashed border-[#cfd5da] bg-[#f7f8f9] p-3 text-sm text-[#7a8790]">
      Inventory feed temporarily unavailable.
    </div>
  );

  const priceBlock = (
    <div className={cn(reorder ? "order-1" : "order-2")}>
      <p className="text-xs uppercase tracking-wide text-[#5c6b76]">Price</p>
      <p className="mt-1 text-2xl font-semibold" data-testid="price" data-field="price">
        {priceLabel}
      </p>
    </div>
  );

  const metaBlock = (
    <div className={cn("grid gap-4 sm:grid-cols-2", reorder ? "order-2" : "order-3")}>
      <div>
        <p className="text-xs uppercase tracking-wide text-[#5c6b76]">Warehouse</p>
        <p className="mt-1 text-sm">{product.warehouse}</p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-wide text-[#5c6b76]">Delivery estimate</p>
        <p className="mt-1 text-sm">{product.deliveryEstimate}</p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-wide text-[#5c6b76]">SKU</p>
        <p className="mt-1 font-mono text-sm">{sku}</p>
      </div>
    </div>
  );

  return (
    <PortalChrome title="Inventory">
      <div className="relative rounded border border-[#cfd5da] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{product.name}</h2>
            <p className="text-sm text-[#5c6b76]">Live warehouse quantity</p>
          </div>
          <Link
            href={`/demo/supplier/products/${sku}?scenario=${scenario}`}
            className="text-sm text-[#1f4b6e] underline"
          >
            Product details
          </Link>
        </div>

        <div className="mt-6 flex flex-col gap-6">
          {reorder ? (
            <>
              {priceBlock}
              {stockBlock}
              {metaBlock}
            </>
          ) : (
            <>
              {stockBlock}
              {priceBlock}
              {metaBlock}
            </>
          )}
        </div>

        {duplicateLabel ? (
          <div className="mt-6 border-t border-[#e4e8eb] pt-4">
            <p className="text-xs uppercase tracking-wide text-[#5c6b76]">Stock remaining</p>
            <p className="mt-1 text-sm text-[#5c6b76]">Reserved allocation: 4</p>
          </div>
        ) : null}

        {showOverlay && !dismissedOverlay ? (
          <div
            className="absolute inset-0 flex items-center justify-center bg-[#1b1f23]/45 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="System notice"
          >
            <div className="w-full max-w-sm rounded bg-white p-4 shadow-lg">
              <p className="text-sm font-semibold">System maintenance notice</p>
              <p className="mt-2 text-sm text-[#5c6b76]">
                Warehouse sync is running. Values below may be temporarily obscured.
              </p>
              <button
                type="button"
                className="mt-4 rounded bg-[#1f4b6e] px-3 py-1.5 text-sm text-white"
                onClick={() => setDismissedOverlay(true)}
              >
                Dismiss
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </PortalChrome>
  );
}
