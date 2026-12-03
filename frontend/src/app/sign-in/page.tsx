import { Suspense } from "react";
import { SignInForm } from "@/components/auth/sign-in-form";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center px-6 py-16">
      <div className="mx-auto grid w-full max-w-5xl gap-10 lg:grid-cols-2 lg:items-center">
        <div className="hidden lg:block">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Trusted checks
          </p>
          <h2 className="mt-4 font-display text-4xl tracking-tight text-ink">
            Prefer refusal over a silent wrong value.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
            Email sign-up sends a confirmation link before you can reach the product.
            Google sign-in is already verified.
          </p>
        </div>
        <Suspense fallback={<div className="text-sm text-ink-muted">Loading…</div>}>
          <SignInForm />
        </Suspense>
      </div>
    </div>
  );
}
