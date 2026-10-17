import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listAdmissions, suggestNextNis } from "@/features/ppdb/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the queries the PPDB module builds, not any result.
 *
 * The admission row embeds `units` and the reviewing `teachers`, so the select
 * is pinned too — a filter on a relation missing from the select fails with
 * PGRST108, and every embed comes back as an array (see AGENTS.md).
 */
interface Captured {
  select: string;
  filters: Record<string, unknown>;
  ops: { op: "eq" | "neq"; column: string; value: unknown }[];
  order: { column: string; ascending: boolean } | null;
  range: { from: number; to: number } | null;
}

function stubQuery(result: { data?: unknown; count?: number | null } = {}) {
  const captured: Captured = { select: "", filters: {}, ops: [], order: null, range: null };
  const record = (op: "eq" | "neq") => (column: string, value: unknown) => {
    captured.filters[column] = value;
    captured.ops.push({ op, column, value });
    return builder;
  };

  const builder = {
    select: (value: string) => {
      captured.select = value;
      return builder;
    },
    order: (column: string, options?: { ascending?: boolean }) => {
      captured.order = { column, ascending: options?.ascending !== false };
      return builder;
    },
    range: (from: number, to: number) => {
      captured.range = { from, to };
      return builder;
    },
    or: (value: string) => {
      captured.filters.or = value;
      return builder;
    },
    eq: record("eq"),
    neq: record("neq"),
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: result.data ?? [], count: result.count ?? 0, error: null })),
  };

  vi.spyOn(supabase, "from").mockReturnValue(builder as never);
  return captured;
}

describe("listAdmissions query building", () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it("searches registration number, name and guardian name", async () => {
    const captured = stubQuery();

    await listAdmissions({ search: " aisyah " });

    expect(captured.filters.or).toBe(
      "registration_number.ilike.%aisyah%,full_name.ilike.%aisyah%,guardian_name.ilike.%aisyah%",
    );
  });

  it("filters by status and unit on real columns", async () => {
    const captured = stubQuery();

    await listAdmissions({ status: "diterima", unitId: "unit-uuid-1" });

    expect(captured.ops).toEqual([
      { op: "eq", column: "status", value: "diterima" },
      { op: "eq", column: "unit_id", value: "unit-uuid-1" },
    ]);
  });

  it("applies no status filter when 'all' is selected", async () => {
    const captured = stubQuery();

    await listAdmissions({ status: "all" });

    expect(captured.ops).toEqual([]);
  });

  it("orders by newest registration by default", async () => {
    const captured = stubQuery();

    await listAdmissions({});

    expect(captured.order).toEqual({ column: "created_at", ascending: false });
  });

  it("selects the embedded unit and reviewing teacher", async () => {
    const captured = stubQuery();

    await listAdmissions({});

    expect(captured.select).toContain("units ( id, code, name )");
    expect(captured.select).toContain("teachers ( id, full_name )");
    expect(captured.select).toContain("student_id");
  });

  it("requests only the requested page window", async () => {
    const captured = stubQuery();

    await listAdmissions({ page: 2, pageSize: 25 });

    expect(captured.range).toEqual({ from: 25, to: 49 });
  });
});

describe("suggestNextNis", () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.restoreAllMocks());

  function stubStudents(data: unknown[]) {
    const captured: { order: { column: string; ascending: boolean } | null; limit: number | null } =
      { order: null, limit: null };

    const builder = {
      select: () => builder,
      order: (column: string, options?: { ascending?: boolean }) => {
        captured.order = { column, ascending: options?.ascending !== false };
        return builder;
      },
      limit: (value: number) => {
        captured.limit = value;
        return Promise.resolve({ data, error: null });
      },
    };

    vi.spyOn(supabase, "from").mockReturnValue(builder as never);
    return captured;
  }

  it("increments the highest numeric NIS, keeping the padding", async () => {
    const captured = stubStudents([{ nis: "021" }]);

    await expect(suggestNextNis()).resolves.toBe("022");
    expect(captured.order).toEqual({ column: "nis", ascending: false });
    expect(captured.limit).toBe(1);
  });

  it("falls back to 001 when the latest NIS is not numeric", async () => {
    stubStudents([{ nis: "SPP-2026" }]);

    await expect(suggestNextNis()).resolves.toBe("001");
  });

  it("falls back to 001 when there are no Santri yet", async () => {
    stubStudents([]);

    await expect(suggestNextNis()).resolves.toBe("001");
  });
});
