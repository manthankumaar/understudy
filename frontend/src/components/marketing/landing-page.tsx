import Link from "next/link";
import { APP_TAGLINE } from "@understudy/shared";
import {
  Eye,
  Fingerprint,
  Lock,
  ShieldCheck,
  UserRoundCheck,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteFooter, SiteHeader } from "@/components/marketing/site-chrome";
import { ProductPreview } from "@/components/marketing/product-preview";
import { ProductJourney } from "@/components/marketing/product-journey";

const STEPS = [
  {
    title: "Teach once",
    body: "Perform the lookup exactly as you normally would.",
  },
  {
    title: "Understudy keeps watch",
    body: "It replays the check using your existing browser session.",
  },
  {
    title: "It verifies before reporting",
    body: "If the page changed or the result looks suspicious, Understudy pauses instead of guessing.",
  },
] as const;

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Explainable recovery",
    body: "When a selector drifts, you see which signals matched — not a black-box heal.",
  },
  {
    icon: Fingerprint,
    title: "Extraction contracts",
    body: "Every tracked field declares type, range, and nullability. Violations are withheld.",
  },
  {
    icon: Eye,
    title: "Runs in your browser",
    body: "Checks reuse your logged-in session. No cookie export to a cloud farm.",
  },
  {
    icon: Lock,
    title: "Read-only by design",
    body: "Understudy extracts and observes. It does not place orders or mutate vendor state.",
  },
  {
    icon: UserRoundCheck,
    title: "Human confirmation for ambiguity",
    body: "High-confidence deterministic recovery can proceed. Ambiguity asks you.",
  },
  {
    icon: Workflow,
    title: "Plain-language workflows",
    body: "Recorded steps read like a checklist, not a CSS selector graveyard.",
  },
] as const;

export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden px-6 pb-20 pt-28 md:pb-28 md:pt-32">
          <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                Browser automation you can actually trust
              </p>
              <h1 className="mt-4 max-w-xl font-display text-4xl leading-[1.08] tracking-tight text-ink md:text-5xl lg:text-[3.4rem]">
                {APP_TAGLINE}
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-muted md:text-lg">
                Teach Understudy a recurring browser lookup once. It keeps checking for
                you — and refuses to report a result it can’t defend.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link href="/sign-up">Start teaching</Link>
                </Button>
                <Button asChild variant="secondary" size="lg">
                  <a href="#journey">See the product journey</a>
                </Button>
              </div>
            </div>
            <ProductPreview />
          </div>
        </section>

        <section id="how" className="border-y border-border bg-surface px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Core concept
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-3xl tracking-tight text-ink md:text-4xl">
              One teaching pass. Dozens of trustworthy runs.
            </h2>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {STEPS.map((step, i) => (
                <div key={step.title} className="relative">
                  <p className="font-mono text-xs text-accent">0{i + 1}</p>
                  <h3 className="mt-3 font-display text-xl text-ink">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <ProductJourney />

        <section id="trust" className="px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <h2 className="max-w-3xl font-display text-3xl tracking-tight text-ink md:text-4xl">
              Browser automations usually fail loudly. The dangerous ones fail quietly.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
              A broken selector is annoying. A selector that points to the wrong number can
              damage decisions for weeks.
            </p>
            <div className="mt-12 grid items-stretch gap-6 md:grid-cols-2">
              <article className="flex h-full flex-col rounded-2xl border border-border bg-surface p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-status-quarantined">
                  Bad automation
                </p>
                <ul className="mt-4 flex-1 space-y-2 text-sm text-ink-muted">
                  <li>Selector matched</li>
                  <li>Value: 8,499</li>
                  <li>Saved successfully</li>
                </ul>
                <p className="mt-5 border-t border-border pt-4 text-sm text-ink">
                  But it actually captured a product price instead of stock.
                </p>
              </article>
              <article className="flex h-full flex-col rounded-2xl border border-accent/20 bg-accent-soft/50 p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-accent">
                  Understudy
                </p>
                <ul className="mt-4 flex-1 space-y-2 text-sm text-ink-muted">
                  <li>Result withheld</li>
                  <li>Expected stock count</li>
                  <li>Found currency</li>
                  <li>Needs review</li>
                </ul>
                <p className="mt-5 border-t border-accent/15 pt-4 text-sm text-ink">
                  Prefer “I’m not sure” over a plausible wrong number.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section id="features" className="border-t border-border bg-surface px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <h2 className="font-display text-3xl tracking-tight text-ink md:text-4xl">
              Built for trust under change
            </h2>
            <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, body }) => (
                <div key={title}>
                  <div className="flex size-10 items-center justify-center rounded-full bg-accent-soft text-accent">
                    <Icon className="size-5" aria-hidden />
                  </div>
                  <h3 className="mt-4 font-display text-lg text-ink">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="demo" className="px-6 py-20">
          <div className="mx-auto max-w-6xl rounded-3xl border border-border bg-ink px-8 py-14 text-center text-accent-foreground md:px-16">
            <h2 className="font-display text-3xl tracking-tight md:text-4xl">
              See it refuse a wrong result
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/70 md:text-base">
              Sign in, open the supplier portal, and trigger sold-out or
              selector-drift scenarios. The product should feel careful — not clever.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link href="/sign-up">Create an account</Link>
              </Button>
              <Button
                asChild
                size="lg"
                className="border border-white/20 bg-transparent text-white hover:bg-white/10"
              >
                <Link href="/sign-in">Sign in</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
