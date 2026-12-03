"use client";

import Link from "next/link";
import { useState } from "react";
import { APP_NAME } from "@understudy/shared";
import { useAuth } from "@/lib/auth/auth-context";
import { Button } from "@/components/ui/button";

export function CheckEmailCard({ email }: { email?: string }) {
  const { resendVerification } = useAuth();
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function onResend() {
    if (!email) {
      setStatus("Enter your email from the sign-up screen to resend.");
      return;
    }
    setSending(true);
    setStatus(null);
    try {
      await resendVerification(email);
      setStatus("If that inbox still needs confirming, we sent another link.");
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Could not resend confirmation email.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-surface p-8">
      <p className="font-display text-2xl text-ink">{APP_NAME}</p>
      <h1 className="mt-6 font-display text-3xl tracking-tight text-ink">Check your email</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-muted">
        We sent a confirmation link
        {email ? (
          <>
            {" "}
            to <span className="font-medium text-ink">{email}</span>
          </>
        ) : null}
        {". Open it to activate your account."}
      </p>
      {status ? (
        <p className="mt-4 text-sm text-ink-muted" role="status">
          {status}
        </p>
      ) : null}
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/sign-in">Back to sign in</Link>
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => void onResend()}
          disabled={sending}
        >
          {sending ? "Sending…" : "Resend email"}
        </Button>
      </div>
    </div>
  );
}
