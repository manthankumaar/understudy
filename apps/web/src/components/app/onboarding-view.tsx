"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Check,
  Chrome,
  ClipboardList,
  MousePointerClick,
  PlayCircle,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    title: "Install extension",
    body: "Add the Understudy Chrome extension so teaching can watch the page.",
    icon: Chrome,
  },
  {
    title: "Open the page you normally check",
    body: "Use the same vendor portal and session you already trust.",
    icon: PlayCircle,
  },
  {
    title: "Click “Start teaching”",
    body: "Understudy enters learning mode without changing the page layout.",
    icon: MousePointerClick,
  },
  {
    title: "Perform your lookup",
    body: "Navigate and click exactly as you would on a normal day.",
    icon: ClipboardList,
  },
  {
    title: "Tag the values you want tracked",
    body: "Name the field, confirm type, and set an extraction contract.",
    icon: Tag,
  },
  {
    title: "Verify the replay",
    body: "Save only after a successful verification pass.",
    icon: Check,
  },
] as const;

const TEMPLATES = [
  {
    name: "Supplier stock check",
    domain: "supplier-demo.local",
    href: "/demo/supplier",
  },
  {
    name: "Vendor invoice balance",
    domain: "billing.acme-vendors.test",
    href: "/demo/supplier?scenario=normal",
  },
  {
    name: "Application status",
    domain: "portal.partners.example",
    href: "/demo/supplier?scenario=missing",
  },
] as const;

export function OnboardingView() {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
        First run
      </p>
      <h1 className="mt-3 font-display text-4xl tracking-tight text-ink">
        Teach your browser the boring stuff.
      </h1>
      <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-muted">
        Understudy learns a recurring lookup by watching you do it once.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/demo/supplier">Teach my first check</Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <a href="#templates">Try a 60-second demo</a>
        </Button>
      </div>

      <section className="mt-12">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl text-ink">Teaching path</h2>
          <p className="text-xs text-ink-muted" aria-live="polite">
            Step {activeStep + 1} of {STEPS.length}
          </p>
        </div>
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-muted"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={activeStep + 1}
          aria-label="Onboarding progress"
        >
          <div
            className="h-full rounded-full bg-accent transition-all"
            style={{ width: `${((activeStep + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        <ol className="mt-6 space-y-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const active = index === activeStep;
            const done = index < activeStep;
            return (
              <li key={step.title}>
                <button
                  type="button"
                  onClick={() => setActiveStep(index)}
                  className={cn(
                    "flex w-full items-start gap-4 rounded-2xl border px-4 py-4 text-left transition",
                    active
                      ? "border-accent/30 bg-accent-soft/60"
                      : "border-border bg-surface hover:border-ink/15",
                  )}
                  aria-current={active ? "step" : undefined}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full",
                      done || active
                        ? "bg-accent text-accent-foreground"
                        : "bg-surface-muted text-ink-muted",
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-ink">{step.title}</span>
                    <span className="mt-1 block text-sm text-ink-muted">{step.body}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-4 flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={activeStep === 0}
            onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
          >
            Back
          </Button>
          <Button
            size="sm"
            disabled={activeStep === STEPS.length - 1}
            onClick={() => setActiveStep((s) => Math.min(STEPS.length - 1, s + 1))}
          >
            Next
          </Button>
        </div>
      </section>

      <section id="templates" className="mt-14">
        <h2 className="font-display text-xl text-ink">Sample workflows</h2>
        <p className="mt-1 text-sm text-ink-muted">Demo templates only — not live vendor connections.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {TEMPLATES.map((t) => (
            <Link
              key={t.name}
              href={t.href}
              className="rounded-2xl border border-border bg-surface p-4 transition hover:border-ink/20"
            >
              <p className="text-sm font-medium text-ink">{t.name}</p>
              <p className="mt-1 text-xs text-ink-muted">{t.domain}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
