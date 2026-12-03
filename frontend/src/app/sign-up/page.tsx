import { SignUpForm } from "@/components/auth/sign-up-form";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center px-6 py-16">
      <div className="mx-auto grid w-full max-w-5xl gap-10 lg:grid-cols-2 lg:items-center">
        <div className="hidden lg:block">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Teach once
          </p>
          <h2 className="mt-4 font-display text-4xl tracking-tight text-ink">
            Record a lookup. Defend every later run.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
            Understudy learns your recurring portal check, then quarantines anything that
            violates the contract you taught it.
          </p>
        </div>
        <SignUpForm />
      </div>
    </div>
  );
}
