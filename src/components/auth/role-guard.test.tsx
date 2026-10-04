import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RoleGuard } from "@/components/auth/role-guard";
import type { Role } from "@/types/common";

const useAuthMock = vi.fn();

vi.mock("@/hooks/use-auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/use-auth")>();
  return { ...actual, useAuth: () => useAuthMock() };
});

function renderGuard(allow: Role[], initialPath = "/admin") {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<RoleGuard allow={allow} />}>
          <Route path="/admin" element={<p>Area Admin</p>} />
        </Route>
        <Route path="/login" element={<p>Halaman Login</p>} />
        <Route path="/" element={<p>Beranda Publik</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("RoleGuard", () => {
  beforeEach(() => {
    useAuthMock.mockReset();
  });

  it("shows a loading state while auth is still resolving", () => {
    useAuthMock.mockReturnValue({ session: null, roles: [], loading: true });
    renderGuard(["admin"]);

    // Must not redirect to /login before we know whether a session exists.
    expect(screen.getByRole("status")).toHaveTextContent("Memuat");
    expect(screen.queryByText("Halaman Login")).not.toBeInTheDocument();
  });

  it("sends an unauthenticated visitor to the login page", () => {
    useAuthMock.mockReturnValue({ session: null, roles: [], loading: false });
    renderGuard(["admin"]);

    expect(screen.getByText("Halaman Login")).toBeInTheDocument();
    expect(screen.queryByText("Area Admin")).not.toBeInTheDocument();
  });

  it("blocks a signed-in user whose role is not allowed", () => {
    useAuthMock.mockReturnValue({
      session: { user: { id: "u1" } },
      roles: ["wali_santri"],
      loading: false,
    });
    renderGuard(["admin"]);

    expect(screen.getByText("Beranda Publik")).toBeInTheDocument();
    expect(screen.queryByText("Area Admin")).not.toBeInTheDocument();
  });

  it("blocks a signed-in user with no roles at all", () => {
    useAuthMock.mockReturnValue({ session: { user: { id: "u1" } }, roles: [], loading: false });
    renderGuard(["admin"]);

    expect(screen.getByText("Beranda Publik")).toBeInTheDocument();
  });

  it("renders the route for an allowed role", () => {
    useAuthMock.mockReturnValue({
      session: { user: { id: "u1" } },
      roles: ["admin"],
      loading: false,
    });
    renderGuard(["admin"]);

    expect(screen.getByText("Area Admin")).toBeInTheDocument();
  });

  it("admits a user holding one of several allowed roles", () => {
    useAuthMock.mockReturnValue({
      session: { user: { id: "u1" } },
      roles: ["ustadz", "admin"],
      loading: false,
    });
    renderGuard(["admin", "ustadz"]);

    expect(screen.getByText("Area Admin")).toBeInTheDocument();
  });
});
