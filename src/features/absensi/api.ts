import { escapeLogicTreeTerm, SEARCH_ID_LIMIT } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";

import type { AttendanceStatus } from "@/types/common";

/**
 * Data access for the Absensi module (SPEC §5.9).
 *
 * Attendance rows are one per subject per day (unique `(attendance_date,
 * subject)`), so saving a day's sheet is a single upsert keyed on that
 * constraint — the same date can be re-saved without duplicates.
 */

export interface AttendanceRow {
  id: string;
  attendance_date: string;
  kind: "santri" | "ustadz";
  student_id: string | null;
  teacher_id: string | null;
  class_id: string | null;
  halaqah_id: string | null;
  status: AttendanceStatus;
  notes: string | null;
  recorded_by: string | null;
  student: { id: string; nis: string; full_name: string } | null;
  teacher: { id: string; full_name: string } | null;
  className: string | null;
  halaqahName: string | null;
}

export interface AttendanceListFilters {
  /** Single day, `YYYY-MM-DD`. */
  date: string;
  kind: "santri" | "ustadz";
  classId?: string;
  halaqahId?: string;
  status?: AttendanceStatus;
  search?: string;
  page?: number;
  pageSize?: number;
  sortColumn?: "name" | "status" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface AttendanceListResult {
  rows: AttendanceRow[];
  total: number;
}

const SELECT = `
  id, attendance_date, kind, student_id, teacher_id, class_id, halaqah_id,
  status, notes, recorded_by,
  students ( id, nis, full_name ),
  teachers!teacher_id ( id, full_name ),
  classes ( name ),
  halaqah ( name )
`;

/** PostgREST wraps every embedded relation in an array, possibly nested. */
type Relation<T> = T | T[] | null | undefined;

function one<T>(value: Relation<T>): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/** A row as the untyped Supabase client hands it over: every column is `any`. */
type RawRow = Record<string, unknown>;

function toAttendanceRow(row: RawRow): AttendanceRow {
  const student = one<{ id: string; nis: string; full_name: string }>(row.students as never);
  const teacher = one<{ id: string; full_name: string }>(row.teachers as never);
  const className = one<{ name: string }>(row.classes as never)?.name ?? null;
  const halaqahName = one<{ name: string }>(row.halaqah as never)?.name ?? null;

  return {
    id: row.id as string,
    attendance_date: row.attendance_date as string,
    kind: row.kind as "santri" | "ustadz",
    student_id: (row.student_id ?? null) as string | null,
    teacher_id: (row.teacher_id ?? null) as string | null,
    class_id: (row.class_id ?? null) as string | null,
    halaqah_id: (row.halaqah_id ?? null) as string | null,
    status: row.status as AttendanceStatus,
    notes: (row.notes ?? null) as string | null,
    recorded_by: (row.recorded_by ?? null) as string | null,
    student,
    teacher,
    className,
    halaqahName,
  };
}

export async function listAttendance(
  filters: AttendanceListFilters,
): Promise<AttendanceListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("attendances")
    .select(SELECT, { count: "exact" })
    .eq("attendance_date", filters.date)
    .eq("kind", filters.kind)
    .order("id")
    .range(from, from + pageSize - 1);

  if (filters.classId) {
    query = query.eq("class_id", filters.classId);
  }

  if (filters.halaqahId) {
    query = query.eq("halaqah_id", filters.halaqahId);
  }

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  if (filters.search?.trim()) {
    // PostgREST rejects dotted paths inside `or=()` (PGRST100), so the searched
    // table is resolved to ids first and the list filters a real column.
    const term = escapeLogicTreeTerm(filters.search.trim());
    if (filters.kind === "santri") {
      const { data, error } = await supabase
        .from("students")
        .select("id")
        .or(`full_name.ilike.%${term}%,nis.ilike.%${term}%`)
        .limit(SEARCH_ID_LIMIT);
      if (error) throw error;

      const ids = (data ?? []).map((row) => row.id as string);
      if (ids.length === 0) return { rows: [], total: 0 };
      query = query.in("student_id", ids);
    } else {
      const { data, error } = await supabase
        .from("teachers")
        .select("id")
        .ilike("full_name", `%${term}%`)
        .limit(SEARCH_ID_LIMIT);
      if (error) throw error;

      const ids = (data ?? []).map((row) => row.id as string);
      if (ids.length === 0) return { rows: [], total: 0 };
      query = query.in("teacher_id", ids);
    }
  }

  const { data, count, error } = await query;
  if (error) throw error;

  return {
    rows: (data ?? []).map((row) => toAttendanceRow(row as unknown as RawRow)),
    total: count ?? 0,
  };
}

export interface AttendanceSubject {
  id: string;
  name: string;
  nis: string | null;
  className: string | null;
}

/**
 * Subjects for one day's sheet: Santri of a class or halaqah, or all active
 * ustadz. The sheet pre-fills existing rows so re-saving only changes what
 * the user actually edited.
 */
export async function fetchAttendanceSubjects(params: {
  kind: "santri" | "ustadz";
  classId?: string;
  halaqahId?: string;
}): Promise<AttendanceSubject[]> {
  if (params.kind === "santri") {
    if (params.classId) {
      const { data, error } = await supabase
        .from("students")
        .select("id, nis, full_name, classes ( name )")
        .eq("class_id", params.classId)
        .order("full_name");
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id as string,
        name: row.full_name as string,
        nis: row.nis as string,
        className: one<{ name: string }>(row.classes as never)?.name ?? null,
      }));
    }

    if (params.halaqahId) {
      const { data, error } = await supabase
        .from("halaqah_members")
        .select("students ( id, nis, full_name, classes ( name ) )")
        .eq("halaqah_id", params.halaqahId)
        .order("joined_at", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((row) => {
        const student = one<{
          id: string;
          nis: string;
          full_name: string;
          classes: { name: string };
        }>(row.students as never);
        return {
          id: student?.id ?? "",
          name: student?.full_name ?? "-",
          nis: student?.nis ?? null,
          className: student
            ? (one<{ name: string }>(student.classes as never)?.name ?? null)
            : null,
        };
      });
    }

    // No context selected: the whole active roster (the school is small enough
    // that a full-school sheet is still one page).
    const { data, error } = await supabase
      .from("students")
      .select("id, nis, full_name, classes ( name )")
      .eq("status", "aktif")
      .order("full_name");
    if (error) throw error;
    return (data ?? []).map((row) => ({
      id: row.id as string,
      name: row.full_name as string,
      nis: row.nis as string,
      className: one<{ name: string }>(row.classes as never)?.name ?? null,
    }));
  }

  const { data, error } = await supabase
    .from("teachers")
    .select("id, full_name")
    .eq("is_active", true)
    .order("full_name");
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id as string,
    name: row.full_name as string,
    nis: null,
    className: null,
  }));
}

/** Existing attendance rows for one day, used to pre-fill the sheet. */
export async function fetchExistingAttendance(params: {
  date: string;
  kind: "santri" | "ustadz";
  classId?: string;
  halaqahId?: string;
}): Promise<Map<string, { id: string; status: AttendanceStatus; notes: string | null }>> {
  let query = supabase
    .from("attendances")
    .select("id, student_id, teacher_id, status, notes")
    .eq("attendance_date", params.date)
    .eq("kind", params.kind);

  if (params.classId) query = query.eq("class_id", params.classId);
  if (params.halaqahId) query = query.eq("halaqah_id", params.halaqahId);

  const { data, error } = await query;
  if (error) throw error;

  const bySubject = new Map<
    string,
    { id: string; status: AttendanceStatus; notes: string | null }
  >();
  for (const row of data ?? []) {
    const subjectId = (row.student_id ?? row.teacher_id) as string;
    bySubject.set(subjectId, {
      id: row.id as string,
      status: row.status as AttendanceStatus,
      notes: (row.notes ?? null) as string | null,
    });
  }
  return bySubject;
}

/**
 * Save one day's sheet in a single upsert.
 *
 * The unique `(attendance_date, student_id)` / `(attendance_date, teacher_id)`
 * constraints make re-saving idempotent: rows already recorded for the day are
 * merged instead of duplicated. The current context (class or halaqah) is
 * stamped on every row so context-filtered lists and recaps can find them.
 */
export async function saveAttendanceBatch(params: {
  date: string;
  kind: "santri" | "ustadz";
  classId?: string;
  halaqahId?: string;
  entries: { subjectId: string; status: AttendanceStatus; notes?: string | null }[];
}): Promise<void> {
  const context =
    params.kind === "santri"
      ? { class_id: params.classId ?? null, halaqah_id: params.halaqahId ?? null }
      : { class_id: null, halaqah_id: null };

  const rows = params.entries.map((entry) =>
    params.kind === "santri"
      ? {
          attendance_date: params.date,
          kind: "santri" as const,
          student_id: entry.subjectId,
          ...context,
          status: entry.status,
          notes: entry.notes || null,
        }
      : {
          attendance_date: params.date,
          kind: "ustadz" as const,
          teacher_id: entry.subjectId,
          ...context,
          status: entry.status,
          notes: entry.notes || null,
        },
  );

  const { error } = await supabase.from("attendances").upsert(rows, {
    onConflict:
      params.kind === "santri" ? "attendance_date,student_id" : "attendance_date,teacher_id",
  });
  if (error) throw error;
}

export interface AttendanceOptions {
  units: { id: string; code: string; name: string }[];
  classes: { id: string; name: string; unitId: string; unitLabel: string }[];
  halaqah: { id: string; name: string }[];
}

/** Units, classes (grouped by unit) and halaqah for the sheet's context selects. */
export async function fetchAttendanceOptions(): Promise<AttendanceOptions> {
  const [units, classes, halaqah] = await Promise.all([
    supabase.from("units").select("id, code, name").order("code"),
    supabase.from("classes").select("id, name, unit_id").order("name"),
    supabase.from("halaqah").select("id, name").eq("is_active", true).order("name"),
  ]);

  for (const result of [units, classes, halaqah]) {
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
    halaqah: (halaqah.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
    })),
  };
}

// ---------------------------------------------------------------------------
// Recap per bulan
// ---------------------------------------------------------------------------

export interface AttendanceRecapRow {
  subjectId: string;
  name: string;
  nis: string | null;
  hadir: number;
  izin: number;
  sakit: number;
  alpha: number;
  total: number;
  /** Hadir percentage, 0–100, over days recorded. */
  rate: number;
}

/**
 * Per-subject attendance counts for one month (`YYYY-MM`), aggregated
 * client-side. A class sheet is at most a few dozen subjects × ~22 school
 * days, well under the point where a server-side aggregate would earn its
 * keep — and it keeps the query identical to the daily list's.
 */
export async function fetchAttendanceRecap(params: {
  month: string;
  kind: "santri" | "ustadz";
  classId?: string;
  halaqahId?: string;
}): Promise<AttendanceRecapRow[]> {
  const [year, monthNumber] = params.month.split("-").map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  const dateTo = `${params.month}-${String(lastDay).padStart(2, "0")}`;

  let query = supabase
    .from("attendances")
    .select(
      `attendance_date, status, student_id, teacher_id,
       students ( id, nis, full_name ),
       teachers!teacher_id ( id, full_name )`,
    )
    .gte("attendance_date", `${params.month}-01`)
    .lte("attendance_date", dateTo)
    .eq("kind", params.kind);

  if (params.classId) query = query.eq("class_id", params.classId);
  if (params.halaqahId) query = query.eq("halaqah_id", params.halaqahId);

  // Limit stays last: it terminates the builder chain, so any filter after it
  // would hit a resolved Promise instead of the query builder.
  query = query.limit(5000);

  const { data, error } = await query;
  if (error) throw error;

  const bySubject = new Map<
    string,
    { name: string; nis: string | null; hadir: number; izin: number; sakit: number; alpha: number }
  >();

  for (const row of data ?? []) {
    const student = one<{ id: string; nis: string; full_name: string }>(row.students as never);
    const teacher = one<{ id: string; full_name: string }>(row.teachers as never);
    const subjectId = (row.student_id ?? row.teacher_id) as string;
    const name = student?.full_name ?? teacher?.full_name ?? "-";
    const nis = student?.nis ?? null;

    const entry = bySubject.get(subjectId) ?? { name, nis, hadir: 0, izin: 0, sakit: 0, alpha: 0 };

    if (row.status === "hadir") entry.hadir += 1;
    else if (row.status === "izin") entry.izin += 1;
    else if (row.status === "sakit") entry.sakit += 1;
    else entry.alpha += 1;

    bySubject.set(subjectId, entry);
  }

  return [...bySubject.entries()]
    .map(([subjectId, entry]) => {
      const total = entry.hadir + entry.izin + entry.sakit + entry.alpha;
      return {
        subjectId,
        ...entry,
        total,
        rate: total === 0 ? 0 : Math.round((entry.hadir / total) * 100),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "id"));
}
