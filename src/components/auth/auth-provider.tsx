import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";

import { AuthContext, type AuthContextValue } from "@/hooks/use-auth";
import { supabase, supabaseReady } from "@/lib/supabase";
import type { Role } from "@/types/common";

/**
 * Supabase Auth + role resolution (SPEC §4).
 *
 * Roles come from the `user_roles` table via the RLS-protected select, so a
 * user can hold several roles and revoking one takes effect on reload. They are
 * deliberately not read from `user_metadata`, which the client can tamper with.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  // Start as "not loading" when Supabase is absent, so the public site renders.
  const [loading, setLoading] = useState(supabaseReady);

  useEffect(() => {
    if (!supabaseReady) return;

    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (!data.session) setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      // A session arriving means the roles lookup below is about to run: keep
      // loading true in this same state batch, otherwise RoleGuard renders
      // once with `roles: []` and bounces the fresh sign-in to "/".
      if (next) {
        setLoading(true);
      } else {
        setRoles([]);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  // Fetch roles whenever the signed-in user changes.
  useEffect(() => {
    const userId = session?.user.id;
    if (!userId) {
      setRoles([]);
      setLoading(false);
      return;
    }

    // Role lookup is pending: keep `loading` true so RoleGuard waits instead of
    // treating `roles: []` as "unauthorized" and bouncing a fresh login back
    // to the landing page (the redirect-to-/ bug).
    setLoading(true);

    let active = true;
    void supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .then(({ data }) => {
        if (!active) return;
        setRoles(((data ?? []) as { role: Role }[]).map((row) => row.role));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [session?.user.id]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const user: User | null = session?.user ?? null;
    return {
      session,
      user,
      roles,
      loading,
      signIn,
      signOut,
      hasRole: (role: Role) => roles.includes(role),
    };
  }, [session, roles, loading, signIn, signOut]);

  return <AuthContext value={value}>{children}</AuthContext>;
}
