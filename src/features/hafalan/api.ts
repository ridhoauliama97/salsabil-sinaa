import { escapeLogicTreeTerm, SEARCH_ID_LIMIT } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";

import type { MemorizationQuality, MemorizationType } from "@/types/common";

/**
 * Data access for the Hafalan module (SPEC §5.6).
 *
 * Setoran rows are written one at a time (fast entry: Santri → surah → ayat
 * range → status → simpan), so the create/update/delete verbs stay singular,
 * while the progress and recap views read larger windows and aggregate
 * client-side over a bounded result.
 */

export interface SetoranRow {
  id: string;
  student_id: string;
  halaqah_id: string | null;
  surah_id: number;
  type: MemorizationType;
  quality: MemorizationQuality | null;
  from_ayah: number;
  to_ayah: number;
  juz: number | null;
  record_date: string;
  recorded_by: string | null;
  notes: string | null;
  student: { id: string; nis: string; full_name: string } | null;
  halaqah: { id: string; name: string } | null;
  surah: { id: number; arabic_name: string; latin_name: string } | null;
  recorder: { id: string; full_name: string } | null;
}

export interface SetoranListFilters {
  /** Matches Santri name or surah latin name (first-level embeds). */
  search?: string;
  halaqahId?: string;
  type?: MemorizationType;
  quality?: MemorizationQuality;
  /** Inclusive `YYYY-MM-DD` bounds on `record_date`. */
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
  sortColumn?: "record_date" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface SetoranListResult {
  rows: SetoranRow[];
  /** Total matching the filters, ignoring pagination. */
  total: number;
}

export interface SetoranInput {
  student_id: string;
  halaqah_id?: string | null;
  surah_id: number;
  type: MemorizationType;
  quality: MemorizationQuality;
  from_ayah: number;
  to_ayah: number;
  juz?: number | null;
  record_date: string;
  recorded_by?: string | null;
  notes?: string | null;
}

const SELECT = `
  id, student_id, halaqah_id, surah_id, type, quality, from_ayah, to_ayah, juz,
  record_date, recorded_by, notes,
  students ( id, nis, full_name ),
  halaqah ( id, name ),
  surahs ( id, arabic_name, latin_name ),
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

function toSetoranRow(row: RawRow): SetoranRow {
  const student = one<{ id: string; nis: string; full_name: string }>(row.students as never);
  const halaqah = one<{ id: string; name: string }>(row.halaqah as never);
  const surah = one<{ id: number; arabic_name: string; latin_name: string }>(row.surahs as never);
  const recorder = one<{ id: string; full_name: string }>(row.teachers as never);

  return {
    id: row.id as string,
    student_id: row.student_id as string,
    halaqah_id: (row.halaqah_id ?? null) as string | null,
    surah_id: row.surah_id as number,
    type: row.type as MemorizationType,
    quality: (row.quality ?? null) as MemorizationQuality | null,
    from_ayah: row.from_ayah as number,
    to_ayah: row.to_ayah as number,
    juz: (row.juz ?? null) as number | null,
    record_date: row.record_date as string,
    recorded_by: (row.recorded_by ?? null) as string | null,
    notes: (row.notes ?? null) as string | null,
    student: student ?? { id: "", nis: "-", full_name: "Santri terhapus" },
    halaqah,
    surah,
    recorder,
  };
}

export async function listSetoran(filters: SetoranListFilters): Promise<SetoranListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("memorization_records")
    .select(SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "record_date", { ascending: filters.sortDirection !== "desc" })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    // PostgREST rejects dotted paths inside `or=()` (PGRST100): the santri and
    // surah hits are resolved to ids first, then their real foreign-key columns
    // take part in the OR.
    const term = escapeLogicTreeTerm(filters.search.trim());
    const [students, surahs] = await Promise.all([
      supabase.from("students").select("id").ilike("full_name", `%${term}%`).limit(SEARCH_ID_LIMIT),
      supabase.from("surahs").select("id").ilike("latin_name", `%${term}%`).limit(SEARCH_ID_LIMIT),
    ]);

    for (const result of [students, surahs]) {
      if (result.error) throw result.error;
    }

    const studentIds = (students.data ?? []).map((row) => row.id as string);
    const surahIds = (surahs.data ?? []).map((row) => row.id as string);
    if (studentIds.length === 0 && surahIds.length === 0) return { rows: [], total: 0 };

    const clauses: string[] = [];
    if (studentIds.length > 0) clauses.push(`student_id.in.(${studentIds.join(",")})`);
    if (surahIds.length > 0) clauses.push(`surah_id.in.(${surahIds.join(",")})`);
    query = query.or(clauses.join(","));
  }

  if (filters.halaqahId) {
    query = query.eq("halaqah_id", filters.halaqahId);
  }

  if (filters.type) {
    query = query.eq("type", filters.type);
  }

  if (filters.quality) {
    query = query.eq("quality", filters.quality);
  }

  if (filters.dateFrom) {
    query = query.gte("record_date", filters.dateFrom);
  }

  if (filters.dateTo) {
    query = query.lte("record_date", filters.dateTo);
  }

  const { data, count, error } = await query;
  if (error) throw error;

  return {
    rows: (data ?? []).map((row) => toSetoranRow(row as unknown as RawRow)),
    total: count ?? 0,
  };
}

export interface SurahOption {
  id: number;
  arabic_name: string;
  latin_name: string;
  ayah_count: number;
}

/** The canonical 114-surah list, cached by the query's staleTime. */
export async function fetchSurahs(): Promise<SurahOption[]> {
  const { data, error } = await supabase
    .from("surahs")
    .select("id, arabic_name, latin_name, ayah_count")
    .order("id");

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id as number,
    arabic_name: row.arabic_name as string,
    latin_name: row.latin_name as string,
    ayah_count: row.ayah_count as number,
  }));
}

export interface SetoranStudentOption {
  id: string;
  nis: string;
  full_name: string;
  /** First active halaqah membership, pre-resolved so the form never needs a second hop. */
  halaqahId: string | null;
  halaqahName: string | null;
}

/** Everything the setoran form and the page filters need: Santri, ustadz, halaqah. */
export async function fetchSetoranFormOptions(): Promise<{
  students: SetoranStudentOption[];
  teachers: { id: string; full_name: string }[];
  /**
   * Every active halaqah, straight from the table. The page filters must list
   * all of them (issue #4): deriving the list from student memberships or from
   * the month's recap rows hides halaqah with no members or no setoran yet —
   * exactly the ones a filter needs to reach.
   */
  halaqah: { id: string; name: string }[];
}> {
  const [students, teachers, halaqah] = await Promise.all([
    supabase
      .from("students")
      .select("id, nis, full_name, halaqah_members!inner ( halaqah_id, halaqah ( id, name ) )")
      .eq("status", "aktif")
      .order("full_name"),
    supabase.from("teachers").select("id, full_name").eq("is_active", true).order("full_name"),
    supabase.from("halaqah").select("id, name").eq("is_active", true).order("name"),
  ]);

  for (const result of [students, teachers, halaqah]) {
    if (result.error) throw result.error;
  }

  return {
    students: (students.data ?? []).map((row) => {
      const membership = one<{
        halaqah_id: string;
        halaqah: { id: string; name: string };
      }>((row.halaqah_members as never) ?? []);
      const halaqah = membership
        ? one<{ id: string; name: string }>(membership.halaqah as never)
        : null;

      return {
        id: row.id as string,
        nis: row.nis as string,
        full_name: row.full_name as string,
        halaqahId: membership?.halaqah_id ?? null,
        halaqahName: halaqah?.name ?? null,
      };
    }),
    teachers: (teachers.data ?? []).map((row) => ({
      id: row.id as string,
      full_name: row.full_name as string,
    })),
    halaqah: (halaqah.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
    })),
  };
}

export async function createSetoran(input: SetoranInput): Promise<void> {
  const { error } = await supabase.from("memorization_records").insert(input);
  if (error) throw error;
}

export async function updateSetoran(id: string, input: SetoranInput): Promise<void> {
  const { error } = await supabase.from("memorization_records").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteSetoran(id: string): Promise<void> {
  const { error } = await supabase.from("memorization_records").delete().eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Per-santri progress (SPEC §5.6)
// ---------------------------------------------------------------------------

export interface SurahProgress {
  surahId: number;
  /** `selesai` when a lancar/cukup record exists for this surah. */
  status: "selesai" | "berjalan" | "belum";
  bestQuality: MemorizationQuality | null;
  lastDate: string | null;
  /** Furthest ayah reached with a passing record. */
  ayahReached: number;
}

export interface HafalanTarget {
  id: string;
  target_juz: number;
  target_ayat: number | null;
  start_date: string;
  due_date: string | null;
  notes: string | null;
}

export interface StudentProgress {
  student: {
    id: string;
    nis: string;
    full_name: string;
    photo_url: string | null;
    className: string | null;
  };
  target: HafalanTarget | null;
  /** Distinct juz with at least one lancar/cukup record. */
  completedJuz: number;
  totalSetoran: number;
  /** Distinct surahs with a lancar/cukup record. */
  completedSurah: number;
  surahProgress: Record<number, SurahProgress>;
  history: SetoranRow[];
}

const PASSING: MemorizationQuality[] = ["lancar", "cukup"];

/**
 * Everything the per-santri progress view renders (SPEC §5.6).
 *
 * The surah checklist is computed client-side over a bounded window (300 most
 * recent records): "completed juz" is a distinct count over passing records,
 * which stays cheap even when a santri has years of history.
 */
export async function fetchStudentProgress(studentId: string): Promise<StudentProgress | null> {
  const [studentResult, targetResult, recordsResult] = await Promise.all([
    supabase
      .from("students")
      .select("id, nis, full_name, photo_url, status, classes ( id, name )")
      .eq("id", studentId)
      .maybeSingle(),
    supabase
      .from("memorization_targets")
      .select("id, target_juz, target_ayat, start_date, due_date, notes")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false })
      .limit(1),
    supabase
      .from("memorization_records")
      .select(
        `id, halaqah_id, surah_id, type, quality, from_ayah, to_ayah, juz, record_date, recorded_by, notes,
         surahs ( id, arabic_name, latin_name )`,
      )
      .eq("student_id", studentId)
      .order("record_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(300),
  ]);

  for (const result of [studentResult, targetResult, recordsResult]) {
    if (result.error) throw result.error;
  }

  if (!studentResult.data) return null;

  const student = studentResult.data;
  const className = one<{ id: string; name: string }>(student.classes as never)?.name ?? null;

  const history = (recordsResult.data ?? []).map((row) => {
    const surah = one<{ id: number; arabic_name: string; latin_name: string }>(row.surahs as never);
    return {
      id: row.id as string,
      student_id: studentId,
      halaqah_id: (row.halaqah_id ?? null) as string | null,
      surah_id: row.surah_id as number,
      type: row.type as MemorizationType,
      quality: (row.quality ?? null) as MemorizationQuality | null,
      from_ayah: row.from_ayah as number,
      to_ayah: row.to_ayah as number,
      juz: (row.juz ?? null) as number | null,
      record_date: row.record_date as string,
      recorded_by: (row.recorded_by ?? null) as string | null,
      notes: (row.notes ?? null) as string | null,
      student: null,
      halaqah: null,
      surah,
      recorder: null,
    } satisfies SetoranRow;
  });

  const surahProgress: Record<number, SurahProgress> = {};
  const completedJuz = new Set<number>();

  for (const record of history) {
    const entry: SurahProgress = surahProgress[record.surah_id] ?? {
      surahId: record.surah_id,
      status: "belum",
      bestQuality: null,
      lastDate: null,
      ayahReached: 0,
    };

    if (!entry.lastDate || record.record_date > entry.lastDate) {
      entry.lastDate = record.record_date;
    }

    if (record.quality && PASSING.includes(record.quality)) {
      entry.status = "selesai";
      entry.ayahReached = Math.max(entry.ayahReached, record.to_ayah);
      if (record.juz) completedJuz.add(record.juz);
    } else if (entry.status === "belum") {
      entry.status = "berjalan";
    }

    // Rank qualities so the chip shows the best one: lancar > cukup > perlu_diulang.
    const rank: Record<MemorizationQuality, number> = {
      perlu_diulang: 1,
      cukup: 2,
      lancar: 3,
    };
    if (record.quality && (!entry.bestQuality || rank[record.quality] > rank[entry.bestQuality])) {
      entry.bestQuality = record.quality;
    }

    surahProgress[record.surah_id] = entry;
  }

  return {
    student: {
      id: student.id as string,
      nis: student.nis as string,
      full_name: student.full_name as string,
      photo_url: (student.photo_url || null) as string | null,
      className,
    },
    target: targetResult.data?.[0]
      ? {
          id: targetResult.data[0].id as string,
          target_juz: targetResult.data[0].target_juz as number,
          target_ayat: (targetResult.data[0].target_ayat ?? null) as number | null,
          start_date: targetResult.data[0].start_date as string,
          due_date: (targetResult.data[0].due_date ?? null) as string | null,
          notes: (targetResult.data[0].notes ?? null) as string | null,
        }
      : null,
    completedJuz: completedJuz.size,
    totalSetoran: history.length,
    completedSurah: Object.values(surahProgress).filter((s) => s.status === "selesai").length,
    surahProgress,
    history: history.slice(0, 30),
  };
}

// ---------------------------------------------------------------------------
// Recap per halaqah per bulan (SPEC §5.6)
// ---------------------------------------------------------------------------

export interface HalaqahRecapRow {
  halaqahId: string;
  halaqahName: string;
  /** Distinct Santri with at least one setoran in the month. */
  activeStudents: number;
  total: number;
  ziyadah: number;
  murojaah: number;
  tilawah: number;
  lancar: number;
  cukup: number;
  perluDiulang: number;
}

/**
 * Setoran counts per halaqah for one calendar month (`YYYY-MM`).
 *
 * The rows are fetched with their counts left to the client: a school has a
 * handful of halaqah and a few hundred setoran per month, far below the point
 * where a Postgres-side aggregate function would earn its keep.
 */
export async function fetchHalaqahRecap(
  month: string,
  halaqahId?: string,
): Promise<HalaqahRecapRow[]> {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  const dateTo = `${month}-${String(lastDay).padStart(2, "0")}`;

  let query = supabase
    .from("memorization_records")
    .select("halaqah_id, type, quality, student_id, halaqah ( id, name )")
    .gte("record_date", `${month}-01`)
    .lte("record_date", dateTo);

  if (halaqahId) {
    query = query.eq("halaqah_id", halaqahId);
  }

  // Limit stays last: it terminates the builder chain, so any filter after it
  // would hit a resolved Promise instead of the query builder.
  query = query.limit(5000);

  const { data, error } = await query;
  if (error) throw error;

  const byHalaqah = new Map<string, HalaqahRecapRow & { students: Set<string> }>();

  for (const row of data ?? []) {
    const halaqah = one<{ id: string; name: string }>(row.halaqah as never);
    if (!halaqah) continue;

    const key = halaqah.id;
    const entry =
      byHalaqah.get(key) ??
      ({
        halaqahId: halaqah.id,
        halaqahName: halaqah.name,
        activeStudents: 0,
        total: 0,
        ziyadah: 0,
        murojaah: 0,
        tilawah: 0,
        lancar: 0,
        cukup: 0,
        perluDiulang: 0,
        students: new Set<string>(),
      } satisfies HalaqahRecapRow & { students: Set<string> });

    entry.total += 1;
    if (row.type === "ziyadah") entry.ziyadah += 1;
    else if (row.type === "murojaah") entry.murojaah += 1;
    else entry.tilawah += 1;

    if (row.quality === "lancar") entry.lancar += 1;
    else if (row.quality === "cukup") entry.cukup += 1;
    else entry.perluDiulang += 1;

    const studentId = row.student_id as string;
    if (!entry.students.has(studentId)) {
      entry.students.add(studentId);
      entry.activeStudents += 1;
    }

    byHalaqah.set(key, entry);
  }

  return [...byHalaqah.values()].map(({ students: _students, ...row }) => row);
}

// ---------------------------------------------------------------------------
// Target hafalan per santri (SPEC §5.6)
// ---------------------------------------------------------------------------

export async function createTarget(input: {
  student_id: string;
  target_juz: number;
  target_ayat?: number | null;
  start_date?: string | null;
  due_date?: string | null;
  notes?: string | null;
}): Promise<void> {
  const { error } = await supabase.from("memorization_targets").insert(input);
  if (error) throw error;
}

export async function updateTarget(
  id: string,
  input: {
    target_juz: number;
    target_ayat?: number | null;
    start_date?: string | null;
    due_date?: string | null;
    notes?: string | null;
  },
): Promise<void> {
  const { error } = await supabase.from("memorization_targets").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteTarget(id: string): Promise<void> {
  const { error } = await supabase.from("memorization_targets").delete().eq("id", id);
  if (error) throw error;
}
