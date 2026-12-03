import { Suspense } from "react";
import { VerifyEmailView } from "@/components/auth/verify-email-view";

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen items-center px-6 py-16">
      <Suspense fallback={<div className="text-sm text-ink-muted">Confirming…</div>}>
        <VerifyEmailView />
      </Suspense>
    </div>
  );
}
