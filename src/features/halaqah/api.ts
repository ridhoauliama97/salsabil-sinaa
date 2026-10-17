import { escapeLogicTreeTerm } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";

/**
 * Data access for the Halaqah module (SPEC §5.5).
 *
 * Same shape as the other admin modules: the list is filtered, sorted and
 * paginated in Postgres (SPEC §7), and detail views fetch by id.
 *
 * Membership policy: `halaqah_members` has `joined_at`/`left_at`, but the table's
 * unique (halaqah_id, student_id) constraint makes re-adding a departed member
 * impossible unless the old row is deleted. Removal therefore deletes the row, so
 * `halaqah_members ( count )` in the list select equals the current member count.
 */

export interface HalaqahRow {
  id: string;
  name: string;
  capacity: number | null;
  room: string | null;
  is_active: boolean;
  unit_id: string | null;
  academic_year_id: string | null;
  musyrif_id: string | null;
  unit: { id: string; code: string; name: string } | null;
  academicYear: { id: string; name: string } | null;
  musyrif: { id: string; full_name: string } | null;
  /** Current members. Rows are deleted on removal, so this is live, not total. */
  memberCount: number;
}

export interface HalaqahListFilters {
  search?: string;
  unitId?: string;
  academicYearId?: string;
  status?: "aktif" | "nonaktif" | "all";
  page?: number;
  pageSize?: number;
  sortColumn?: "name" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface HalaqahListResult {
  rows: HalaqahRow[];
  /** Total matching the filters, ignoring pagination. */
  total: number;
}

/**
 * Embed names are unambiguous: halaqah has exactly one FK to each target. The
 * members count is a PostgREST aggregate on the relation.
 */
const SELECT = `
  id, name, capacity, room, is_active, unit_id, academic_year_id, musyrif_id,
  units ( id, code, name ),
  academic_years ( id, name ),
  teachers ( id, full_name ),
  halaqah_members ( count )
`;

/** PostgREST wraps every embedded relation in an array, possibly nested. */
type Relation<T> = T | T[] | null | undefined;

function one<T>(value: Relation<T>): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/** A row as the untyped Supabase client hands it over: every column is `any`. */
type RawRow = Record<string, unknown>;

/**
 * Normalise a raw PostgREST row into `HalaqahRow`.
 *
 * The mapping is explicit rather than a cast, so the shape stays honest if the
 * select ever changes.
 */
function toHalaqahRow(row: RawRow): HalaqahRow {
  const unit = one<{ id: string; code: string; name: string }>(row.units as never);
  const academicYear = one<{ id: string; name: string }>(row.academic_years as never);
  const musyrif = one<{ id: string; full_name: string }>(row.teachers as never);
  const members = one<{ count: number | null }>(row.halaqah_members as never);

  return {
    id: row.id as string,
    name: row.name as string,
    capacity: (row.capacity ?? null) as number | null,
    room: (row.room ?? null) as string | null,
    is_active: Boolean(row.is_active),
    unit_id: (row.unit_id ?? null) as string | null,
    academic_year_id: (row.academic_year_id ?? null) as string | null,
    musyrif_id: (row.musyrif_id ?? null) as string | null,
    unit,
    academicYear,
    musyrif,
    memberCount: Number(members?.count ?? 0),
  };
}

export async function listHalaqah(filters: HalaqahListFilters): Promise<HalaqahListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("halaqah")
    .select(SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "name", { ascending: filters.sortDirection !== "desc" })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = `%${escapeLogicTreeTerm(filters.search.trim())}%`;
    query = query.or(`name.ilike.${term},room.ilike.${term}`);
  }

  if (filters.unitId) {
    // A real column, not a doubly-nested embed — see the Santri module's notes.
    query = query.eq("unit_id", filters.unitId);
  }

  if (filters.academicYearId) {
    query = query.eq("academic_year_id", filters.academicYearId);
  }

  if (filters.status === "aktif") {
    query = query.eq("is_active", true);
  } else if (filters.status === "nonaktif") {
    query = query.eq("is_active", false);
  }

  const { data, count, error } = await query;
  if (error) throw error;

  const rows = (data ?? []).map((row) => toHalaqahRow(row as unknown as RawRow));

  return { rows, total: count ?? 0 };
}

/** One halaqah by id, for the detail view. Null when not found or not visible. */
export async function fetchHalaqah(halaqahId: string): Promise<HalaqahRow | null> {
  const { data, error } = await supabase
    .from("halaqah")
    .select(SELECT)
    .eq("id", halaqahId)
    .maybeSingle();

  if (error) throw error;
  return data ? toHalaqahRow(data as unknown as RawRow) : null;
}

/** One member row as handed to the detail dialog. */
export interface HalaqahMember {
  id: string;
  joined_at: string | null;
  student: {
    id: string;
    nis: string;
    full_name: string;
    photo_url: string | null;
    status: "aktif" | "lulus" | "nonaktif";
  };
}

/**
 * Members of one halaqah.
 *
 * Reads through the membership join so joining and leaving dates travel with
 * each Santri without a second round trip.
 */
export async function fetchHalaqahMembers(halaqahId: string): Promise<HalaqahMember[]> {
  const { data, error } = await supabase
    .from("halaqah_members")
    .select("id, joined_at, students ( id, nis, full_name, photo_url, status )")
    .eq("halaqah_id", halaqahId)
    .order("joined_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => {
    const student = one<{
      id: string;
      nis: string;
      full_name: string;
      photo_url: string | null;
      status: HalaqahMember["student"]["status"];
    }>(row.students as never);

    return {
      id: row.id as string,
      joined_at: (row.joined_at ?? null) as string | null,
      student: student ?? {
        id: "",
        nis: "-",
        full_name: "-",
        photo_url: null,
        status: "aktif" as const,
      },
    };
  });
}

/** Everything a create/edit form needs: units, academic years, teachers. */
export interface HalaqahFormOptions {
  units: { id: string; code: string; name: string }[];
  academicYears: { id: string; name: string; isActive: boolean }[];
  teachers: { id: string; full_name: string }[];
}

export async function fetchHalaqahFormOptions(): Promise<HalaqahFormOptions> {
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

/**
 * Candidate members for the add-member select.
 *
 *.Fetches a bounded roster and lets the dialog filter out existing members; a
 * real "not already a member" join would need PostgREST inverted-join semantics,
 * which the embed-filter notes in AGENTS.md advise for the members list only.
 */
export async function fetchHalaqahCandidates(): Promise<
  { id: string; nis: string; full_name: string }[]
> {
  const { data, error } = await supabase
    .from("students")
    .select("id, nis, full_name")
    .order("full_name")
    .limit(500);

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id as string,
    nis: row.nis as string,
    full_name: row.full_name as string,
  }));
}

export type HalaqahInput = {
  name: string;
  unit_id?: string | null;
  academic_year_id?: string | null;
  musyrif_id?: string | null;
  capacity?: number | null;
  room?: string | null;
  is_active: boolean;
};

export async function createHalaqah(input: HalaqahInput): Promise<void> {
  const { error } = await supabase.from("halaqah").insert(input);
  if (error) throw error;
}

export async function updateHalaqah(id: string, input: Partial<HalaqahInput>): Promise<void> {
  const { error } = await supabase.from("halaqah").update(input).eq("id", id);
  if (error) throw error;
}

/**
 * Deleting a halaqah cascades to its membership rows (SPEC §5.5). Memorization
 * records reference the halaqah through students, not through this row.
 */
export async function deleteHalaqah(id: string): Promise<void> {
  const { error } = await supabase.from("halaqah").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Assign a Santri to a halaqah. A duplicate raises `halaqah_members_unique`,
 * which the caller surfaces as "sudah menjadi anggota".
 */
export async function addHalaqahMember(halaqahId: string, studentId: string): Promise<void> {
  const { error } = await supabase
    .from("halaqah_members")
    .insert({ halaqah_id: halaqahId, student_id: studentId });
  if (error) throw error;
}

/** Remove a Santri from a halaqah by deleting the membership row. */
export async function removeHalaqahMember(memberId: string): Promise<void> {
  const { error } = await supabase.from("halaqah_members").delete().eq("id", memberId);
  if (error) throw error;
}
