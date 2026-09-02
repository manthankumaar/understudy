"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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
  name: z.string().min(1, "Name is required"),
  email: z.email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters"),
});

type FormValues = z.infer<typeof schema>;

export function SignUpForm() {
  const { signUp, continueWithDemo, user, loading, demoEnabled } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "" },
  });

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      const result = await signUp(values.name, values.email, values.password);
      if ("needsEmailConfirmation" in result) {
        router.push(`/check-email?email=${encodeURIComponent(result.email)}`);
        return;
      }
      window.location.assign("/dashboard"); // eslint-disable-line @next/next/no-location-assign-relative-destination -- auth cookie handoff
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <Link href="/" className="font-display text-2xl text-ink">
        {APP_NAME}
      </Link>
      <h1 className="mt-8 font-display text-3xl tracking-tight text-ink">
        Start teaching your browser
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        Create an account with email or continue with Google.
      </p>

      <div className="mt-8 space-y-3">
        <GoogleButton next="/dashboard" label="Continue with Google" />
        {demoEnabled ? (
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            size="lg"
            onClick={async () => {
              await continueWithDemo();
              router.push("/dashboard");
            }}
          >
            Continue with demo workspace
          </Button>
        ) : null}
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-ink-subtle">
        <span className="h-px flex-1 bg-border" />
        or create an account
        <span className="h-px flex-1 bg-border" />
      </div>

      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" autoComplete="name" {...form.register("name")} />
          {form.formState.errors.name ? (
            <p className="text-xs text-status-quarantined">
              {form.formState.errors.name.message}
            </p>
          ) : null}
        </div>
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
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            {...form.register("password")}
          />
          {form.formState.errors.password ? (
            <p className="text-xs text-status-quarantined">
              {form.formState.errors.password.message}
            </p>
          ) : null}
        </div>
        {error ? (
          <p
            className="rounded-xl border border-status-quarantined/20 bg-status-quarantined-bg px-3 py-2 text-sm text-status-quarantined"
            role="alert"
          >
            {error}
          </p>
        ) : null}
        <Button type="submit" className="w-full" size="lg" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Creating…" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
