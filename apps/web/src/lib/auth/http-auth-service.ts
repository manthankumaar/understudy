import type { AuthService, UserProfile } from "@understudy/domain";
import { apiFetch } from "@/lib/api/client";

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
    const data = await apiFetch<{ user: UserProfile }>("/auth/sign-up", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    return data.user;
  },

  async signOut() {
    await apiFetch("/auth/sign-out", { method: "POST" });
  },

  async signInWithGoogle() {
    throw new Error(
      "Google sign-in is temporarily unavailable while auth runs on the Express API.",
    );
  },

  async requestPasswordReset() {
    await apiFetch("/auth/forgot-password", { method: "POST", body: "{}" });
  },

  async updatePassword() {
    await apiFetch("/auth/reset-password", { method: "POST", body: "{}" });
  },

  async continueWithDemo() {
    throw new Error("Demo workspace is disabled. Sign in with email.");
  },
};
