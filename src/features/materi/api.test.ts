import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchStudentLessonProgress, listLessons } from "@/features/materi/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the queries the Materi module builds, not any result.
 *
 * PostgREST quietly accepts filters it then ignores, so the assertions keep
 * every filter on a first-level column and document the embed + class-filter
 * path `lesson_progress` depends on (it has no class column of its own).
 */
interface Captured {
  select: string;
  filters: Record<string, unknown>;
  range: { from: number; to: number } | null;
}

function stubQuery(options: { studentIds?: string[] } = {}) {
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
    in: (column: string, values: string[]) => {
      captured.filters[`in:${column}`] = values;
      return builder;
    },
    or: (value: string) => {
      captured.filters.or = value;
      return builder;
    },
    eq: record,
    maybeSingle: () => Promise.resolve({ data: null, error: null }),
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: [], count: 0, error: null })),
  };

  // The santri half of the search resolves ids first: PostgREST rejects dotted
  // paths inside `or=()` (PGRST100), so `students.full_name` never reaches it.
  const students = {
    select: () => students,
    ilike: () => students,
    limit: () => students,
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(
        resolve({ data: (options.studentIds ?? []).map((id) => ({ id })), error: null }),
      ),
  };

  vi.spyOn(supabase, "from").mockImplementation(((table: string) =>
    table === "students" ? students : builder) as never);
  return captured;
}

describe("listLessons query building", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("resolves Santri hits to ids and keeps the lesson title in the OR", async () => {
    const captured = stubQuery({ studentIds: ["student-uuid-1", "student-uuid-2"] });

    await listLessons({ search: " iqra " });

    expect(captured.filters.or).toBe(
      "lesson_title.ilike.%iqra%,student_id.in.(student-uuid-1,student-uuid-2)",
    );
  });

  it("searches the lesson title alone when no Santri matches", async () => {
    const captured = stubQuery({ studentIds: [] });

    await listLessons({ search: "iqra" });

    expect(captured.filters.or).toBe("lesson_title.ilike.%iqra%");
  });

  it("blanks characters that would break the logic tree", async () => {
    const captured = stubQuery({ studentIds: [] });

    await listLessons({ search: "Rizky, S.Pd." });

    expect(captured.filters.or).toBe("lesson_title.ilike.%Rizky S.Pd.%");
  });

  it("filters by class ids through the students embed", async () => {
    const captured = stubQuery();

    await listLessons({ classIds: ["class-uuid-1", "class-uuid-2"] });

    expect(captured.filters["in:students.class_id"]).toEqual(["class-uuid-1", "class-uuid-2"]);
  });

  it("sends a sentinel id (not a dropped filter) when the unit has no classes", async () => {
    const captured = stubQuery();

    await listLessons({ classIds: [] });

    expect(captured.filters["in:students.class_id"]).toEqual([
      "00000000-0000-0000-0000-000000000000",
    ]);
  });

  it("filters by Santri and status, real columns", async () => {
    const captured = stubQuery();

    await listLessons({ studentId: "student-uuid-1", status: "selesai" });

    expect(captured.filters.student_id).toBe("student-uuid-1");
    expect(captured.filters.status).toBe("selesai");
  });

  it("selects the embedded relations the row mapping depends on", async () => {
    const captured = stubQuery();

    await listLessons({});

    expect(captured.select).toContain("students ( id, nis, full_name, class_id");
    expect(captured.select).toContain("classes ( id, name, units ( id, code ) )");
    expect(captured.select).toContain("teachers ( id, full_name )");
  });

  it("requests only the requested page window", async () => {
    const captured = stubQuery();

    await listLessons({ page: 2, pageSize: 25 });

    expect(captured.range).toEqual({ from: 25, to: 49 });
  });
});

describe("fetchStudentLessonProgress", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads the student row then the record window ordered by date", async () => {
    const captured: { selects: string[]; eqs: unknown[]; limits: number[] } = {
      selects: [],
      eqs: [],
      limits: [],
    };

    const builder = {
      select: (value: string) => {
        captured.selects.push(value);
        return builder;
      },
      order: () => builder,
      eq: (column: string, value: unknown) => {
        captured.eqs.push([column, value]);
        return builder;
      },
      maybeSingle: () => Promise.resolve({ data: null, error: null }),
      limit: (value: number) => {
        captured.limits.push(value);
        return Promise.resolve({ data: [], error: null });
      },
    };

    vi.spyOn(supabase, "from").mockReturnValue(builder as never);

    const result = await fetchStudentLessonProgress("student-uuid-1");

    expect(result).toBeNull(); // student query returned no row
    expect(captured.selects).toHaveLength(2);
    expect(captured.eqs).toContainEqual(["id", "student-uuid-1"]);
    expect(captured.eqs).toContainEqual(["student_id", "student-uuid-1"]);
    expect(captured.selects[1]).toContain("students ( id, nis, full_name, class_id");
    expect(captured.limits).toContain(300);
  });
});
