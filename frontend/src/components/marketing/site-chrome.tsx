import Link from "next/link";
import { APP_NAME } from "@understudy/shared";
import { Button } from "@/components/ui/button";

export function SiteHeader({ solid = false }: { solid?: boolean }) {
  return (
    <header
      className={
        solid
          ? "border-b border-border/80 bg-surface/90 backdrop-blur"
          : "absolute inset-x-0 top-0 z-20"
      }
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="font-display text-xl tracking-tight text-ink">
          {APP_NAME}
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-ink-muted md:flex">
          <a href="#how" className="hover:text-ink">
            How it works
          </a>
          <a href="#journey" className="hover:text-ink">
            Journey
          </a>
          <a href="#trust" className="hover:text-ink">
            Why trust
          </a>
          <a href="#features" className="hover:text-ink">
            Features
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/sign-up">Start teaching</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-lg text-ink">{APP_NAME}</p>
          <p className="mt-1 text-sm text-ink-muted">
            Browser automation that prefers “I’m not sure” over a wrong number.
          </p>
        </div>
        <p className="text-xs text-ink-subtle">
          © {new Date().getFullYear()} Understudy · Read-only by design
        </p>
      </div>
    </footer>
  );
}
