"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { APP_NAME } from "@understudy/shared";
import { useAuth } from "@/lib/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleButton } from "@/components/auth/google-button";

const schema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
});

type FormValues = z.infer<typeof schema>;

export function SignInForm() {
  const { signIn, continueWithDemo, user, loading, demoEnabled } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = params.get("next") ?? "/dashboard";
  const authError = params.get("error")
    ? "Authentication failed. Please try again."
    : null;
  const [error, setError] = useState<string | null>(null);
  const displayError = error ?? authError;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });
  const [demoPending, setDemoPending] = useState(false);

  useEffect(() => {
    if (!loading && user && !user.isDemo) router.replace(nextPath);
    if (!loading && user?.isDemo) router.replace("/dashboard");
  }, [loading, user, router, nextPath]);

  useEffect(() => {
    if (params.get("demo") === "1" && demoEnabled) {
      void (async () => {
        setDemoPending(true);
        try {
          await continueWithDemo();
          router.replace("/dashboard");
        } finally {
          setDemoPending(false);
        }
      })();
    }
  }, [params, continueWithDemo, router, demoEnabled]);

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      await signIn(values.email, values.password);
      const target = nextPath.startsWith("/") ? nextPath : "/dashboard";
      window.location.assign(target);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    }
  }

  async function onDemo() {
    setDemoPending(true);
    setError(null);
    try {
      await continueWithDemo();
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo workspace unavailable.");
    } finally {
      setDemoPending(false);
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
        {demoEnabled ? (
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            size="lg"
            onClick={onDemo}
            disabled={demoPending}
          >
            {demoPending ? "Opening demo…" : "Continue with demo workspace"}
          </Button>
        ) : null}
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
          <p
            className="rounded-xl border border-status-quarantined/20 bg-status-quarantined-bg px-3 py-2 text-sm text-status-quarantined"
            role="alert"
          >
            {displayError}
          </p>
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
