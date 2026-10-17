import { escapeLogicTreeTerm, SEARCH_ID_LIMIT } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";

/**
 * Data access for the Materi MDA/TPA module (SPEC §5.7).
 *
 * Non-graded lesson tracking: one row per lesson per Santri in
 * `lesson_progress`. Same shape as the other admin modules — the list is
 * filtered, sorted and paginated in Postgres, detail views fetch by id, and
 * the per-Santri view aggregates a bounded window client-side.
 *
 * Note: `lesson_progress` has no class/halaqah column of its own, so the list
 * filters by class through the first-level `students.class_id` embed. That is
 * a legal PostgREST filter (only doubly-nested embeds get silently ignored —
 * see the Santri module notes); no `!inner` is needed because `students` is a
 * to-one relation here.
 */

export type LessonStatus = "mulai" | "selesai" | "belum";

export interface LessonRow {
  id: string;
  student_id: string;
  iqra_level: string | null;
  jilid_level: number | null;
  lesson_title: string;
  lesson_date: string;
  teacher_id: string | null;
  status: LessonStatus;
  notes: string | null;
  student: { id: string; nis: string; full_name: string } | null;
  className: string | null;
  unitCode: string | null;
  teacher: { id: string; full_name: string } | null;
}

export interface LessonListFilters {
  /** Matches Santri name or lesson title (first-level embed + a real column). */
  search?: string;
  /** Class ids (resolved from the selected unit by the page). */
  classIds?: string[];
  studentId?: string;
  status?: LessonStatus;
  page?: number;
  pageSize?: number;
  sortColumn?: "lesson_date" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface LessonListResult {
  rows: LessonRow[];
  /** Total matching the filters, ignoring pagination. */
  total: number;
}

export interface LessonInput {
  student_id: string;
  iqra_level?: string | null;
  jilid_level?: number | null;
  lesson_title: string;
  lesson_date: string;
  teacher_id?: string | null;
  status: LessonStatus;
  notes?: string | null;
}

const SELECT = `
  id, student_id, iqra_level, jilid_level, lesson_title, lesson_date,
  teacher_id, status, notes,
  students ( id, nis, full_name, class_id, classes ( id, name, units ( id, code ) ) ),
  teachers ( id, full_name )
`;

/** PostgREST wraps every embedded relation in an array, possibly nested. */
type Relation<T> = T | T[] | null | undefined;

function one<T>(value: Relation<T>): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/** A row as the untyped Supabase client hands it over: every column is `any`. */
type RawRow = Record<string, unknown>;

function toLessonRow(row: RawRow): LessonRow {
  const studentRaw = one<{
    id: string;
    nis: string;
    full_name: string;
    classes: { name: string; units: { code: string } };
  }>(row.students as never);
  const kelas = studentRaw
    ? one<{ name: string; units: { code: string } }>(studentRaw.classes as never)
    : null;
  const unitCode = kelas ? (one<{ code: string }>(kelas.units as never)?.code ?? null) : null;
  const teacher = one<{ id: string; full_name: string }>(row.teachers as never);

  return {
    id: row.id as string,
    student_id: row.student_id as string,
    iqra_level: (row.iqra_level ?? null) as string | null,
    jilid_level: (row.jilid_level ?? null) as number | null,
    lesson_title: row.lesson_title as string,
    lesson_date: row.lesson_date as string,
    teacher_id: (row.teacher_id ?? null) as string | null,
    status: row.status as LessonStatus,
    notes: (row.notes ?? null) as string | null,
    student: studentRaw
      ? { id: studentRaw.id, nis: studentRaw.nis, full_name: studentRaw.full_name }
      : { id: "", nis: "-", full_name: "Santri terhapus" },
    className: kelas?.name ?? null,
    unitCode,
    teacher,
  };
}

export async function listLessons(filters: LessonListFilters): Promise<LessonListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("lesson_progress")
    .select(SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "lesson_date", { ascending: filters.sortDirection !== "desc" })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    // PostgREST rejects dotted paths inside `or=()` (PGRST100), so santri hits
    // are resolved to ids first and matched on the real `student_id` column.
    const term = escapeLogicTreeTerm(filters.search.trim());
    const { data, error } = await supabase
      .from("students")
      .select("id")
      .ilike("full_name", `%${term}%`)
      .limit(SEARCH_ID_LIMIT);
    if (error) throw error;

    const studentIds = (data ?? []).map((row) => row.id as string);
    const clauses = [`lesson_title.ilike.%${term}%`];
    if (studentIds.length > 0) {
      clauses.push(`student_id.in.(${studentIds.join(",")})`);
    }
    query = query.or(clauses.join(","));
  }

  if (filters.classIds) {
    // Filter on the to-one `students` embed's class column — one level deep,
    // so PostgREST applies it. An empty array means "this unit has no classes"
    // and must be sent as-is so the query returns zero rows instead of all.
    if (filters.classIds.length === 0) {
      query = query.in("students.class_id", ["00000000-0000-0000-0000-000000000000"]);
    } else {
      query = query.in("students.class_id", filters.classIds);
    }
  }

  if (filters.studentId) {
    query = query.eq("student_id", filters.studentId);
  }

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  const { data, count, error } = await query;
  if (error) throw error;

  return {
    rows: (data ?? []).map((row) => toLessonRow(row as unknown as RawRow)),
    total: count ?? 0,
  };
}

export interface LessonFormOptions {
  units: { id: string; code: string; name: string }[];
  classes: { id: string; name: string; unitId: string; unitLabel: string }[];
  students: {
    id: string;
    nis: string;
    full_name: string;
    classId: string | null;
    className: string | null;
    unitCode: string | null;
  }[];
  teachers: { id: string; full_name: string }[];
}

export async function fetchLessonFormOptions(): Promise<LessonFormOptions> {
  const [units, classes, students, teachers] = await Promise.all([
    supabase.from("units").select("id, code, name").order("code"),
    supabase.from("classes").select("id, name, unit_id").order("name"),
    supabase
      .from("students")
      .select("id, nis, full_name, class_id, classes ( name, units ( code ) )")
      .eq("status", "aktif")
      .order("full_name"),
    supabase.from("teachers").select("id, full_name").eq("is_active", true).order("full_name"),
  ]);

  for (const result of [units, classes, students, teachers]) {
    if (result.error) throw result.error;
  }

  const unitCodeById = new Map(
    (units.data ?? []).map((row) => [row.id as string, row.code as string]),
  );

  return {
    units: (units.data ?? []).map((row) => ({
      id: row.id as string,
      code: row.code as string,
      name: row.name as string,
    })),
    classes: (classes.data ?? []).map((row) => {
      const unitCode = unitCodeById.get(row.unit_id as string) ?? "";
      return {
        id: row.id as string,
        name: row.name as string,
        unitId: row.unit_id as string,
        unitLabel: unitCode ? `${unitCode} : ${row.name}` : (row.name as string),
      };
    }),
    students: (students.data ?? []).map((row) => {
      const kelas = one<{ name: string; units: { code: string } }>(row.classes as never);
      return {
        id: row.id as string,
        nis: row.nis as string,
        full_name: row.full_name as string,
        classId: (row.class_id ?? null) as string | null,
        className: kelas?.name ?? null,
        unitCode: kelas ? (one<{ code: string }>(kelas.units as never)?.code ?? null) : null,
      };
    }),
    teachers: (teachers.data ?? []).map((row) => ({
      id: row.id as string,
      full_name: row.full_name as string,
    })),
  };
}

export async function createLesson(input: LessonInput): Promise<void> {
  const { error } = await supabase.from("lesson_progress").insert(input);
  if (error) throw error;
}

export async function updateLesson(id: string, input: LessonInput): Promise<void> {
  const { error } = await supabase.from("lesson_progress").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteLesson(id: string): Promise<void> {
  const { error } = await supabase.from("lesson_progress").delete().eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Per-Santri lesson progress (SPEC §5.7 — non-graded)
// ---------------------------------------------------------------------------

export interface StudentLessonProgress {
  student: {
    id: string;
    nis: string;
    full_name: string;
    className: string | null;
    unitCode: string | null;
  };
  /** Level text from the most recent record that has one, e.g. "Iqra 3". */
  latestIqra: string | null;
  /** Highest numeric jilid reached across passing records. */
  latestJilid: number | null;
  totalLessons: number;
  completedLessons: number;
  history: LessonRow[];
}

/**
 * Lesson history for one Santri, aggregated over a bounded window. Levels are
 * "latest reached" (by date), matching the non-graded nature of the module —
 * there are no scores, only positions in the track.
 */
export async function fetchStudentLessonProgress(
  studentId: string,
): Promise<StudentLessonProgress | null> {
  const [studentResult, recordsResult] = await Promise.all([
    supabase
      .from("students")
      .select("id, nis, full_name, classes ( name, units ( code ) )")
      .eq("id", studentId)
      .maybeSingle(),
    supabase
      .from("lesson_progress")
      .select(SELECT)
      .eq("student_id", studentId)
      .order("lesson_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(300),
  ]);

  for (const result of [studentResult, recordsResult]) {
    if (result.error) throw result.error;
  }

  if (!studentResult.data) return null;

  const student = studentResult.data;
  const kelas = one<{ name: string; units: { code: string } }>(student.classes as never);

  const history = (recordsResult.data ?? []).map((row) =>
    toLessonRow({ ...row, students: row.students ?? student }),
  );

  // Walk the history newest-first and keep the first value seen per level.
  const latestIqra = history.find((row) => row.iqra_level)?.iqra_level ?? null;
  const latestJilid = history.find((row) => row.jilid_level !== null)?.jilid_level ?? null;
  const completedLessons = history.filter((row) => row.status === "selesai").length;

  return {
    student: {
      id: student.id as string,
      nis: student.nis as string,
      full_name: student.full_name as string,
      className: kelas?.name ?? null,
      unitCode: kelas ? (one<{ code: string }>(kelas.units as never)?.code ?? null) : null,
    },
    latestIqra,
    latestJilid,
    totalLessons: history.length,
    completedLessons,
    history,
  };
}
