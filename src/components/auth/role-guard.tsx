import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "@/hooks/use-auth";
import type { Role } from "@/types/common";

interface RoleGuardProps {
  /** Roles permitted to view the route. */
  allow: Role[];
  /** Where an unauthenticated visitor is sent. */
  redirectTo?: string;
}

/**
 * Protects a route subtree by role (SPEC §4).
 *
 * Renders a loading state while the session and roles resolve, so a refresh on a
 * protected page cannot flash the login screen before auth settles.
 */
export function RoleGuard({ allow, redirectTo = "/login" }: RoleGuardProps) {
  const { session, roles, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        className="grid min-h-screen place-items-center text-sm text-muted-foreground"
        role="status"
      >
        Memuat…
      </div>
    );
  }

  if (!session) {
    // Remember where they were heading so login can return them.
    return <Navigate to={redirectTo} replace state={{ from: location.pathname }} />;
  }

  if (!roles.some((role) => allow.includes(role))) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
