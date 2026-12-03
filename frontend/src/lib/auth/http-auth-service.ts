import type { AuthService, UserProfile } from "@understudy/domain";
import { apiFetch, API_PREFIX } from "@/lib/api/client";

export const httpAuthService: AuthService = {
  async getSession() {
    try {
      const data = await apiFetch<{ user: UserProfile }>("/auth/me");
      return data.user;
    } catch {
      return null;
    }
  },

  async signIn(email, password) {
    const data = await apiFetch<{ user: UserProfile }>("/auth/sign-in", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    return data.user;
  },

  async signUp(name, email, password) {
    const data = await apiFetch<{
      user?: UserProfile;
      needsEmailConfirmation?: boolean;
      email?: string;
    }>("/auth/sign-up", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    if (data.needsEmailConfirmation) {
      return { needsEmailConfirmation: true as const, email: data.email ?? email };
    }
    if (!data.user) {
      throw new Error("Could not create account.");
    }
    return data.user;
  },

  async signOut() {
    await apiFetch("/auth/sign-out", { method: "POST" });
  },

  async signInWithGoogle(redirectTo) {
    const next = redirectTo?.startsWith("/") ? redirectTo : "/dashboard";
    const url = new URL("/auth/google", API_PREFIX);
    url.searchParams.set("next", next);
    window.location.assign(url.toString());
  },

  async requestPasswordReset() {
    await apiFetch("/auth/forgot-password", { method: "POST", body: "{}" });
  },

  async updatePassword() {
    await apiFetch("/auth/reset-password", { method: "POST", body: "{}" });
  },

  async resendVerification(email) {
    await apiFetch("/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  async verifyEmail(token) {
    const data = await apiFetch<{ user: UserProfile }>("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
    return data.user;
  },

  async continueWithDemo() {
    throw new Error("Demo workspace is disabled. Sign in with email.");
  },
};
