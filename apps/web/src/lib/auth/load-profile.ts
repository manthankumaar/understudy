import type { User } from "@supabase/supabase-js";
import type { UserProfile } from "@understudy/domain";
import { createClient } from "@/lib/supabase/client";
import { mapUserToProfile } from "@/lib/auth/map-user";

type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  onboarded: boolean;
  created_at: string;
};

function fallbackProfile(user: User): UserProfile {
  return mapUserToProfile(user, null);
}

/**
 * Load (or create) the app profile for a Supabase auth user.
 * Always resolves — never leave auth UX waiting on PostgREST.
 */
export async function loadUserProfile(user: User): Promise<UserProfile> {
  try {
    const supabase = createClient();

    const { data: existing, error: selectError } = await supabase
      .from("profiles")
      .select("id, email, full_name, avatar_url, onboarded, created_at")
      .eq("id", user.id)
      .maybeSingle();

    if (!selectError && existing) {
      return mapUserToProfile(user, existing as ProfileRow);
    }

    const meta = user.user_metadata ?? {};
    const insertPayload = {
      id: user.id,
      email: user.email ?? null,
      full_name:
        (typeof meta.full_name === "string" && meta.full_name) ||
        (typeof meta.name === "string" && meta.name) ||
        user.email?.split("@")[0] ||
        "User",
      avatar_url: typeof meta.avatar_url === "string" ? meta.avatar_url : null,
    };

    const { data: created, error: upsertError } = await supabase
      .from("profiles")
      .upsert(insertPayload, { onConflict: "id" })
      .select("id, email, full_name, avatar_url, onboarded, created_at")
      .maybeSingle();

    if (upsertError) return fallbackProfile(user);
    return mapUserToProfile(user, (created as ProfileRow | null) ?? null);
  } catch {
    return fallbackProfile(user);
  }
}
