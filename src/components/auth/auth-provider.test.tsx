import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Session } from "@supabase/supabase-js";

import { AuthProvider } from "@/components/auth/auth-provider";
import { RoleGuard } from "@/components/auth/role-guard";
import { useAuth } from "@/hooks/use-auth";

type AuthListener = (event: string, session: unknown) => void;

const tool = vi.hoisted(() => {
  const listeners = new Set<(event: string, session: unknown) => void>();
  const roleQueries: Array<{
    userId: string;
    resolve: (value: { data: Array<{ role: string }> }) => void;
  }> = [];
  const inactiveUsers = new Set<string>();
  const getSession = vi.fn();
  const signOut = vi.fn().mockResolvedValue({ error: null });

  return {
    listeners,
    roleQueries,
    inactiveUsers,
    getSession,
    signOut,
    reset() {
      listeners.clear();
      roleQueries.length = 0;
      inactiveUsers.clear();
      getSession.mockReset();
      signOut.mockReset().mockResolvedValue({ error: null });
    },
    emit(event: string, session: unknown) {
      for (const listener of [...listeners]) listener(event, session);
    },
    resolveRoles(userId: string, names: string[]) {
      const index = roleQueries.findIndex((query) => query.userId === userId);
      if (index === -1) throw new Error(`no pending user_roles query for ${userId}`);
      const [query] = roleQueries.splice(index, 1);
      query.resolve({ data: names.map((role) => ({ role })) });
    },
  };
});

vi.mock("@/lib/supabase-env", () => ({
  supabaseReady: true,
}));

vi.mock("@/lib/supabase", () => ({
  supabaseReady: true,
  supabase: {
    auth: {
      getSession: tool.getSession,
      signOut: tool.signOut,
      onAuthStateChange(listener: AuthListener) {
        tool.listeners.add(listener);
        return {
          data: { subscription: { unsubscribe: () => tool.listeners.delete(listener) } },
        };
      },
    },
    from(table: string) {
      return {
        select() {
          return {
            eq(column: string, userId: string) {
              if (table === "user_roles" && column === "user_id") {
                return new Promise<{ data: Array<{ role: string }> }>((resolve) => {
                  tool.roleQueries.push({ userId, resolve });
                });
              }
              // Activation lookup: the provider asks for the signed-in user's
              // own row before granting any role.
              if (table === "profiles" && column === "id") {
                return Promise.resolve({
                  data: [{ is_active: !tool.inactiveUsers.has(userId) }],
                });
              }
              return Promise.reject(new Error(`unexpected query: ${table}.${column}`));
            },
          };
        },
      };
    },
  },
}));

const signedIn = (id: string) => ({ user: { id } }) as unknown as Session;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function renderAdmin() {
  return render(
    <MemoryRouter initialEntries={["/admin"]}>
      <AuthProvider>
        <Routes>
          <Route element={<RoleGuard allow={["admin"]} />}>
            <Route path="/admin" element={<p>Area Admin</p>} />
          </Route>
          <Route path="/login" element={<p>Halaman Login</p>} />
          <Route path="/" element={<p>Beranda Publik</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

/** Minimal consumer so provider state can be asserted without the router. */
function Probe() {
  const { session, roles, loading } = useAuth();
  return (
    <p>{`${loading ? "Memuat" : "Siap"}|${session?.user.id ?? "anon"}|${roles.join(",") || "-"}`}</p>
  );
}

describe("AuthProvider", () => {
  beforeEach(() => {
    tool.reset();
  });

  it("keeps the guard waiting (no login detour) until session and roles settle", async () => {
    const gate = deferred<{ data: { session: Session | null } }>();
    tool.getSession.mockReturnValue(gate.promise);

    renderAdmin();
    // While the stored session is still being read the guard must wait — an
    // early `loading: false` bounces a signed-in visitor to /login mid-load.
    expect(screen.getByText("Memuat…")).toBeInTheDocument();
    expect(screen.queryByText("Halaman Login")).not.toBeInTheDocument();

    await act(async () => {
      gate.resolve({ data: { session: signedIn("u1") } });
    });
    // Session known; the role lookup still has to resolve before anything renders.
    expect(screen.getByText("Memuat…")).toBeInTheDocument();
    expect(screen.queryByText("Halaman Login")).not.toBeInTheDocument();
    expect(tool.roleQueries).toHaveLength(1);

    await act(async () => {
      tool.resolveRoles("u1", ["admin"]);
    });
    expect(screen.getByText("Area Admin")).toBeInTheDocument();
  });

  it("keeps the admin area mounted when supabase-js reports a token refresh", async () => {
    tool.getSession.mockResolvedValue({ data: { session: signedIn("u1") } });
    renderAdmin();

    await act(async () => {});
    await act(async () => {
      tool.resolveRoles("u1", ["admin"]);
    });
    expect(screen.getByText("Area Admin")).toBeInTheDocument();

    // TOKEN_REFRESHED fires on every auto-refresh (~hourly), on tab refocus and
    // for cross-tab broadcasts. It must not blank the guard — a previous version
    // set loading=true here and nothing ever cleared it ("Memuat…" until reload).
    await act(async () => {
      tool.emit("TOKEN_REFRESHED", signedIn("u1"));
    });

    expect(screen.getByText("Area Admin")).toBeInTheDocument();
    expect(screen.queryByText("Memuat…")).not.toBeInTheDocument();
    // Same user id: roles are already known, so no refetch either.
    expect(tool.roleQueries).toHaveLength(0);
  });

  it("shows the settling state while a fresh sign-in's roles load", async () => {
    tool.getSession.mockResolvedValue({ data: { session: null } });
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await act(async () => {});
    expect(screen.getByText("Siap|anon|-")).toBeInTheDocument();

    await act(async () => {
      tool.emit("SIGNED_IN", signedIn("u2"));
    });
    // Roles for u2 are pending: still settling, not "unauthorized".
    expect(screen.getByText("Memuat|u2|-")).toBeInTheDocument();

    await act(async () => {
      tool.resolveRoles("u2", ["admin"]);
    });
    expect(screen.getByText("Siap|u2|admin")).toBeInTheDocument();
  });

  it("clears the session on sign-out", async () => {
    tool.getSession.mockResolvedValue({ data: { session: signedIn("u1") } });
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await act(async () => {});
    await act(async () => {
      tool.resolveRoles("u1", ["admin"]);
    });
    expect(screen.getByText("Siap|u1|admin")).toBeInTheDocument();

    await act(async () => {
      tool.emit("SIGNED_OUT", null);
    });
    expect(screen.getByText("Siap|anon|-")).toBeInTheDocument();
  });

  it("grants no roles and signs out an account whose profile is deactivated", async () => {
    tool.inactiveUsers.add("u3");
    tool.getSession.mockResolvedValue({ data: { session: signedIn("u3") } });
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await act(async () => {});
    await act(async () => {
      tool.resolveRoles("u3", ["admin"]);
    });

    // is_active=false removes every role client-side (the SQL helpers already
    // refuse server-side) and closes the session instead of leaving a
    // role-less shell signed in.
    expect(screen.getByText("Siap|u3|-")).toBeInTheDocument();
    expect(tool.signOut).toHaveBeenCalled();
  });
});
