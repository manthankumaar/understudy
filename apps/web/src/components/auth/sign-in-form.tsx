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

const schema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
});

type FormValues = z.infer<typeof schema>;

export function SignInForm() {
  const { signIn, continueWithDemo, user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [demoPending, setDemoPending] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  useEffect(() => {
    if (params.get("demo") === "1") {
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
  }, [params, continueWithDemo, router]);

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      await signIn(values.email, values.password);
      router.push("/dashboard");
    } catch {
      setError("Could not sign in. Try again or use the demo workspace.");
    }
  }

  async function onDemo() {
    setDemoPending(true);
    setError(null);
    try {
      await continueWithDemo();
      router.push("/dashboard");
    } catch {
      setError("Demo workspace unavailable. Please retry.");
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
        Sign in to review checks, quarantines, and run history.
      </p>

      <Button
        type="button"
        variant="secondary"
        className="mt-8 w-full"
        size="lg"
        onClick={onDemo}
        disabled={demoPending}
      >
        {demoPending ? "Opening demo…" : "Continue with demo workspace"}
      </Button>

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
            <span className="text-xs text-ink-subtle">Forgot password (demo)</span>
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
        {error ? (
          <p className="rounded-xl border border-status-quarantined/20 bg-status-quarantined-bg px-3 py-2 text-sm text-status-quarantined" role="alert">
            {error}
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
