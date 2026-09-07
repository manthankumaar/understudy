"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ReplayScenario } from "@understudy/automation-core";
import {
  getDemoScenario,
  setDemoScenario,
} from "@/lib/services/automation-service";
import { SUPPLIER_SCENARIOS } from "@/lib/demo/supplier";
import { useAuth } from "@/lib/auth/auth-context";
import { Button } from "@/components/ui/button";

export default function SettingsPage() {
  const { user } = useAuth();
  const [scenario, setScenario] = useState<ReplayScenario>("normal");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setScenario(getDemoScenario());
  }, []);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-3xl tracking-tight text-ink">Settings</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Workspace preferences for this demo environment.
      </p>

      <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-xl text-ink">Account</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Name</dt>
            <dd className="font-medium text-ink">{user?.name ?? "—"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Email</dt>
            <dd className="font-medium text-ink">{user?.email ?? "—"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Mode</dt>
            <dd className="font-medium text-ink">
              {user?.isDemo ? "Demo workspace" : "Signed-in workspace"}
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-xl text-ink">Demo replay scenario</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Used by Run now / Run again for Supplier Inventory and taught supplier
          flows.
        </p>
        <label className="mt-4 block text-sm font-medium text-ink" htmlFor="scenario">
          Scenario
        </label>
        <select
          id="scenario"
          className="mt-2 w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm"
          value={scenario}
          onChange={(e) => {
            const next = e.target.value as ReplayScenario;
            setScenario(next);
            setDemoScenario(next);
            setSaved(true);
            window.setTimeout(() => setSaved(false), 1500);
          }}
        >
          {SUPPLIER_SCENARIOS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label} — {s.description}
            </option>
          ))}
        </select>
        {saved ? (
          <p className="mt-2 text-xs text-status-healthy" role="status">
            Scenario saved
          </p>
        ) : null}
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-xl text-ink">Chrome extension</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Load the unpacked build from <code className="text-xs">apps/extension/dist</code>,
          teach on the demo portal, then verify the replay before keeping the check.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild size="sm" variant="secondary">
            <Link href="/demo/supplier">Open demo portal</Link>
          </Button>
          <Button asChild size="sm" variant="secondary">
            <Link href="/onboarding">Onboarding guide</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
