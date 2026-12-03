import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  FlaskConical,
  MousePointerClick,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const JOURNEY = [
  {
    n: "01",
    title: "Teach the lookup",
    body: "Open the vendor portal you already use. Start teaching, click through the path, and tag the values that matter.",
    detail: "Extension records plain-language steps — not a brittle selector dump.",
    icon: MousePointerClick,
  },
  {
    n: "02",
    title: "Verify before you trust it",
    body: "Replay once on the verify screen. Only Save check when the extraction matches what you expected.",
    detail: "Bad teaching never becomes a silent production run.",
    icon: BookOpen,
  },
  {
    n: "03",
    title: "Run again — with a live timeline",
    body: "From the dashboard, Run now walks the recorded path with timestamps, steps, and extracted values.",
    detail: "You can watch run #2 the same way you’ll watch run #40.",
    icon: Sparkles,
  },
  {
    n: "04",
    title: "Refuse the wrong answer",
    body: "If stock becomes “Sold out” or a selector drifts onto a price, Understudy quarantines or recovers with receipts.",
    detail: "Prefer “I’m not sure” over a plausible wrong number.",
    icon: ShieldAlert,
  },
  {
    n: "05",
    title: "Prove it on Reliability",
    body: "The mutation suite stress-tests sold-out, drift, missing fields, and more. Silent wrong rate should stay at 0%.",
    detail: "Trust is a measured property, not a marketing claim.",
    icon: FlaskConical,
  },
] as const;

export function ProductJourney() {
  return (
    <section id="journey" className="border-y border-border bg-surface px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
          Product journey
        </p>
        <h2 className="mt-3 max-w-2xl font-display text-3xl tracking-tight text-ink md:text-4xl">
          How teams use Understudy end to end
        </h2>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
          From first teaching pass to a refused wrong value — the path you follow in the product.
        </p>

        <ol className="mt-12 space-y-4">
          {JOURNEY.map(({ n, title, body, detail, icon: Icon }) => (
            <li
              key={n}
              className="grid gap-4 rounded-2xl border border-border bg-background p-5 md:grid-cols-[auto_1fr_auto] md:items-start md:gap-8 md:p-6"
            >
              <div className="flex items-center gap-3 md:flex-col md:items-start md:gap-2">
                <span className="font-mono text-xs text-accent">{n}</span>
                <span className="flex size-10 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <Icon className="size-4" aria-hidden />
                </span>
              </div>
              <div>
                <h3 className="font-display text-xl text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{body}</p>
                <p className="mt-2 flex items-start gap-2 text-xs text-ink-subtle">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-status-healthy" aria-hidden />
                  {detail}
                </p>
              </div>
              <div className="hidden w-28 shrink-0 md:block" aria-hidden />
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/sign-up">Start with setup</Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <a href="#demo">Jump to the live demo</a>
          </Button>
        </div>
      </div>
    </section>
  );
}
