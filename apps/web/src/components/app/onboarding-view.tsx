"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Check,
  Chrome,
  ClipboardList,
  Package,
  PlayCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { completeOnboarding } from "@/lib/services/onboarding-service";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const GOALS = [
  {
    id: "supplier",
    title: "Supplier stock / price",
    body: "Recurring inventory or pricing checks on a vendor portal.",
    icon: Package,
  },
  {
    id: "invoice",
    title: "Invoice / balance",
    body: "Open balances or payment status that change slowly.",
    icon: ClipboardList,
  },
  {
    id: "status",
    title: "Application status",
    body: "Partner or licensing portals where a wrong status is costly.",
    icon: ShieldCheck,
  },
] as const;

type GoalId = (typeof GOALS)[number]["id"];

const STEPS = [
  { key: "welcome", label: "Welcome" },
  { key: "goal", label: "Goal" },
  { key: "extension", label: "Extension" },
  { key: "practice", label: "Practice" },
  { key: "ready", label: "Ready" },
] as const;

export function OnboardingView() {
  const { user, setOnboarded, refresh } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<GoalId>("supplier");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function finish() {
    setSaving(true);
    setError(null);
    try {
      await completeOnboarding();
      setOnboarded(true);
      await refresh();
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not finish onboarding.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
        Setup
      </p>
      <h1 className="mt-3 font-display text-4xl tracking-tight text-ink">
        {step === 0
          ? `Welcome${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`
          : STEPS[step]?.label}
      </h1>

      <div
        className="mt-6 h-1.5 overflow-hidden rounded-full bg-surface-muted"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={STEPS.length}
        aria-valuenow={step + 1}
        aria-label="Onboarding progress"
      >
        <div
          className="h-full rounded-full bg-accent transition-all"
          style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
        />
      </div>
      <ol className="mt-3 flex flex-wrap gap-2" aria-hidden>
        {STEPS.map((s, i) => (
          <li
            key={s.key}
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px] font-medium",
              i === step
                ? "bg-accent-soft text-accent"
                : i < step
                  ? "text-ink"
                  : "text-ink-subtle",
            )}
          >
            {s.label}
          </li>
        ))}
      </ol>

      <div className="mt-10">
        {step === 0 ? (
          <section className="space-y-4">
            <p className="text-base leading-relaxed text-ink-muted">
              Understudy learns a recurring browser lookup once, then keeps checking —
              and refuses to report a value it can’t defend.
            </p>
            <ul className="space-y-3">
              {[
                "Teach a portal check in your normal Chrome session",
                "Replay with live progress and plain-language steps",
                "Quarantine suspicious values instead of guessing",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-ink">
                  <Check className="mt-0.5 size-4 shrink-0 text-status-healthy" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {step === 1 ? (
          <section className="space-y-4">
            <p className="text-sm text-ink-muted">
              What do you want Understudy to watch first? You can add more later.
            </p>
            <div className="grid gap-3">
              {GOALS.map(({ id, title, body, icon: Icon }) => {
                const selected = goal === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setGoal(id)}
                    className={cn(
                      "flex w-full items-start gap-4 rounded-2xl border px-4 py-4 text-left transition",
                      selected
                        ? "border-accent/35 bg-accent-soft/60"
                        : "border-border bg-surface hover:border-ink/15",
                    )}
                    aria-pressed={selected}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span>
                      <span className="block text-sm font-medium text-ink">{title}</span>
                      <span className="mt-1 block text-sm text-ink-muted">{body}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {step === 2 ? (
          <section className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-5">
              <Chrome className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
              <div>
                <p className="text-sm font-medium text-ink">Load the Chrome extension</p>
                <ol className="mt-3 list-decimal space-y-2 pl-4 text-sm text-ink-muted">
                  <li>
                    From the repo, run <code className="font-mono text-ink">npm run dev:extension</code>
                  </li>
                  <li>
                    Open <code className="font-mono text-ink">chrome://extensions</code> → Developer
                    mode → Load unpacked
                  </li>
                  <li>
                    Select <code className="font-mono text-ink">apps/extension/dist</code>
                  </li>
                </ol>
                <p className="mt-3 text-sm text-ink-muted">
                  Stay signed in to Understudy in Chrome so Save check can write to your account.
                </p>
              </div>
            </div>
          </section>
        ) : null}

        {step === 3 ? (
          <section className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-muted">
              Your workspace already includes a seeded <strong className="font-medium text-ink">Supplier Inventory</strong>{" "}
              check. Practice the trust path before teaching a live portal.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                href="/flows/flow_supplier_inventory"
                className="rounded-2xl border border-border bg-surface p-4 transition hover:border-ink/20"
              >
                <PlayCircle className="size-5 text-accent" aria-hidden />
                <p className="mt-3 text-sm font-medium text-ink">Run the seeded check</p>
                <p className="mt-1 text-xs text-ink-muted">
                  Try Sold out → see quarantine instead of a wrong number.
                </p>
              </Link>
              <Link
                href="/demo/supplier"
                className="rounded-2xl border border-border bg-surface p-4 transition hover:border-ink/20"
              >
                <Sparkles className="size-5 text-accent" aria-hidden />
                <p className="mt-3 text-sm font-medium text-ink">Open the demo portal</p>
                <p className="mt-1 text-xs text-ink-muted">
                  Teach a lookup with the extension when you’re ready.
                </p>
              </Link>
            </div>
            <p className="text-xs text-ink-subtle">
              Selected focus: {GOALS.find((g) => g.id === goal)?.title}
            </p>
          </section>
        ) : null}

        {step === 4 ? (
          <section className="space-y-4">
            <p className="text-base leading-relaxed text-ink-muted">
              You’re set. The dashboard shows your checks, live runs, and recovery or quarantine
              when a page change looks unsafe.
            </p>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li>· Prefer refusal over a silent wrong value</li>
              <li>· Confirm recoveries that look right</li>
              <li>· Open Reliability anytime to see the mutation suite</li>
            </ul>
            {error ? (
              <p
                className="rounded-xl border border-status-quarantined/20 bg-status-quarantined-bg px-3 py-2 text-sm text-status-quarantined"
                role="alert"
              >
                {error}
              </p>
            ) : null}
          </section>
        ) : null}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          disabled={step === 0 || saving}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
        >
          Back
        </Button>
        <div className="flex flex-wrap gap-2">
          {step < STEPS.length - 1 ? (
            <>
              {step >= 2 ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                >
                  Skip for now
                </Button>
              ) : null}
              <Button size="sm" onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}>
                Continue
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => void finish()} disabled={saving}>
              {saving ? "Opening dashboard…" : "Go to dashboard"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
