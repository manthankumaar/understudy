import { apiFetch } from "@/lib/api/client";

export async function completeOnboarding(): Promise<void> {
  await apiFetch("/onboarding/complete", { method: "POST", body: "{}" });
}
