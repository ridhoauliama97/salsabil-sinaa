import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  fetchAttendanceRecap,
  listAttendance,
  saveAttendanceBatch,
} from "@/features/absensi/api";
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

function stubListQuery() {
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
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: [], count: 0, error: null })),
  };

  vi.spyOn(supabase, "from").mockReturnValue(builder as never);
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

  it("searches Santri name and NIS through first-level embeds", async () => {
    const captured = stubListQuery();

    await listAttendance({ date: "2026-10-11", kind: "santri", search: " Rizky " });

    expect(captured.filters.or).toBe("students.full_name.ilike.%Rizky%,students.nis.ilike.%Rizky%");
  });

  it("searches ustadz by name through a first-level embed", async () => {
    const captured = stubListQuery();

    await listAttendance({ date: "2026-10-11", kind: "ustadz", search: "fauzan" });

    expect(captured.filters.or).toBe("teachers.full_name.ilike.%fauzan%");
  });

  it("selects the embedded relations the row mapping depends on", async () => {
    const captured = stubListQuery();

    await listAttendance({ date: "2026-10-11", kind: "santri" });

    expect(captured.select).toContain("students ( id, nis, full_name )");
    expect(captured.select).toContain("teachers ( id, full_name )");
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
    const record =
      (op: string) =>
      (column: string, value: unknown) => {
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
    const record =
      (op: string) =>
      (column: string, value: unknown) => {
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
