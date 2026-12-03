import type { AuthService, UserProfile } from "@understudy/domain";
import { DEMO_USER } from "@understudy/domain";

const SESSION_KEY = "understudy.auth.session";

function readSession(): UserProfile | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

function writeSession(user: UserProfile | null) {
  if (typeof window === "undefined") return;
  if (!user) {
    window.localStorage.removeItem(SESSION_KEY);
    return;
  }
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function delay(ms = 350) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Local demo adapter kept for evaluator bypass when NEXT_PUBLIC_ENABLE_DEMO_AUTH=true. */
export const demoAuthService: AuthService = {
  async getSession() {
    await delay(80);
    return readSession();
  },

  async signIn(email, password) {
    void password;
    await delay();
    const existing = readSession();
    const user: UserProfile = {
      id: existing?.id ?? `user_${crypto.randomUUID().slice(0, 8)}`,
      email: email.trim().toLowerCase(),
      name: existing?.name ?? email.split("@")[0] ?? "User",
      isDemo: false,
      onboarded: existing?.onboarded ?? true,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    writeSession(user);
    return user;
  },

  async signUp(name, email, password) {
    void password;
    await delay();
    const user: UserProfile = {
      id: `user_${crypto.randomUUID().slice(0, 8)}`,
      email: email.trim().toLowerCase(),
      name: name.trim() || "User",
      isDemo: false,
      onboarded: false,
      createdAt: new Date().toISOString(),
    };
    writeSession(user);
    return user;
  },

  async signOut() {
    await delay(120);
    writeSession(null);
  },

  async signInWithGoogle() {
    throw new Error("Google OAuth is only available with the Express API auth service.");
  },

  async requestPasswordReset() {
    throw new Error("Password reset is only available with the Express API auth service.");
  },

  async updatePassword() {
    throw new Error("Password update is only available with the Express API auth service.");
  },

  async resendVerification() {
    await delay(120);
  },

  async verifyEmail() {
    throw new Error("Email verification is only available with the Express API auth service.");
  },

  async continueWithDemo() {
    await delay(200);
    const user: UserProfile = { ...DEMO_USER, onboarded: true };
    writeSession(user);
    return user;
  },
};
