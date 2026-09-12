import type { User } from "@supabase/supabase-js";
import type { UserProfile } from "@understudy/domain";

type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  onboarded: boolean;
  created_at: string;
};

export function mapUserToProfile(
  user: User,
  profile?: ProfileRow | null,
): UserProfile {
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    email: profile?.email ?? user.email ?? "",
    name:
      profile?.full_name ??
      (typeof meta.full_name === "string" ? meta.full_name : null) ??
      (typeof meta.name === "string" ? meta.name : null) ??
      (user.email?.split("@")[0] ?? "User"),
    avatarUrl:
      profile?.avatar_url ??
      (typeof meta.avatar_url === "string" ? meta.avatar_url : undefined),
    isDemo: false,
    onboarded: profile?.onboarded ?? false,
    createdAt: profile?.created_at ?? user.created_at,
  };
}
