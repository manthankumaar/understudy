"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { APP_NAME } from "@understudy/shared";
import {
  Compass,
  LayoutDashboard,
  Settings,
  Shield,
  FlaskConical,
} from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/reliability", label: "Reliability", icon: FlaskConical },
  { href: "/demo/supplier", label: "Demo portal", icon: Shield },
  { href: "/onboarding", label: "Guide", icon: Compass },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

function isOnboardingAllowed(pathname: string) {
  return (
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/demo") ||
    pathname.startsWith("/flows") ||
    pathname.includes("/verify")
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, profileReady, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const redirected = useRef(false);

  useEffect(() => {
    redirected.current = false;
  }, [pathname]);

  useEffect(() => {
    if (loading || !profileReady || redirected.current) return;

    if (!user) {
      redirected.current = true;
      router.replace(`/sign-in?next=${encodeURIComponent(pathname || "/dashboard")}`);
      return;
    }

    if (!user.onboarded && !isOnboardingAllowed(pathname)) {
      redirected.current = true;
      router.replace("/onboarding");
    }
  }, [loading, profileReady, user, router, pathname]);

  if (loading || !profileReady) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-ink-muted">
        Loading workspace…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-ink-muted">
        Redirecting to sign in…
      </div>
    );
  }

  if (!user.onboarded && !isOnboardingAllowed(pathname)) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-ink-muted">
        Opening setup…
      </div>
    );
  }

  const showChrome = user.onboarded || pathname.startsWith("/onboarding");

  return (
    <div className="min-h-screen">
      {showChrome ? (
        <header className="sticky top-0 z-30 border-b border-border/80 bg-surface/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
            <div className="flex items-center gap-8">
              <Link
                href={user.onboarded ? "/dashboard" : "/onboarding"}
                className="font-display text-lg text-ink"
              >
                {APP_NAME}
              </Link>
              {user.onboarded ? (
                <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
                  {NAV.map(({ href, label, icon: Icon }) => {
                    const active =
                      pathname === href || pathname.startsWith(`${href}/`);
                    return (
                      <Link
                        key={href}
                        href={href}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm transition",
                          active
                            ? "bg-accent-soft text-accent"
                            : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                        )}
                        aria-current={active ? "page" : undefined}
                      >
                        <Icon className="size-3.5" aria-hidden />
                        {label}
                      </Link>
                    );
                  })}
                </nav>
              ) : (
                <p className="hidden text-sm text-ink-muted sm:block">
                  First-run setup
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div
                  className="flex size-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground"
                  aria-hidden
                >
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-sm font-medium leading-none text-ink">{user.name}</p>
                  <p className="mt-0.5 text-[11px] text-ink-subtle">{user.email}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await signOut();
                  router.replace("/");
                }}
              >
                Sign out
              </Button>
            </div>
          </div>
        </header>
      ) : null}
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
