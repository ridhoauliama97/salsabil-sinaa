import { escapeLogicTreeTerm } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";

/**
 * Data access for the Ustadz/Ustadzah module (SPEC §5.3).
 *
 * Mirrors the Santri module's shape (`src/features/santri/api.ts`): server-side
 * filtering, sorting and pagination happen in Postgres so the browser never
 * downloads the whole table (SPEC §7).
 */

/** Shape returned by `listTeachers`, as handed to components. */
export interface TeacherRow {
  id: string;
  /** Auth user linked to this teacher, when the person also signs in. */
  user_id: string | null;
  full_name: string;
  gender: "L" | "P" | null;
  phone: string | null;
  photo_url: string | null;
  title: string | null;
  /** Areas taught, e.g. Tahfiz, Iqra, Fiqih. */
  expertise: string[];
  bio: string | null;
  is_active: boolean;
}

export interface TeacherListFilters {
  search?: string;
  status?: "aktif" | "nonaktif" | "all";
  page?: number;
  pageSize?: number;
  sortColumn?: "full_name" | "title" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface TeacherListResult {
  rows: TeacherRow[];
  /** Total matching the filters, ignoring pagination. */
  total: number;
}

const SELECT = `
  id, user_id, full_name, gender, phone, photo_url, title, expertise, bio, is_active
`;

/**
 * A row as the untyped Supabase client hands it over: every column is `any`.
 * Casts into this type need `as unknown as RawRow`, because supabase-js types a
 * dynamic `select()` result as a parser error rather than as rows. Replaced by
 * generated `Database` types when they land.
 */
type RawRow = Record<string, unknown>;

/**
 * Normalise a raw PostgREST row into `TeacherRow`.
 *
 * The mapping is explicit rather than a cast, so the shape stays honest if the
 * select ever changes.
 */
function toTeacherRow(row: RawRow): TeacherRow {
  return {
    id: row.id as string,
    user_id: (row.user_id ?? null) as string | null,
    full_name: row.full_name as string,
    gender: (row.gender ?? null) as "L" | "P" | null,
    phone: (row.phone ?? null) as string | null,
    photo_url: (row.photo_url ?? null) as string | null,
    title: (row.title ?? null) as string | null,
    expertise: Array.isArray(row.expertise) ? (row.expertise as string[]) : [],
    bio: (row.bio ?? null) as string | null,
    is_active: Boolean(row.is_active),
  };
}

export async function listTeachers(filters: TeacherListFilters): Promise<TeacherListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("teachers")
    .select(SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "full_name", { ascending: filters.sortDirection !== "desc" })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = `%${escapeLogicTreeTerm(filters.search.trim())}%`;
    // or(...) rather than and(...): a name, phone or title hit should match either.
    query = query.or(`full_name.ilike.${term},phone.ilike.${term},title.ilike.${term}`);
  }

  if (filters.status === "aktif") {
    query = query.eq("is_active", true);
  } else if (filters.status === "nonaktif") {
    query = query.eq("is_active", false);
  }

  const { data, count, error } = await query;
  if (error) throw error;

  const rows = (data ?? []).map((row) => toTeacherRow(row as unknown as RawRow));

  return { rows, total: count ?? 0 };
}

/** One teacher by id, for the detail view. Null when not found or not visible. */
export async function fetchTeacher(teacherId: string): Promise<TeacherRow | null> {
  const { data, error } = await supabase
    .from("teachers")
    .select(SELECT)
    .eq("id", teacherId)
    .maybeSingle();

  if (error) throw error;
  return data ? toTeacherRow(data as unknown as RawRow) : null;
}

export type TeacherInput = {
  full_name: string;
  gender?: "L" | "P" | null;
  phone?: string | null;
  photo_url?: string | null;
  title?: string | null;
  expertise?: string[];
  bio?: string | null;
  is_active: boolean;
};

export async function createTeacher(input: TeacherInput): Promise<void> {
  const { error } = await supabase.from("teachers").insert(input);
  if (error) throw error;
}

export async function updateTeacher(id: string, input: Partial<TeacherInput>): Promise<void> {
  const { error } = await supabase.from("teachers").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteTeacher(id: string): Promise<void> {
  const { error } = await supabase.from("teachers").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Patch only the photo column.
 *
 * Deliberately not routed through `updateTeacher`: that takes a full
 * `TeacherInput`, so reusing it here would require sending identity fields the
 * caller does not have — and any placeholder value would overwrite real data.
 */
export async function setTeacherPhoto(id: string, photoUrl: string | null): Promise<void> {
  const { error } = await supabase.from("teachers").update({ photo_url: photoUrl }).eq("id", id);
  if (error) throw error;
}

export const TEACHER_PHOTO_BUCKET = "teacher-photos";

/**
 * Upload a teacher photo. The file is compressed to WebP before it gets here
 * (see `src/lib/image.ts`), so the object stays small.
 */
export async function uploadTeacherPhoto(teacherId: string, file: File): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${teacherId}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from(TEACHER_PHOTO_BUCKET)
    .upload(path, file, { cacheControl: "3600", upsert: true });

  if (error) throw error;

  const { data } = supabase.storage.from(TEACHER_PHOTO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function removeTeacherPhoto(photoUrl: string): Promise<void> {
  const prefix = `/storage/v1/object/public/${TEACHER_PHOTO_BUCKET}/`;
  if (!photoUrl.includes(prefix)) return;
  const path = photoUrl.slice(photoUrl.indexOf(prefix) + prefix.length);
  await supabase.storage.from(TEACHER_PHOTO_BUCKET).remove([path]);
}
