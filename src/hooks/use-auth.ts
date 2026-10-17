import { createContext, useContext } from "react";
import type { Session, User } from "@supabase/supabase-js";

import type { Role } from "@/types/common";

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** Roles from the `user_roles` table — never read from user metadata. */
  roles: Role[];
  /** True until the session read (and, for a signed-in user, the role lookup) has settled. */
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  hasRole: (role: Role) => boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

/** Access auth state. Throws when used outside <AuthProvider>. */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  }
  return context;
}
