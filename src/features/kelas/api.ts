import { supabase } from "@/lib/supabase";

/**
 * Data access for the Unit & Kelas module (SPEC §5.4).
 *
 * Shape mirrors the Santri and Ustadz modules: the list is filtered, sorted and
 * paginated in Postgres (SPEC §7). Kelas rows are unique per
 * (unit, tahun ajaran, nama) — the DB enforces it and the form surfaces the
 * conflict as a toast.
 *
 * Units themselves are pre-seeded configuration (RA/TPA/MDA) and are treated as
 * read-only here; editing them belongs to Pengaturan (SPEC §5.16).
 */

/** Shape returned by `listClasses`, as handed to components. */
export interface ClassRow {
  id: string;
  name: string;
  capacity: number | null;
  unit_id: string;
  academic_year_id: string;
  wali_kelas_id: string | null;
  unit: { id: string; code: string; name: string } | null;
  academicYear: { id: string; name: string } | null;
  waliKelas: { id: string; full_name: string } | null;
  /** Roster size: students whose `class_id` points at this kelas. */
  studentCount: number;
}

export interface ClassListFilters {
  search?: string;
  unitId?: string;
  academicYearId?: string;
  page?: number;
  pageSize?: number;
  sortColumn?: "name" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface ClassListResult {
  rows: ClassRow[];
  /** Total matching the filters, ignoring pagination. */
  total: number;
}

/**
 * `students(count)` counts the roster without shipping the students themselves.
 *
 * Embed names are unambiguous on purpose: classes has exactly one FK to each of
 * units, academic_years and teachers, so PostgREST resolves them without an
 * explicit constraint hint. (The musyrif_id FK lives on halaqah, not here.)
 */
const SELECT = `
  id, name, capacity, unit_id, academic_year_id, wali_kelas_id,
  units ( id, code, name ),
  academic_years ( id, name ),
  teachers ( id, full_name ),
  students ( count )
`;

function one<T>(value: T | T[] | null | undefined): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/** A row as the untyped Supabase client hands it over: every column is `any`. */
type RawRow = Record<string, unknown>;

/**
 * Normalise a raw PostgREST row into `ClassRow`.
 *
 * The mapping is explicit rather than a cast, so the shape stays honest if the
 * select ever changes.
 */
function toClassRow(row: RawRow): ClassRow {
  const unit = one<{ id: string; code: string; name: string }>(row.units as never);
  const academicYear = one<{ id: string; name: string }>(row.academic_years as never);
  const waliKelas = one<{ id: string; full_name: string }>(row.teachers as never);
  const students = one<{ count: number | null }>(row.students as never);

  return {
    id: row.id as string,
    name: row.name as string,
    capacity: (row.capacity ?? null) as number | null,
    unit_id: row.unit_id as string,
    academic_year_id: row.academic_year_id as string,
    wali_kelas_id: (row.wali_kelas_id ?? null) as string | null,
    unit,
    academicYear,
    waliKelas,
    studentCount: Number(students?.count ?? 0),
  };
}

export async function listClasses(filters: ClassListFilters): Promise<ClassListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("classes")
    .select(SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "name", { ascending: filters.sortDirection !== "desc" })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    // Kelas names are short and unique per unit/year, so one column is enough.
    const term = `%${filters.search.trim()}%`;
    query = query.ilike("name", term);
  }

  if (filters.unitId) {
    // A real column, not a doubly-nested embed — see the Santri module's notes.
    query = query.eq("unit_id", filters.unitId);
  }

  if (filters.academicYearId) {
    query = query.eq("academic_year_id", filters.academicYearId);
  }

  const { data, count, error } = await query;
  if (error) throw error;

  const rows = (data ?? []).map((row) => toClassRow(row as unknown as RawRow));

  return { rows, total: count ?? 0 };
}

/** One class by id, for the detail view. Null when not found or not visible. */
export async function fetchClass(classId: string): Promise<ClassRow | null> {
  const { data, error } = await supabase
    .from("classes")
    .select(SELECT)
    .eq("id", classId)
    .maybeSingle();

  if (error) throw error;
  return data ? toClassRow(data as unknown as RawRow) : null;
}

/** One roster row as handed to the detail dialog. */
export interface RosterStudent {
  id: string;
  nis: string;
  full_name: string;
  photo_url: string | null;
  gender: "L" | "P";
  status: "aktif" | "lulus" | "nonaktif";
}

/**
 * Santri in one class, for the detail dialog.
 *
 * A class holds at most ~capacity students, so the roster pages no effort: take
 * 100 rows and trust the DB's capacity rule to keep it small.
 */
export async function fetchClassRoster(classId: string): Promise<RosterStudent[]> {
  const { data, error } = await supabase
    .from("students")
    .select("id, nis, full_name, photo_url, gender, status")
    .eq("class_id", classId)
    .order("full_name")
    .limit(100);

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id as string,
    nis: row.nis as string,
    full_name: row.full_name as string,
    photo_url: (row.photo_url ?? null) as string | null,
    gender: (row.gender ?? "L") as "L" | "P",
    status: (row.status ?? "aktif") as RosterStudent["status"],
  }));
}

/** Everything a create/edit form needs: units, academic years, teachers. */
export interface ClassFormOptions {
  units: { id: string; code: string; name: string }[];
  academicYears: { id: string; name: string; isActive: boolean }[];
  teachers: { id: string; full_name: string }[];
}

export async function fetchClassFormOptions(): Promise<ClassFormOptions> {
  const [units, academicYears, teachers] = await Promise.all([
    supabase.from("units").select("id, code, name").order("code"),
    supabase
      .from("academic_years")
      .select("id, name, is_active")
      .order("start_date", { ascending: false }),
    supabase.from("teachers").select("id, full_name").eq("is_active", true).order("full_name"),
  ]);

  for (const result of [units, academicYears, teachers]) {
    if (result.error) throw result.error;
  }

  return {
    units: (units.data ?? []).map((row) => ({
      id: row.id as string,
      code: row.code as string,
      name: row.name as string,
    })),
    academicYears: (academicYears.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      isActive: Boolean(row.is_active),
    })),
    teachers: (teachers.data ?? []).map((row) => ({
      id: row.id as string,
      full_name: row.full_name as string,
    })),
  };
}

export type ClassInput = {
  name: string;
  unit_id: string;
  academic_year_id: string;
  capacity?: number | null;
  wali_kelas_id?: string | null;
};

export async function createClass(input: ClassInput): Promise<void> {
  const { error } = await supabase.from("classes").insert(input);
  if (error) throw error;
}

export async function updateClass(id: string, input: ClassInput): Promise<void> {
  const { error } = await supabase.from("classes").update(input).eq("id", id);
  if (error) throw error;
}

/**
 * Deleting a class detaches, not deletes: `students.class_id` is `set null` on
 * delete, so roster members survive without a class. The page's confirm dialog
 * states this before the action runs.
 */
export async function deleteClass(id: string): Promise<void> {
  const { error } = await supabase.from("classes").delete().eq("id", id);
  if (error) throw error;
}
