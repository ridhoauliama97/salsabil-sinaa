import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Session } from "@supabase/supabase-js";

import Login from "@/pages/login";

const useAuthMock = vi.fn();

vi.mock("@/hooks/use-auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/use-auth")>();
  return { ...actual, useAuth: () => useAuthMock() };
});

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<p>Dashboard</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Login page", () => {
  beforeEach(() => {
    useAuthMock.mockReset();
  });

  it("shows a settling state while auth resolves", () => {
    useAuthMock.mockReturnValue({
      session: null,
      loading: true,
      signIn: vi.fn(),
    });
    renderLogin();

    expect(screen.getByRole("status")).toHaveTextContent("Memuat");
    expect(screen.queryByPlaceholderText("nama@email.com")).not.toBeInTheDocument();
  });

  it("skips the form and continues to the dashboard when already signed in", () => {
    useAuthMock.mockReturnValue({
      session: { user: { id: "u1" } } as unknown as Session,
      loading: false,
      signIn: vi.fn(),
    });
    renderLogin();

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("nama@email.com")).not.toBeInTheDocument();
  });

  it("still shows the form for an unauthenticated visitor", () => {
    useAuthMock.mockReturnValue({
      session: null,
      loading: false,
      signIn: vi.fn(),
    });
    renderLogin();

    expect(screen.getByPlaceholderText("nama@email.com")).toBeInTheDocument();
  });
});
