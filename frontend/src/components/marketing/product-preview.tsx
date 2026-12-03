export function ProductPreview() {
  return (
    <div
      className="relative mx-auto w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_24px_60px_-28px_rgba(20,24,27,0.35)]"
      aria-hidden
    >
      <div className="flex items-center gap-2 border-b border-border bg-surface-muted/80 px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-[#e8b4b4]" />
        <span className="size-2.5 rounded-full bg-[#e8d9a8]" />
        <span className="size-2.5 rounded-full bg-[#b7d7c4]" />
        <div className="ml-3 flex-1 rounded-md bg-surface px-3 py-1 text-[11px] text-ink-subtle">
          supplier-demo.local/inventory
        </div>
      </div>
      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-subtle">
              Supplier inventory
            </p>
            <p className="mt-1 text-sm text-ink-muted">Logitech MX Master 3S</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-status-healthy/20 bg-status-healthy-bg px-2.5 py-1 text-[11px] font-medium text-status-healthy">
            <span className="size-1.5 rounded-full bg-status-healthy" />
            Healthy
          </span>
        </div>
        <div className="rounded-xl border border-border bg-background/70 p-4">
          <p className="text-xs text-ink-muted">Stock remaining</p>
          <div className="mt-1 flex items-end gap-3">
            <p className="font-display text-4xl tracking-tight text-ink">37</p>
            <p className="mb-1 text-xs text-ink-muted">↓ 4 since yesterday</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg border border-border/80 px-3 py-2">
            <p className="text-ink-subtle">Last checked</p>
            <p className="mt-0.5 font-medium text-ink">2 min ago</p>
          </div>
          <div className="rounded-lg border border-border/80 px-3 py-2">
            <p className="text-ink-subtle">Contract</p>
            <p className="mt-0.5 font-medium text-ink">Number · 0–500</p>
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-accent/10 blur-2xl" />
    </div>
  );
}
