import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchAttendanceRecap, listAttendance, saveAttendanceBatch } from "@/features/absensi/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the queries the Absensi module builds, not any result.
 *
 * PostgREST quietly accepts filters it then ignores, so the assertions keep
 * every filter on a first-level column and document the embeds the row mapping
 * depends on. The recap month bounds and the batch upsert's conflict target
 * are covered separately.
 */
interface Captured {
  select: string;
  filters: Record<string, unknown>;
  range: { from: number; to: number } | null;
  upsert: { onConflict: string } | null;
}

function stubListQuery(options: { studentIds?: string[]; teacherIds?: string[] } = {}) {
  const captured: Captured = { select: "", filters: {}, range: null, upsert: null };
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
    gte: record,
    lte: record,
    in: record,
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: [], count: 0, error: null })),
  };

  // The name/NIS half of the search resolves ids first: PostgREST rejects
  // dotted paths inside `or=()` (PGRST100), so `students.full_name` never
  // reaches it.
  const resolver = (ids: string[]) => ({
    select: () => resolver(ids),
    or: () => resolver(ids),
    ilike: () => resolver(ids),
    limit: () => resolver(ids),
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: ids.map((id) => ({ id })), error: null })),
  });

  vi.spyOn(supabase, "from").mockImplementation(((table: string) => {
    if (table === "students") return resolver(options.studentIds ?? []);
    if (table === "teachers") return resolver(options.teacherIds ?? []);
    return builder;
  }) as never);
  return captured;
}

describe("listAttendance query building", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("pins the day and kind as required filters", async () => {
    const captured = stubListQuery();

    await listAttendance({ date: "2026-10-11", kind: "santri" });

    expect(captured.filters.attendance_date).toBe("2026-10-11");
    expect(captured.filters.kind).toBe("santri");
  });

  it("filters by class_id, a real column", async () => {
    const captured = stubListQuery();

    await listAttendance({ date: "2026-10-11", kind: "santri", classId: "class-uuid-1" });

    expect(captured.filters.class_id).toBe("class-uuid-1");
  });

  it("filters by status enum", async () => {
    const captured = stubListQuery();

    await listAttendance({ date: "2026-10-11", kind: "santri", status: "izin" });

    expect(captured.filters.status).toBe("izin");
  });

  it("resolves Santri hits to ids before filtering student_id", async () => {
    const captured = stubListQuery({ studentIds: ["santri-uuid-1", "santri-uuid-2"] });

    await listAttendance({ date: "2026-10-11", kind: "santri", search: " Rizky " });

    expect(captured.filters.student_id).toEqual(["santri-uuid-1", "santri-uuid-2"]);
    expect(captured.filters.or).toBeUndefined();
  });

  it("returns nothing when the search matches no Santri", async () => {
    const captured = stubListQuery({ studentIds: [] });

    const result = await listAttendance({ date: "2026-10-11", kind: "santri", search: "zzz" });

    expect(result).toEqual({ rows: [], total: 0 });
    expect(captured.filters.student_id).toBeUndefined();
  });

  it("resolves ustadz hits to ids before filtering teacher_id", async () => {
    const captured = stubListQuery({ teacherIds: ["teacher-uuid-1"] });

    await listAttendance({ date: "2026-10-11", kind: "ustadz", search: "fauzan" });

    expect(captured.filters.teacher_id).toEqual(["teacher-uuid-1"]);
    expect(captured.filters.or).toBeUndefined();
  });

  it("selects the embedded relations the row mapping depends on", async () => {
    const captured = stubListQuery();

    await listAttendance({ date: "2026-10-11", kind: "santri" });

    expect(captured.select).toContain("students ( id, nis, full_name )");
    // Two FKs point at teachers (teacher_id and recorded_by), so the embed has
    // to name the one it means or PostgREST answers PGRST201 (verified live by
    // `npm run db:cloud:queries`).
    expect(captured.select).toContain("teachers!teacher_id ( id, full_name )");
    expect(captured.select).toContain("classes ( name )");
  });

  it("requests only the requested page window", async () => {
    const captured = stubListQuery();

    await listAttendance({ date: "2026-10-11", kind: "santri", page: 2, pageSize: 25 });

    expect(captured.range).toEqual({ from: 25, to: 49 });
  });
});

describe("saveAttendanceBatch", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("upserts on the santri uniqueness constraint and stamps the context", async () => {
    const upsert = vi.fn(() => Promise.resolve({ error: null }));
    vi.spyOn(supabase, "from").mockReturnValue({ upsert } as never);

    await saveAttendanceBatch({
      date: "2026-10-11",
      kind: "santri",
      classId: "class-uuid-1",
      entries: [{ subjectId: "student-1", status: "hadir" }],
    });

    expect(upsert).toHaveBeenCalledWith(
      [
        {
          attendance_date: "2026-10-11",
          kind: "santri",
          student_id: "student-1",
          class_id: "class-uuid-1",
          halaqah_id: null,
          status: "hadir",
          notes: null,
        },
      ],
      { onConflict: "attendance_date,student_id" },
    );
  });

  it("upserts on the ustadz uniqueness constraint without a context", async () => {
    const upsert = vi.fn(() => Promise.resolve({ error: null }));
    vi.spyOn(supabase, "from").mockReturnValue({ upsert } as never);

    await saveAttendanceBatch({
      date: "2026-10-11",
      kind: "ustadz",
      entries: [{ subjectId: "teacher-1", status: "sakit", notes: "Demam" }],
    });

    expect(upsert).toHaveBeenCalledWith(
      [
        {
          attendance_date: "2026-10-11",
          kind: "ustadz",
          teacher_id: "teacher-1",
          class_id: null,
          halaqah_id: null,
          status: "sakit",
          notes: "Demam",
        },
      ],
      { onConflict: "attendance_date,teacher_id" },
    );
  });
});

describe("fetchAttendanceRecap", () => {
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

    await fetchAttendanceRecap({ month: "2026-10", kind: "santri" });

    expect(captured.filters["gte:attendance_date"]).toBe("2026-10-01");
    expect(captured.filters["lte:attendance_date"]).toBe("2026-10-31");
    expect(captured.filters["eq:kind"]).toBe("santri");
  });

  it("is leap-year aware for February", async () => {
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

    await fetchAttendanceRecap({ month: "2028-02", kind: "ustadz" });

    expect(captured.filters["lte:attendance_date"]).toBe("2028-02-29");
  });
});
