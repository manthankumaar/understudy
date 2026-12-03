"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { APP_NAME } from "@understudy/shared";
import { useAuth } from "@/lib/auth/auth-context";
import { Button } from "@/components/ui/button";

export function VerifyEmailView() {
  const { verifyEmail } = useAuth();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [error, setError] = useState<string | null>(null);
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current) return;
    if (!token) {
      setError("This confirmation link is missing a token.");
      return;
    }
    attempted.current = true;

    void (async () => {
      try {
        const next = await verifyEmail(token);
        const dest = next.onboarded ? "/dashboard" : "/onboarding";
        window.location.assign(dest);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "This confirmation link is invalid or has expired.",
        );
      }
    })();
  }, [token, verifyEmail]);

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-surface p-8">
      <p className="font-display text-2xl text-ink">{APP_NAME}</p>
      <h1 className="mt-6 font-display text-3xl tracking-tight text-ink">
        {error ? "Couldn’t confirm email" : "Confirming your email"}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-muted">
        {error ?? "Activating your account. This only takes a moment."}
      </p>
      {error ? (
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/sign-in">Back to sign in</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/check-email">Resend email</Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}
