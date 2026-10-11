import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listSchedules } from "@/features/jadwal/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the query `listSchedules` builds, not any result.
 *
 * PostgREST quietly accepts filters it then ignores, so the assertions keep
 * every filter on a first-level column and document the embeds the row mapping
 * depends on.
 */
interface Captured {
  select: string;
  filters: Record<string, unknown>;
  orders: string[];
}

function stubQuery() {
  const captured: Captured = { select: "", filters: {}, orders: [] };
  const record = (column: string, value: unknown) => {
    captured.filters[column] = value;
    return builder;
  };

  const builder = {
    select: (value: string) => {
      captured.select = value;
      return builder;
    },
    order: (column: string) => {
      captured.orders.push(column);
      return builder;
    },
    eq: record,
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: [], error: null })),
  };

  vi.spyOn(supabase, "from").mockReturnValue(builder as never);
  return captured;
}

describe("listSchedules query building", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("orders by day then start time for the weekly grid", async () => {
    const captured = stubQuery();

    await listSchedules({});

    expect(captured.orders).toEqual(["day_of_week", "start_time"]);
  });

  it("filters by day_of_week, a real column", async () => {
    const captured = stubQuery();

    await listSchedules({ dayOfWeek: 1 });

    expect(captured.filters.day_of_week).toBe(1);
  });

  it("filters by unit_id, a real column", async () => {
    const captured = stubQuery();

    await listSchedules({ unitId: "unit-uuid-1" });

    expect(captured.filters.unit_id).toBe("unit-uuid-1");
  });

  it("filters by teacher_id, a real column", async () => {
    const captured = stubQuery();

    await listSchedules({ teacherId: "teacher-uuid-1" });

    expect(captured.filters.teacher_id).toBe("teacher-uuid-1");
  });

  it("selects the embedded relations the row mapping depends on", async () => {
    const captured = stubQuery();

    await listSchedules({});

    expect(captured.select).toContain("units ( id, code, name )");
    expect(captured.select).toContain("classes ( id, name )");
    expect(captured.select).toContain("halaqah ( id, name )");
    expect(captured.select).toContain("teachers ( id, full_name )");
    expect(captured.select).toContain("academic_years ( id, name )");
  });
});
