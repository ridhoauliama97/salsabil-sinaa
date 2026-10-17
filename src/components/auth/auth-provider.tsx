import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { toast } from "sonner";

import { AuthContext, type AuthContextValue } from "@/hooks/use-auth";
import { supabase, supabaseReady } from "@/lib/supabase";
import type { Role } from "@/types/common";

/**
 * Supabase Auth + role resolution (SPEC §4).
 *
 * Roles come from the `user_roles` table via the RLS-protected select, so a
 * user can hold several roles and revoking one takes effect on reload. They are
 * deliberately not read from `user_metadata`, which the client can tamper with.
 *
 * `loading` is derived from "the stored session has been read" + "the roles for
 * this user id are known", never toggled by auth events: supabase-js emits
 * TOKEN_REFRESHED for every auto-refresh (~hourly, on tab refocus, and for
 * cross-tab broadcasts), and a flag flipped there had no event left to clear
 * it — RoleGuard froze on "Memuat…" until a manual reload.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  // False until the stored session has been read once; true up-front when
  // Supabase is absent, because then there is nothing to wait for.
  const [sessionRead, setSessionRead] = useState(!supabaseReady);
  const [roles, setRoles] = useState<Role[]>([]);
  // Whose roles `roles` holds. Only a user id change may gate the UI again.
  const [rolesUserId, setRolesUserId] = useState<string | null>(null);

  const userId = session?.user.id ?? null;
  // Settle = session read + (when signed in) roles resolved for this user. The
  // guard shows "Memuat…" through both, and a same-user token refresh changes
  // neither.
  const loading = supabaseReady && (!sessionRead || (userId !== null && rolesUserId !== userId));

  useEffect(() => {
    if (!supabaseReady) return;

    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setSessionRead(true);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, next) => {
      // A token refresh, cross-tab broadcast, sign-in or sign-out: the event
      // carries the authoritative session. Roles are only refetched when the
      // user id actually changes (see the effect below).
      setSessionRead(true);
      setSession(next);
      if (!next) {
        setRoles([]);
        setRolesUserId(null);
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  // Fetch roles (and the activation flag) whenever the signed-in user changes.
  useEffect(() => {
    if (!userId) {
      setRoles([]);
      setRolesUserId(null);
      return;
    }
    if (rolesUserId === userId) return; // Known already — a refresh is not a sign-in.

    let active = true;
    void Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId),
      supabase.from("profiles").select("is_active").eq("id", userId),
    ]).then(([rolesResult, profileResult]) => {
      if (!active) return;

      // Deactivation (Pengguna module) removes access client-side too: no
      // roles are granted and the session is closed with an explanation.
      const profiles = (profileResult.data ?? []) as { is_active: boolean }[];
      if (profiles[0]?.is_active === false) {
        toast.error("Akun Anda dinonaktifkan. Hubungi administrator sekolah.");
        setRoles([]);
        setRolesUserId(userId);
        void supabase.auth.signOut();
        return;
      }

      setRoles(((rolesResult.data ?? []) as { role: Role }[]).map((row) => row.role));
      setRolesUserId(userId);
    });

    return () => {
      active = false;
    };
  }, [userId, rolesUserId]);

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
