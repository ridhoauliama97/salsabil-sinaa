import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchHalaqahRecap, fetchStudentProgress, listSetoran } from "@/features/hafalan/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the queries the Hafalan module builds, not any result.
 *
 * PostgREST quietly accepts filters it then ignores, so the assertions keep
 * every filter on a first-level column and document the embeds the row mapping
 * depends on. The recap aggregation is covered separately because its month
 * bounds are computed in JS.
 */
interface Captured {
  select: string;
  filters: Record<string, unknown>;
  range: { from: number; to: number } | null;
  limit: number | null;
}

function stubQuery(options: { studentIds?: string[]; surahIds?: string[] } = {}) {
  const captured: Captured = { select: "", filters: {}, range: null, limit: null };
  // Keyed `op:column` so the two bounds on the same date column do not
  // overwrite each other.
  const record = (op: string) => (column: string, value: unknown) => {
    captured.filters[`${op}:${column}`] = value;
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
    limit: (value: number) => {
      captured.limit = value;
      return builder;
    },
    or: (value: string) => {
      captured.filters.or = value;
      return builder;
    },
    eq: record("eq"),
    gte: record("gte"),
    lte: record("lte"),
    maybeSingle: () => Promise.resolve({ data: null, error: null }),
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: [], count: 0, error: null })),
  };

  // The Santri and surah halves of the search resolve ids first: PostgREST
  // rejects dotted paths inside `or=()` (PGRST100), so `students.full_name`
  // never reaches it.
  const resolver = (ids: string[]) => ({
    select: () => resolver(ids),
    ilike: () => resolver(ids),
    limit: () => resolver(ids),
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: ids.map((id) => ({ id })), error: null })),
  });

  vi.spyOn(supabase, "from").mockImplementation(((table: string) => {
    if (table === "students") return resolver(options.studentIds ?? []);
    if (table === "surahs") return resolver(options.surahIds ?? []);
    return builder;
  }) as never);
  return captured;
}

describe("listSetoran query building", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("resolves Santri and surah hits to ids before the OR", async () => {
    const captured = stubQuery({ studentIds: ["santri-uuid-1"], surahIds: ["surah-uuid-1"] });

    await listSetoran({ search: " al-baqarah " });

    expect(captured.filters.or).toBe("student_id.in.(santri-uuid-1),surah_id.in.(surah-uuid-1)");
  });

  it("keeps only the surah clause when no Santri matches", async () => {
    const captured = stubQuery({ studentIds: [], surahIds: ["surah-uuid-1"] });

    await listSetoran({ search: "al-baqarah" });

    expect(captured.filters.or).toBe("surah_id.in.(surah-uuid-1)");
  });

  it("returns nothing when neither Santri nor surah matches", async () => {
    const captured = stubQuery({ studentIds: [], surahIds: [] });

    const result = await listSetoran({ search: "zzz" });

    expect(result).toEqual({ rows: [], total: 0 });
    expect(captured.filters.or).toBeUndefined();
  });

  it("filters by halaqah_id, a real column", async () => {
    const captured = stubQuery();

    await listSetoran({ halaqahId: "halaqah-uuid-1" });

    expect(captured.filters["eq:halaqah_id"]).toBe("halaqah-uuid-1");
  });

  it("filters by type and quality enums", async () => {
    const captured = stubQuery();

    await listSetoran({ type: "ziyadah", quality: "lancar" });

    expect(captured.filters["eq:type"]).toBe("ziyadah");
    expect(captured.filters["eq:quality"]).toBe("lancar");
  });

  it("filters by an inclusive record_date range", async () => {
    const captured = stubQuery();

    await listSetoran({ dateFrom: "2026-10-01", dateTo: "2026-10-31" });

    expect(captured.filters["gte:record_date"]).toBe("2026-10-01");
    expect(captured.filters["lte:record_date"]).toBe("2026-10-31");
  });

  it("selects the embedded relations the row mapping depends on", async () => {
    const captured = stubQuery();

    await listSetoran({});

    expect(captured.select).toContain("students ( id, nis, full_name )");
    expect(captured.select).toContain("halaqah ( id, name )");
    expect(captured.select).toContain("surahs ( id, arabic_name, latin_name )");
    expect(captured.select).toContain("teachers ( id, full_name )");
  });

  it("requests only the requested page window", async () => {
    const captured = stubQuery();

    await listSetoran({ page: 3, pageSize: 25 });

    expect(captured.range).toEqual({ from: 50, to: 74 });
  });
});

describe("fetchStudentProgress", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads the target, then the record window ordered by date", async () => {
    const captured: { selects: string[]; eqFilters: unknown[]; limits: number[] } = {
      selects: [],
      eqFilters: [],
      limits: [],
    };

    const builder = (limitValue: number | null) => ({
      select: (value: string) => {
        captured.selects.push(value);
        return builder(limitValue);
      },
      order: () => builder(limitValue),
      eq: (column: string, value: unknown) => {
        captured.eqFilters.push([column, value]);
        return builder(limitValue);
      },
      limit: (value: number) => {
        captured.limits.push(value);
        return Promise.resolve({ data: [], error: null });
      },
      maybeSingle: () => Promise.resolve({ data: null, error: null }),
    });

    let call = 0;
    vi.spyOn(supabase, "from").mockImplementation(() => {
      // Student and target queries resolve via maybeSingle/limit; the records
      // query resolves via limit. The exact builder shape differs per call.
      call += 1;
      return builder(call === 3 ? 300 : null) as never;
    });

    const result = await fetchStudentProgress("student-uuid-1");

    expect(result).toBeNull(); // student query returned no row
    expect(captured.selects).toHaveLength(3);
    expect(captured.eqFilters).toContainEqual(["id", "student-uuid-1"]);
    expect(captured.eqFilters).toContainEqual(["student_id", "student-uuid-1"]);
    expect(captured.selects[2]).toContain("surahs ( id, arabic_name, latin_name )");
    expect(captured.limits).toContain(300);
  });
});

describe("fetchHalaqahRecap", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("derives the month bounds from YYYY-MM", async () => {
    const captured: { filters: Record<string, unknown> } = { filters: {} };
    const record = (op: string) => (column: string, value: unknown) => {
      captured.filters[`${op}:${column}`] = value;
      return builder;
    };

    const builder = {
      select: () => builder,
      gte: record("gte"),
      lte: record("lte"),
      eq: record("eq"),
      limit: () => Promise.resolve({ data: [], error: null }),
    };

    vi.spyOn(supabase, "from").mockReturnValue(builder as never);

    await fetchHalaqahRecap("2026-10");

    expect(captured.filters["gte:record_date"]).toBe("2026-10-01");
    expect(captured.filters["lte:record_date"]).toBe("2026-10-31");
  });

  it("filters by halaqah when provided", async () => {
    const captured: { filters: Record<string, unknown> } = { filters: {} };
    const record = (op: string) => (column: string, value: unknown) => {
      captured.filters[`${op}:${column}`] = value;
      return builder;
    };

    const builder = {
      select: () => builder,
      gte: record("gte"),
      lte: record("lte"),
      eq: record("eq"),
      limit: () => Promise.resolve({ data: [], error: null }),
    };

    vi.spyOn(supabase, "from").mockReturnValue(builder as never);

    await fetchHalaqahRecap("2026-02", "halaqah-uuid-1");

    expect(captured.filters["gte:record_date"]).toBe("2026-02-01");
    expect(captured.filters["lte:record_date"]).toBe("2026-02-28"); // non-leap year
    expect(captured.filters["eq:halaqah_id"]).toBe("halaqah-uuid-1");
  });
});
