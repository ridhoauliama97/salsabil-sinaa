import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listHalaqah } from "@/features/halaqah/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the query `listHalaqah` builds, not any result.
 *
 * They mirror the other modules' tests: PostgREST quietly accepts filters it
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
    or: (value: string) => {
      captured.filters.or = value;
      return builder;
    },
    eq: record,
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: [], count: 0, error: null })),
  };

  vi.spyOn(supabase, "from").mockReturnValue(builder as never);
  return captured;
}

describe("listHalaqah query building", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("filters by unit_id, a real column", async () => {
    const captured = stubQuery();

    await listHalaqah({ unitId: "unit-uuid-1" });

    expect(captured.filters.unit_id).toBe("unit-uuid-1");
    expect(captured.filters["units.code"]).toBeUndefined();
  });

  it("filters by academic year", async () => {
    const captured = stubQuery();

    await listHalaqah({ academicYearId: "year-uuid-1" });

    expect(captured.filters.academic_year_id).toBe("year-uuid-1");
  });

  it("filters by is_active when the status is aktif", async () => {
    const captured = stubQuery();

    await listHalaqah({ status: "aktif" });

    expect(captured.filters.is_active).toBe(true);
  });

  it("filters by is_active=false when the status is nonaktif", async () => {
    const captured = stubQuery();

    await listHalaqah({ status: "nonaktif" });

    expect(captured.filters.is_active).toBe(false);
  });

  it("searches name and room with ilike", async () => {
    const captured = stubQuery();

    await listHalaqah({ search: " al-fath " });

    expect(captured.filters.or).toBe("name.ilike.%al-fath%,room.ilike.%al-fath%");
  });

  it("selects the embedded relations the row mapping depends on", async () => {
    const captured = stubQuery();

    await listHalaqah({});

    expect(captured.select).toContain("units ( id, code, name )");
    expect(captured.select).toContain("academic_years ( id, name )");
    expect(captured.select).toContain("teachers ( id, full_name )");
    expect(captured.select).toContain("halaqah_members ( count )");
  });

  it("requests only the requested page window", async () => {
    const captured = stubQuery();

    await listHalaqah({ page: 3, pageSize: 10 });

    expect(captured.range).toEqual({ from: 20, to: 29 });
  });

  it("clamps pageSize to 100 so one request cannot pull the whole table", async () => {
    const captured = stubQuery();

    await listHalaqah({ page: 1, pageSize: 5000 });

    expect(captured.range).toEqual({ from: 0, to: 99 });
  });
});
