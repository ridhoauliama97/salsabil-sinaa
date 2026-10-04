import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listStudents } from "@/features/santri/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the query `listStudents` builds, not any result.
 *
 * The bug that motivated them: `.eq("classes.units.code", unit)` is accepted by
 * supabase-js and by PostgREST, but PostgREST ignores a filter on a doubly-nested
 * embed, so the unit filter returned every row with no error. A browser test
 * caught it; a type test never could. Filtering `class_id in (...)` is what
 * actually constrains the result.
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

describe("listStudents query building", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("filters by class_id, never by a nested embed column", async () => {
    const captured = stubQuery();

    await listStudents({ classIds: ["class-a", "class-b"] });

    expect(captured.filters.class_id).toEqual(["class-a", "class-b"]);
    // The silent-no-op trap must not come back.
    expect(captured.filters["classes.units.code"]).toBeUndefined();
  });

  it("returns nothing when the selected unit has no classes", async () => {
    const from = vi.spyOn(supabase, "from");

    const result = await listStudents({ classIds: [] });

    expect(result).toEqual({ rows: [], total: 0 });
    // Short-circuited before hitting the network: `.in("col", [])` is invalid.
    expect(from).not.toHaveBeenCalled();
  });

  it("adds the halaqah embed only when that filter is active", async () => {
    const withFilter = stubQuery();
    await listStudents({ halaqahId: "halaqah-1" });
    expect(withFilter.select).toContain("halaqah_members!inner");

    vi.restoreAllMocks();
    const without = stubQuery();
    await listStudents({});
    expect(without.select).not.toContain("halaqah_members");
  });

  it("searches name, nickname and NIS with ilike", async () => {
    const captured = stubQuery();

    await listStudents({ search: " zahra " });

    expect(captured.filters.or).toBe(
      "full_name.ilike.%zahra%,nickname.ilike.%zahra%,nis.ilike.%zahra%",
    );
  });

  it("requests only the requested page window", async () => {
    const captured = stubQuery();

    await listStudents({ page: 3, pageSize: 10 });

    expect(captured.range).toEqual({ from: 20, to: 29 });
  });

  it("clamps pageSize to 100 so one request cannot pull the whole table", async () => {
    const captured = stubQuery();

    await listStudents({ page: 1, pageSize: 5000 });

    expect(captured.range).toEqual({ from: 0, to: 99 });
  });

  it("treats a page below 1 as the first page", async () => {
    const captured = stubQuery();

    await listStudents({ page: 0, pageSize: 10 });

    expect(captured.range).toEqual({ from: 0, to: 9 });
  });
});
