import Link from "next/link";
import { APP_NAME } from "@understudy/shared";
import { Button } from "@/components/ui/button";

export default async function CheckEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;

  return (
    <div className="flex min-h-screen items-center px-6 py-16">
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
          . Open it to activate your account, then sign in.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/sign-in">Back to sign in</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/">Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
