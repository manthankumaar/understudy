"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { UserProfile } from "@understudy/domain";
import { httpAuthService } from "@/lib/auth/http-auth-service";

type SignUpResult = UserProfile | { needsEmailConfirmation: true; email: string };

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  profileReady: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (name: string, email: string, password: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  signInWithGoogle: (redirectTo?: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  verifyEmail: (token: string) => Promise<UserProfile>;
  refresh: () => Promise<void>;
  setOnboarded: (value: boolean) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileReady, setProfileReady] = useState(false);

  const refresh = useCallback(async () => {
    const session = await httpAuthService.getSession();
    setUser(session);
    setProfileReady(true);
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const session = await httpAuthService.getSession();
        if (!cancelled) {
          setUser(session);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setProfileReady(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      profileReady,
      refresh,
      setOnboarded(value) {
        setUser((prev) => (prev ? { ...prev, onboarded: value } : prev));
      },
      async signIn(email, password) {
        const next = await httpAuthService.signIn(email, password);
        setUser(next);
        setLoading(false);
        setProfileReady(true);
        return next;
      },
      async signUp(name, email, password) {
        const next = await httpAuthService.signUp(name, email, password);
        if ("needsEmailConfirmation" in next) return next;
        setUser(next);
        setLoading(false);
        setProfileReady(true);
        return next;
      },
      async signOut() {
        await httpAuthService.signOut();
        setUser(null);
        setProfileReady(true);
      },
      async signInWithGoogle(redirectTo) {
        await httpAuthService.signInWithGoogle(redirectTo);
      },
      async requestPasswordReset(email) {
        await httpAuthService.requestPasswordReset(email);
      },
      async updatePassword(password) {
        await httpAuthService.updatePassword(password);
      },
      async resendVerification(email) {
        await httpAuthService.resendVerification(email);
      },
      async verifyEmail(token) {
        const next = await httpAuthService.verifyEmail(token);
        setUser(next);
        setLoading(false);
        setProfileReady(true);
        return next;
      },
    }),
    [user, loading, profileReady, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
