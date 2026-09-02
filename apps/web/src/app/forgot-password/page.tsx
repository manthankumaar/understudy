"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { APP_NAME } from "@understudy/shared";
import { useAuth } from "@/lib/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  email: z.email("Enter a valid email"),
});

type FormValues = z.infer<typeof schema>;

function ForgotPasswordInner() {
  const { requestPasswordReset } = useAuth();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      await requestPasswordReset(values.email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset email.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <Link href="/" className="font-display text-2xl text-ink">
        {APP_NAME}
      </Link>
      <h1 className="mt-8 font-display text-3xl tracking-tight text-ink">Reset password</h1>
      <p className="mt-2 text-sm text-ink-muted">
        We’ll email you a secure link to choose a new password.
      </p>

      {sent ? (
        <div className="mt-8 rounded-2xl border border-border bg-surface p-5 text-sm text-ink-muted">
          If an account exists for that email, a reset link is on the way. Check your inbox
          and spam folder.
          <div className="mt-4">
            <Button asChild variant="secondary" size="sm">
              <Link href="/sign-in">Back to sign in</Link>
            </Button>
          </div>
        </div>
      ) : (
        <form className="mt-8 space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
          </div>
          {error ? (
            <p className="text-sm text-status-quarantined" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="w-full" size="lg" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center px-6 py-16">
      <Suspense fallback={<div className="text-sm text-ink-muted">Loading…</div>}>
        <ForgotPasswordInner />
      </Suspense>
    </div>
  );
}
