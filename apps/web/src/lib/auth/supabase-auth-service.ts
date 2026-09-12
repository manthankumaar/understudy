import type { AuthService, UserProfile } from "@understudy/domain";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { loadUserProfile } from "@/lib/auth/load-profile";

function siteOrigin() {
  if (typeof window !== "undefined") return window.location.origin;
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

function profileFromAuthUser(user: User): UserProfile {
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    email: user.email ?? "",
    name:
      (typeof meta.full_name === "string" && meta.full_name) ||
      (typeof meta.name === "string" && meta.name) ||
      user.email?.split("@")[0] ||
      "User",
    avatarUrl: typeof meta.avatar_url === "string" ? meta.avatar_url : undefined,
    isDemo: false,
    onboarded: false,
    createdAt: user.created_at,
  };
}

/** Never block auth UX on a slow/hung profiles query. */
function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}

/**
 * SupabaseAuthService — production AuthService adapter.
 * Sign-in/sign-up return immediately from the auth user; profile enrichment is best-effort.
 */
export const supabaseAuthService: AuthService = {
  async getSession() {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) return null;

    const fallback = profileFromAuthUser(session.user);
    return withTimeout(loadUserProfile(session.user), 1500, fallback);
  },

  async signIn(email, password) {
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error("Sign in failed.");

    const quick = profileFromAuthUser(data.user);
    void loadUserProfile(data.user).catch(() => undefined);
    return quick;
  },

  async signUp(name, email, password) {
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: `${siteOrigin()}/auth/confirm`,
      },
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error("Sign up failed.");

    if (!data.session) {
      return { needsEmailConfirmation: true, email: email.trim().toLowerCase() };
    }

    const quick = profileFromAuthUser(data.user);
    void loadUserProfile(data.user).catch(() => undefined);
    return quick;
  },

  async signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
  },

  async signInWithGoogle(redirectTo) {
    const supabase = createClient();
    const next = redirectTo ?? "/onboarding";
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}`,
        queryParams: {
          access_type: "offline",
          prompt: "select_account",
        },
      },
    });
    if (error) {
      const message = error.message.toLowerCase().includes("provider")
        ? "Google sign-in is not enabled yet. Add Google Client ID/Secret in Supabase Auth → Providers."
        : error.message;
      throw new Error(message);
    }
    if (data?.url && typeof window !== "undefined") {
      window.location.assign(data.url);
    }
  },

  async requestPasswordReset(email) {
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      {
        redirectTo: `${siteOrigin()}/auth/confirm?next=/reset-password`,
      },
    );
    if (error) throw new Error(error.message);
  },

  async updatePassword(password) {
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(error.message);
  },

  async continueWithDemo() {
    throw new Error("Demo workspace is disabled. Sign in with email or Google.");
  },
};
