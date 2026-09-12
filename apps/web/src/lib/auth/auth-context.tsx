"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import type { UserProfile } from "@understudy/domain";
import { createClient } from "@/lib/supabase/client";
import { loadUserProfile } from "@/lib/auth/load-profile";
import { supabaseAuthService } from "@/lib/auth/supabase-auth-service";

type SignUpResult = UserProfile | { needsEmailConfirmation: true; email: string };

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  /** True after the first auth+profile resolution (avoids onboarding flash). */
  profileReady: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (name: string, email: string, password: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  signInWithGoogle: (redirectTo?: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  refresh: () => Promise<void>;
  setOnboarded: (value: boolean) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileReady, setProfileReady] = useState(false);

  const refresh = useCallback(async () => {
    const session = await supabaseAuthService.getSession();
    setUser(session);
    setProfileReady(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    const timeout = window.setTimeout(() => {
      if (!cancelled) {
        setLoading(false);
        setProfileReady(true);
      }
    }, 2500);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // IMPORTANT: defer async work. Awaiting inside this callback deadlocks
      // signInWithPassword (Supabase auth lock).
      window.setTimeout(() => {
        if (cancelled) return;

        if (event === "SIGNED_OUT" || !session?.user) {
          if (!cancelled) {
            setUser(null);
            setLoading(false);
            setProfileReady(true);
          }
          return;
        }

        setUser(profileFromAuthUser(session.user));
        setLoading(false);

        void loadUserProfile(session.user)
          .then((profile) => {
            if (!cancelled) {
              setUser(profile);
              setProfileReady(true);
            }
          })
          .catch(() => {
            if (!cancelled) setProfileReady(true);
          });
      }, 0);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      subscription.unsubscribe();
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
        setProfileReady(false);
        const next = await supabaseAuthService.signIn(email, password);
        setUser(next);
        setLoading(false);
        const {
          data: { user: authUser },
        } = await createClient().auth.getUser();
        if (authUser) {
          const profile = await loadUserProfile(authUser).catch(() => next);
          setUser(profile);
          setProfileReady(true);
          return profile;
        }
        setProfileReady(true);
        return next;
      },
      async signUp(name, email, password) {
        setProfileReady(false);
        const next = await supabaseAuthService.signUp(name, email, password);
        if ("needsEmailConfirmation" in next) {
          setProfileReady(true);
          return next;
        }
        setUser(next);
        setLoading(false);
        const {
          data: { user: authUser },
        } = await createClient().auth.getUser();
        if (authUser) {
          const profile = await loadUserProfile(authUser).catch(() => next);
          setUser(profile);
          setProfileReady(true);
          return profile;
        }
        setProfileReady(true);
        return next;
      },
      async signOut() {
        await supabaseAuthService.signOut();
        setUser(null);
        setProfileReady(true);
      },
      async signInWithGoogle(redirectTo) {
        await supabaseAuthService.signInWithGoogle(redirectTo);
      },
      async requestPasswordReset(email) {
        await supabaseAuthService.requestPasswordReset(email);
      },
      async updatePassword(password) {
        await supabaseAuthService.updatePassword(password);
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
