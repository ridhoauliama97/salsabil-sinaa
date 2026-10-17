import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { diffRoles, listUsers } from "@/features/pengguna/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the query `listUsers` builds.
 *
 * Two traps live here: an `or=()` term with a comma/parenthesis (PGRST100),
 * and a filter on the to-many `user_roles` embed — which only restricts parent
 * rows with `!inner` (the silent no-op from AGENTS.md).
 */
interface Captured {
  select: string;
  filters: Record<string, unknown>;
  range: { from: number; to: number } | null;
}

function stubQuery() {
  const captured: Captured = { select: "", filters: {}, range: null };
  const record = (column: string, value: unknown) => {
    captured.filters[column] = value;
    return builder;
  };

  const builder = {
    select: (value: string) => {
      captured.select = value;
      return builder;
    },
    order: () => builder,
    range: (from: number, to: number) => {
      captured.range = { from, to };
      return builder;
    },
    or: (value: string) => {
      captured.filters.or = value;
      return builder;
    },
    eq: record,
    in: record,
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: [], count: 0, error: null })),
  };

  vi.spyOn(supabase, "from").mockReturnValue(builder as never);
  return captured;
}

describe("listUsers query building", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("leaves the roles embed without !inner when no role filter is active", async () => {
    const captured = stubQuery();

    await listUsers({ role: "all" });

    expect(captured.select).toContain("user_roles ( role )");
    expect(captured.select).not.toContain("!inner");
    expect(captured.filters["user_roles.role"]).toBeUndefined();
  });

  it("filters by role through an inner embed", async () => {
    const captured = stubQuery();

    await listUsers({ role: "admin" });

    expect(captured.select).toContain("user_roles!inner ( role )");
    expect(captured.filters["user_roles.role"]).toBe("admin");
  });

  it("searches name, email and phone with ilike, blanking logic-tree characters", async () => {
    const captured = stubQuery();

    await listUsers({ search: "budi, (admin)" });

    expect(captured.filters.or).toBe(
      "full_name.ilike.%budi admin%,email.ilike.%budi admin%,phone.ilike.%budi admin%",
    );
  });

  it("filters the activation flag", async () => {
    const captured = stubQuery();

    await listUsers({ status: "inactive" });

    expect(captured.filters.is_active).toBe(false);
  });

  it("returns the raw roles of each profile", async () => {
    const builder = {
      select: () => builder,
      order: () => builder,
      range: () => builder,
      or: () => builder,
      eq: () => builder,
      in: () => builder,
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve(
          resolve({
            data: [
              {
                id: "u1",
                full_name: "Admin",
                email: "admin@salsabil.id",
                phone: null,
                is_active: true,
                created_at: "2026-01-01T00:00:00Z",
                user_roles: [{ role: "admin" }, { role: "ustadz" }],
              },
            ],
            count: 1,
            error: null,
          }),
        ),
    };
    vi.spyOn(supabase, "from").mockReturnValue(builder as never);

    const result = await listUsers({});

    expect(result.rows[0]?.roles).toEqual(["admin", "ustadz"]);
  });
});

describe("diffRoles", () => {
  it("splits added and removed roles", () => {
    expect(diffRoles(["admin", "ustadz"], ["ustadz", "wali_santri"])).toEqual({
      add: ["wali_santri"],
      remove: ["admin"],
    });
  });

  it("is empty when nothing changed", () => {
    expect(diffRoles(["admin"], ["admin"])).toEqual({ add: [], remove: [] });
  });
});
