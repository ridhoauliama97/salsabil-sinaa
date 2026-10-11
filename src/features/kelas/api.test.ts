import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listClasses } from "@/features/kelas/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the query `listClasses` builds, not any result.
 *
 * They mirror the Santri module's tests: PostgREST quietly accepts filters it
 * then ignores, so the assertions here keep every filter on a first-level column
 * and document the embed select the row mapping depends on.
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
    ilike: record,
    eq: record,
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: [], count: 0, error: null })),
  };

  vi.spyOn(supabase, "from").mockReturnValue(builder as never);
  return captured;
}

describe("listClasses query building", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("filters by unit_id, a real column", async () => {
    const captured = stubQuery();

    await listClasses({ unitId: "unit-uuid-1" });

    expect(captured.filters.unit_id).toBe("unit-uuid-1");
    // The doubly-nested embed trap must not come back.
    expect(captured.filters["units.code"]).toBeUndefined();
  });

  it("filters by academic year", async () => {
    const captured = stubQuery();

    await listClasses({ academicYearId: "year-uuid-1" });

    expect(captured.filters.academic_year_id).toBe("year-uuid-1");
  });

  it("searches the class name only with ilike", async () => {
    const captured = stubQuery();

    await listClasses({ search: " kelas a " });

    expect(captured.filters.name).toBe("%kelas a%");
  });

  it("selects the embedded relations the row mapping depends on", async () => {
    const captured = stubQuery();

    await listClasses({});

    expect(captured.select).toContain("units ( id, code, name )");
    expect(captured.select).toContain("academic_years ( id, name )");
    expect(captured.select).toContain("teachers ( id, full_name )");
    expect(captured.select).toContain("students ( count )");
  });

  it("requests only the requested page window", async () => {
    const captured = stubQuery();

    await listClasses({ page: 2, pageSize: 10 });

    expect(captured.range).toEqual({ from: 10, to: 19 });
  });

  it("clamps pageSize to 100 so one request cannot pull the whole table", async () => {
    const captured = stubQuery();

    await listClasses({ page: 1, pageSize: 5000 });

    expect(captured.range).toEqual({ from: 0, to: 99 });
  });

  it("treats a page below 1 as the first page", async () => {
    const captured = stubQuery();

    await listClasses({ page: 0, pageSize: 10 });

    expect(captured.range).toEqual({ from: 0, to: 9 });
  });
});
