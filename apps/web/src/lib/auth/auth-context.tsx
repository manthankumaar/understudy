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
import { demoAuthService } from "@/lib/auth/demo-auth-service";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (name: string, email: string, password: string) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  continueWithDemo: () => Promise<UserProfile>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const session = await demoAuthService.getSession();
    setUser(session);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const session = await demoAuthService.getSession();
        if (!cancelled) setUser(session);
      } finally {
        if (!cancelled) setLoading(false);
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
      refresh,
      async signIn(email, password) {
        const next = await demoAuthService.signIn(email, password);
        setUser(next);
        return next;
      },
      async signUp(name, email, password) {
        const next = await demoAuthService.signUp(name, email, password);
        setUser(next);
        return next;
      },
      async signOut() {
        await demoAuthService.signOut();
        setUser(null);
      },
      async continueWithDemo() {
        const next = await demoAuthService.continueWithDemo();
        setUser(next);
        return next;
      },
    }),
    [user, loading, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
