import { createClient } from "@/lib/supabase/client";

/** Mark the current user as finished with first-run onboarding. */
export async function completeOnboarding(): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        email: user.email ?? null,
        onboarded: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

  if (error) throw new Error(error.message);
}
