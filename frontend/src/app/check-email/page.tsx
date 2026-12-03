import { Suspense } from "react";
import { CheckEmailCard } from "@/components/auth/check-email-card";

export default async function CheckEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;

  return (
    <div className="flex min-h-screen items-center px-6 py-16">
      <Suspense fallback={<div className="text-sm text-ink-muted">Loading…</div>}>
        <CheckEmailCard email={email} />
      </Suspense>
    </div>
  );
}
