import { escapeLogicTreeTerm } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";
import type { AttendanceStatus, StudentStatus } from "@/types/common";

/**
 * Data access for the Santri module (SPEC §5.2).
 *
 * All listing is server-side: filtering, sorting and pagination happen in
 * Postgres so a largeSantri table never ships to the browser (SPEC §7).
 */

/** Shape returned by `listStudents`, with class/unit denormalised for filtering. */
export interface StudentRow {
  id: string;
  nis: string;
  full_name: string;
  nickname: string | null;
  gender: "L" | "P";
  birth_place: string | null;
  birth_date: string | null;
  photo_url: string | null;
  address: string | null;
  status: StudentStatus;
  graduation_date: string | null;
  notes: string | null;
  class_id: string | null;
  academic_year_id: string | null;
  classes: {
    id: string;
    name: string;
    units: { id: string; code: string; name: string } | null;
  } | null;
}

export interface StudentListFilters {
  search?: string;
  /**
   * Class ids to restrict the list to. Callers pass the classes of the selected
   * unit — see the note on `classIds` in `listStudents` for why this is not a
   * filter on `classes.units.code`.
   */
  classIds?: string[];
  status?: StudentStatus | "all";
  /** Academic year UUID. */
  academicYearId?: string;
  halaqahId?: string;
  page?: number;
  pageSize?: number;
  sortColumn?: "full_name" | "nis" | "created_at" | "status";
  sortDirection?: "asc" | "desc";
}

export interface StudentListResult {
  rows: StudentRow[];
  /** Total matching the filters, ignoring pagination. */
  total: number;
}

const SELECT = `
  id, nis, full_name, nickname, gender, birth_place, birth_date, photo_url,
  address, status, graduation_date, notes, class_id, academic_year_id,
  classes ( id, name, units ( id, code, name ) )
`;

/**
 * Halaqah membership is many-to-many, so filtering on it needs the embed present
 * in the select — PostgREST rejects a filter on a relation it was not asked for
 * (PGRST108). The embed is added only when that filter is active, because it
 * otherwise ships an extra array on every row.
 */
const HALAQAH_SELECT = `, halaqah_members!inner ( halaqah_id )`;

/**
 * PostgREST returns an embedded relation as an array (and an empty array when
 * the relation is absent), so every joined value is normalised through this
 * before it is handed to a component.
 */
/** PostgREST wraps every embedded relation in an array, possibly nested. */
type Relation<T> = T | T[] | null | undefined;

function one<T>(value: T | T[] | null | undefined): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

interface UnitRef {
  id: string;
  code: string;
  name: string;
}

/**
 * A row as the untyped Supabase client hands it over: every column is `any` and
 * joined relations are arrays. Casts into this type need `as unknown as RawRow`,
 * because supabase-js types a dynamic `select()` result as a parser error rather
 * than as rows. Replaces this with generated `Database` types when they land.
 */
type RawRow = Record<string, unknown>;

/**
 * Normalise a raw PostgREST row into `StudentRow`.
 *
 * The mapping is explicit rather than a cast, so the shape stays honest if the
 * select ever changes.
 */
function toStudentRow(row: RawRow): StudentRow {
  const joined = one<{ id: string; name: string; units: Relation<UnitRef> }>(row.classes as never);
  const unit = one<UnitRef>(joined?.units ?? null);

  return {
    id: row.id as string,
    nis: row.nis as string,
    full_name: row.full_name as string,
    nickname: (row.nickname ?? null) as string | null,
    gender: row.gender as "L" | "P",
    birth_place: (row.birth_place ?? null) as string | null,
    birth_date: (row.birth_date ?? null) as string | null,
    photo_url: (row.photo_url ?? null) as string | null,
    address: (row.address ?? null) as string | null,
    status: row.status as StudentStatus,
    graduation_date: (row.graduation_date ?? null) as string | null,
    notes: (row.notes ?? null) as string | null,
    class_id: (row.class_id ?? null) as string | null,
    academic_year_id: (row.academic_year_id ?? null) as string | null,
    classes: joined ? { id: joined.id, name: joined.name, units: unit } : null,
  };
}

export async function listStudents(filters: StudentListFilters): Promise<StudentListResult> {
  // An empty class list means the selected unit genuinely has no classes, so
  // nothing can match. Short-circuit before building a query: `.in("col", [])`
  // is a syntax error in PostgREST, and treating it as "no filter" would show
  // every Santri.
  if (filters.classIds && filters.classIds.length === 0) {
    return { rows: [], total: 0 };
  }

  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("students")
    .select(filters.halaqahId ? `${SELECT}${HALAQAH_SELECT}` : SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "full_name", { ascending: filters.sortDirection !== "desc" })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = `%${escapeLogicTreeTerm(filters.search.trim())}%`;
    // or(...) rather than and(...): a name or NIS hit should match either.
    query = query.or(`full_name.ilike.${term},nickname.ilike.${term},nis.ilike.${term}`);
  }

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  if (filters.classIds) {
    // Resolve the unit to its class ids and filter on a real column.
    //
    // `.eq("classes.units.code", …)` looks right but does NOT work: PostgREST
    // ignores a filter on a doubly-nested embed and returns every row with no
    // error, so the filter silently did nothing. Same trap for `units.code` on
    // the `classes` query. Filtering `class_id in (…)` actually constrains the
    // row, and still lets Postgres do the counting and paging.
    query = query.in("class_id", filters.classIds);
  }

  if (filters.academicYearId) {
    query = query.eq("academic_year_id", filters.academicYearId);
  }

  if (filters.halaqahId) {
    query = query.eq("halaqah_members.halaqah_id", filters.halaqahId);
  }

  const { data, count, error } = await query;
  if (error) throw error;

  const rows = (data ?? []).map((row) => toStudentRow(row as unknown as RawRow));

  return { rows, total: count ?? 0 };
}

/** One student by id, for the detail view. Null when not found or not visible. */
export async function fetchStudent(studentId: string): Promise<StudentRow | null> {
  const { data, error } = await supabase
    .from("students")
    .select(SELECT)
    .eq("id", studentId)
    .maybeSingle();

  if (error) throw error;
  return data ? toStudentRow(data as unknown as RawRow) : null;
}

/** Everything a create/edit form needs: units, classes, halaqah, years. */
export interface StudentFormOptions {
  units: { id: string; code: string; name: string }[];
  classes: { id: string; name: string; unitCode: string; unitLabel: string; academicYearId: string | null }[];
  halaqah: { id: string; name: string }[];
  academicYears: { id: string; name: string; isActive: boolean }[];
}

export async function fetchStudentFormOptions(): Promise<StudentFormOptions> {
  const [units, classes, halaqah, academicYears] = await Promise.all([
    supabase.from("units").select("id, code, name").order("code"),
    supabase.from("classes").select("id, name, unit_id, academic_year_id").order("name"),
    supabase.from("halaqah").select("id, name").eq("is_active", true).order("name"),
    supabase.from("academic_years").select("id, name, is_active").order("start_date", {
      ascending: false,
    }),
  ]);

  for (const result of [units, classes, halaqah, academicYears]) {
    if (result.error) throw result.error;
  }

  return {
    units: (units.data ?? []).map((row) => ({
      id: row.id as string,
      code: row.code as string,
      name: row.name as string,
    })),
    classes: (classes.data ?? []).map((row) => {
      const unitCode = (units.data?.find((u) => u.id === row.unit_id)?.code as string | undefined) ?? "";
      return {
        id: row.id as string,
        name: row.name as string,
        unitCode,
        unitLabel: unitCode ? `${unitCode} : ${row.name}` : (row.name as string),
        academicYearId: (row.academic_year_id ?? null) as string | null,
      };
    }),
    halaqah: (halaqah.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
    })),
    academicYears: (academicYears.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      isActive: Boolean(row.is_active),
    })),
  };
}

export type StudentInput = {
  nis: string;
  full_name: string;
  nickname?: string | null;
  gender: "L" | "P";
  birth_place?: string | null;
  birth_date?: string | null;
  photo_url?: string | null;
  address?: string | null;
  status: StudentStatus;
  class_id?: string | null;
  academic_year_id?: string | null;
  notes?: string | null;
};

export async function createStudent(input: StudentInput): Promise<void> {
  const { error } = await supabase.from("students").insert(input);
  if (error) throw error;
}

export async function updateStudent(id: string, input: StudentInput): Promise<void> {
  const { error } = await supabase.from("students").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteStudent(id: string): Promise<void> {
  const { error } = await supabase.from("students").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Patch only the photo column.
 *
 * Deliberately not routed through `updateStudent`: that takes a full
 * `StudentInput`, so reusing it here would require sending identity fields the
 * caller does not have — and any placeholder value would overwrite real data.
 */
export async function setStudentPhoto(id: string, photoUrl: string | null): Promise<void> {
  const { error } = await supabase.from("students").update({ photo_url: photoUrl }).eq("id", id);
  if (error) throw error;
}

export interface GuardianLink {
  id: string;
  is_primary: boolean;
  guardians: { id: string; full_name: string; phone: string | null; relation: string | null };
}

/** Wali linked to a Santri, for the detail view (SPEC §5.2). */
export async function fetchStudentGuardians(studentId: string): Promise<GuardianLink[]> {
  const { data, error } = await supabase
    .from("student_guardians")
    .select("id, is_primary, guardians ( id, full_name, phone, relation )")
    .eq("student_id", studentId)
    .order("is_primary", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => {
    const guardian = one<{
      id: string;
      full_name: string;
      phone: string | null;
      relation: string | null;
    }>(row.guardians);
    return {
      id: row.id as string,
      is_primary: Boolean(row.is_primary),
      guardians: guardian ?? { id: "", full_name: "-", phone: null, relation: null },
    };
  });
}

export const STUDENT_PHOTO_BUCKET = "student-photos";

/**
 * Upload a Santri photo. The file is compressed to WebP before it gets here
 * (see `src/lib/image.ts`), so the object stays small.
 */
export async function uploadStudentPhoto(studentId: string, file: File): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${studentId}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from(STUDENT_PHOTO_BUCKET)
    .upload(path, file, { cacheControl: "3600", upsert: true });

  if (error) throw error;

  const { data } = supabase.storage.from(STUDENT_PHOTO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function removeStudentPhoto(photoUrl: string): Promise<void> {
  const prefix = `/storage/v1/object/public/${STUDENT_PHOTO_BUCKET}/`;
  if (!photoUrl.includes(prefix)) return;
  const path = photoUrl.slice(photoUrl.indexOf(prefix) + prefix.length);
  await supabase.storage.from(STUDENT_PHOTO_BUCKET).remove([path]);
}

export type { AttendanceStatus };
