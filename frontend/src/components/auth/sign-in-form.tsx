"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { APP_NAME } from "@understudy/shared";
import { useAuth } from "@/lib/auth/auth-context";
import { ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleButton } from "@/components/auth/google-button";

const schema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
});

type FormValues = z.infer<typeof schema>;

function mapOAuthError(code: string | null): string | null {
  switch (code) {
    case null:
      return null;
    case "google_not_configured":
      return "Google sign-in isn’t configured on the API yet.";
    case "google_denied":
      return "Google sign-in was cancelled.";
    case "google_state":
      return "Google sign-in failed (invalid state). Try again.";
    default:
      return "Authentication failed. Please try again.";
  }
}

export function SignInForm() {
  const { signIn, user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = params.get("next") ?? "/dashboard";
  const oauthError = mapOAuthError(params.get("error"));
  const [error, setError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const displayError = error ?? oauthError;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (!loading && user) router.replace(nextPath);
  }, [loading, user, router, nextPath]);

  async function onSubmit(values: FormValues) {
    setError(null);
    setUnverifiedEmail(null);
    try {
      await signIn(values.email, values.password);
      const target = nextPath.startsWith("/") ? nextPath : "/dashboard";
      window.location.assign(target);
    } catch (err) {
      if (err instanceof ApiError && err.code === "email_unverified") {
        setUnverifiedEmail(values.email);
        setError(err.message);
        return;
      }
      setError(err instanceof Error ? err.message : "Could not sign in.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <Link href="/" className="font-display text-2xl text-ink">
        {APP_NAME}
      </Link>
      <h1 className="mt-8 font-display text-3xl tracking-tight text-ink">Welcome back</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Sign in with email or Google to access your checks.
      </p>

      <div className="mt-8 space-y-3">
        <GoogleButton next={nextPath} />
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-ink-subtle">
        <span className="h-px flex-1 bg-border" />
        or sign in with email
        <span className="h-px flex-1 bg-border" />
      </div>

      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
          {form.formState.errors.email ? (
            <p className="text-xs text-status-quarantined">
              {form.formState.errors.email.message}
            </p>
          ) : null}
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password" className="text-xs text-accent hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            {...form.register("password")}
          />
          {form.formState.errors.password ? (
            <p className="text-xs text-status-quarantined">
              {form.formState.errors.password.message}
            </p>
          ) : null}
        </div>
        {displayError ? (
          <div
            className="rounded-xl border border-status-quarantined/20 bg-status-quarantined-bg px-3 py-2 text-sm text-status-quarantined"
            role="alert"
          >
            <p>{displayError}</p>
            {unverifiedEmail ? (
              <p className="mt-2">
                <Link
                  href={`/check-email?email=${encodeURIComponent(unverifiedEmail)}`}
                  className="font-medium underline"
                >
                  Resend confirmation email
                </Link>
              </p>
            ) : null}
          </div>
        ) : null}
        <Button type="submit" className="w-full" size="lg" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        New here?{" "}
        <Link href="/sign-up" className="font-medium text-accent hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
