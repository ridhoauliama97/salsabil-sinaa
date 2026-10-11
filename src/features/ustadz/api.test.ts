import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listTeachers } from "@/features/ustadz/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the query `listTeachers` builds, not any result.
 *
 * They mirror the Santri module's tests (`src/features/santri/api.test.ts`),
 * which were written after the silent `.eq("classes.units.code", …)` no-op bug.
 * The teachers table has no joins, so the risks here are the search string and
 * the pagination window.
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

describe("listTeachers query building", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("filters by is_active when the status is aktif", async () => {
    const captured = stubQuery();

    await listTeachers({ status: "aktif" });

    expect(captured.filters.is_active).toBe(true);
  });

  it("filters by is_active=false when the status is nonaktif", async () => {
    const captured = stubQuery();

    await listTeachers({ status: "nonaktif" });

    expect(captured.filters.is_active).toBe(false);
  });

  it("applies no status filter when 'all' is selected", async () => {
    const captured = stubQuery();

    await listTeachers({ status: "all" });

    expect(captured.filters.is_active).toBeUndefined();
  });

  it("searches name, phone and title with ilike", async () => {
    const captured = stubQuery();

    await listTeachers({ search: " abdul " });

    expect(captured.filters.or).toBe(
      "full_name.ilike.%abdul%,phone.ilike.%abdul%,title.ilike.%abdul%",
    );
  });

  it("selects the expected columns", async () => {
    const captured = stubQuery();

    await listTeachers({});

    expect(captured.select).toContain("id, user_id, full_name, gender, phone, photo_url");
    expect(captured.select).toContain("title, expertise, bio, is_active");
  });

  it("requests only the requested page window", async () => {
    const captured = stubQuery();

    await listTeachers({ page: 2, pageSize: 10 });

    expect(captured.range).toEqual({ from: 10, to: 19 });
  });

  it("clamps pageSize to 100 so one request cannot pull the whole table", async () => {
    const captured = stubQuery();

    await listTeachers({ page: 1, pageSize: 5000 });

    expect(captured.range).toEqual({ from: 0, to: 99 });
  });

  it("treats a page below 1 as the first page", async () => {
    const captured = stubQuery();

    await listTeachers({ page: -3, pageSize: 10 });

    expect(captured.range).toEqual({ from: 0, to: 9 });
  });
});
