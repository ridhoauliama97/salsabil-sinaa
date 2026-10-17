import { escapeLogicTreeTerm } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";
import type { AdmissionStatus } from "@/types/common";

/**
 * Data access for the PPDB module (SPEC §5.12): reviewing online registrations
 * and converting an accepted applicant into a Santri.
 *
 * The listing pattern (server-side search/filter/sort/page) mirrors the Santri
 * and Ustadz modules.
 */

export const ADMISSION_STATUS_FILTER_LABELS = {
  all: "Semua status",
  baru: "Baru",
  diproses: "Diproses",
  diterima: "Diterima",
  ditolak: "Ditolak",
} as const;
export type AdmissionStatusFilter = keyof typeof ADMISSION_STATUS_FILTER_LABELS;

/** Wali relation values accepted by `guardians.relation` (migration 0003). */
export type GuardianRelation = "Ayah" | "Ibu" | "Wali";

interface UnitRef {
  id: string;
  code: string;
  name: string;
}

type Relation<T> = T | T[] | null | undefined;

/** Each embedded relation arrives as an array, nested ones included. */
type RawRow = Record<string, unknown>;

function one<T>(value: Relation<T>): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export interface AdmissionRow {
  id: string;
  registration_number: string;
  full_name: string;
  nickname: string | null;
  gender: "L" | "P";
  birth_place: string | null;
  birth_date: string | null;
  previous_school: string | null;
  unit_id: string | null;
  unit: UnitRef | null;
  guardian_name: string;
  guardian_phone: string;
  guardian_email: string | null;
  address: string | null;
  notes: string | null;
  status: AdmissionStatus;
  reviewed_at: string | null;
  reviewedBy: { id: string; full_name: string } | null;
  /** Set once the applicant has been converted into a Santri. */
  student_id: string | null;
  created_at: string;
}

export interface AdmissionListFilters {
  search?: string;
  status?: AdmissionStatusFilter;
  unitId?: string;
  page?: number;
  pageSize?: number;
  sortColumn?: "registration_number" | "full_name" | "status" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface AdmissionListResult {
  rows: AdmissionRow[];
  total: number;
}

const ADMISSION_SELECT = `
  id, registration_number, full_name, nickname, gender, birth_place, birth_date,
  previous_school, unit_id, guardian_name, guardian_phone, guardian_email,
  address, notes, status, reviewed_at, student_id, created_at,
  units ( id, code, name ),
  teachers ( id, full_name )
`;

function toAdmissionRow(row: RawRow): AdmissionRow {
  return {
    id: row.id as string,
    registration_number: row.registration_number as string,
    full_name: row.full_name as string,
    nickname: (row.nickname ?? null) as string | null,
    gender: row.gender as "L" | "P",
    birth_place: (row.birth_place ?? null) as string | null,
    birth_date: (row.birth_date ?? null) as string | null,
    previous_school: (row.previous_school ?? null) as string | null,
    unit_id: (row.unit_id ?? null) as string | null,
    unit: one<UnitRef>(row.units as Relation<UnitRef>),
    guardian_name: row.guardian_name as string,
    guardian_phone: row.guardian_phone as string,
    guardian_email: (row.guardian_email ?? null) as string | null,
    address: (row.address ?? null) as string | null,
    notes: (row.notes ?? null) as string | null,
    status: row.status as AdmissionStatus,
    reviewed_at: (row.reviewed_at ?? null) as string | null,
    reviewedBy: one<{ id: string; full_name: string }>(row.teachers as never),
    student_id: (row.student_id ?? null) as string | null,
    created_at: row.created_at as string,
  };
}

export async function listAdmissions(filters: AdmissionListFilters): Promise<AdmissionListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("admissions")
    .select(ADMISSION_SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "created_at", { ascending: filters.sortDirection === "asc" })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = `%${escapeLogicTreeTerm(filters.search.trim())}%`;
    query = query.or(
      `registration_number.ilike.${term},full_name.ilike.${term},guardian_name.ilike.${term}`,
    );
  }

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  if (filters.unitId) {
    query = query.eq("unit_id", filters.unitId);
  }

  const { data, count, error } = await query;
  if (error) throw error;

  const rows = (data ?? []).map((row) => toAdmissionRow(row as unknown as RawRow));

  return { rows, total: count ?? 0 };
}

/** One applicant by id, for the detail dialog and conversion. */
export async function fetchAdmission(admissionId: string): Promise<AdmissionRow | null> {
  const { data, error } = await supabase
    .from("admissions")
    .select(ADMISSION_SELECT)
    .eq("id", admissionId)
    .maybeSingle();

  if (error) throw error;
  return data ? toAdmissionRow(data as unknown as RawRow) : null;
}

/** Move an applicant through the review workflow (SPEC §5.12). */
export async function updateAdmissionStatus(id: string, status: AdmissionStatus): Promise<void> {
  const { error } = await supabase
    .from("admissions")
    .update({ status, reviewed_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw error;
}

/** Units, classes and academic years needed by the conversion form. */
export interface AdmissionFormOptions {
  units: UnitRef[];
  classes: {
    id: string;
    name: string;
    unitCode: string;
    /** "RA : Kelas A" — disambiguates same-named classes across units. */
    unitLabel: string;
    academicYearId: string | null;
  }[];
  academicYears: { id: string; name: string; isActive: boolean }[];
}

export async function fetchAdmissionFormOptions(): Promise<AdmissionFormOptions> {
  const [units, classes, academicYears] = await Promise.all([
    supabase.from("units").select("id, code, name").order("code"),
    supabase.from("classes").select("id, name, unit_id, academic_year_id").order("name"),
    supabase
      .from("academic_years")
      .select("id, name, is_active")
      .order("start_date", { ascending: false }),
  ]);

  for (const result of [units, classes, academicYears]) {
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
        unitCode,
        unitLabel: unitCode ? `${unitCode} : ${row.name}` : (row.name as string),
        academicYearId: (row.academic_year_id ?? null) as string | null,
      };
    }),
    academicYears: (academicYears.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      isActive: Boolean(row.is_active),
    })),
  };
}

/**
 * Next free NIS suggestion for the conversion form.
 *
 * Reads the highest existing NIS and increments it when it is purely numeric;
 * otherwise falls back to "001". The admin can always type another value — the
 * unique constraint is the real guard.
 */
export async function suggestNextNis(): Promise<string> {
  const { data, error } = await supabase
    .from("students")
    .select("nis")
    .order("nis", { ascending: false })
    .limit(1);

  if (error) throw error;

  const latest = ((data?.[0]?.nis as string | undefined) ?? "").trim();
  const numeric = latest.match(/^\d+$/);
  if (!numeric) return "001";

  return String(Number(numeric[0]) + 1).padStart(numeric[0].length, "0");
}

export interface ConvertAdmissionInput {
  admissionId: string;
  nis: string;
  classId: string;
  academicYearId: string;
  relation: GuardianRelation;
}

export interface ConvertAdmissionResult {
  studentId: string;
}

/**
 * Convert an accepted applicant into a Santri (SPEC §5.12): one Santri row, one
 * Wali row, the link between them, and the back-reference on the admission.
 *
 * PostgREST has no multi-statement transaction, so a failure after the student
 * insert rolls the created rows back on a best-effort basis — an applicant must
 * never end up half-converted. `admissions.student_id` (migration 0018) makes
 * the operation idempotent: an applicant that already links to a student is
 * rejected instead of being converted twice.
 */
export async function convertAdmission(
  input: ConvertAdmissionInput,
): Promise<ConvertAdmissionResult> {
  const admission = await fetchAdmission(input.admissionId);
  if (!admission) throw new Error("Pendaftar tidak ditemukan.");
  if (admission.student_id) throw new Error("Pendaftar ini sudah dikonversi menjadi santri.");

  const { data: student, error: studentError } = await supabase
    .from("students")
    .insert({
      nis: input.nis.trim(),
      full_name: admission.full_name,
      nickname: admission.nickname,
      gender: admission.gender,
      birth_place: admission.birth_place,
      birth_date: admission.birth_date,
      address: admission.address,
      status: "aktif",
      class_id: input.classId,
      academic_year_id: input.academicYearId,
    })
    .select("id")
    .single();

  if (studentError) throw studentError;

  const studentId = student.id as string;
  let guardianId: string | null = null;

  try {
    const { data: guardian, error: guardianError } = await supabase
      .from("guardians")
      .insert({
        full_name: admission.guardian_name,
        phone: admission.guardian_phone,
        email: admission.guardian_email,
        address: admission.address,
        relation: input.relation,
      })
      .select("id")
      .single();

    if (guardianError) throw guardianError;
    guardianId = guardian.id as string;

    const { error: linkError } = await supabase.from("student_guardians").insert({
      student_id: studentId,
      guardian_id: guardianId,
      is_primary: true,
    });
    if (linkError) throw linkError;

    const { error: updateError } = await supabase
      .from("admissions")
      .update({
        student_id: studentId,
        status: "diterima",
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", input.admissionId);

    if (updateError) throw updateError;
  } catch (error) {
    // Best-effort rollback; a failure here must not mask the original error.
    try {
      if (guardianId) await supabase.from("guardians").delete().eq("id", guardianId);
      await supabase.from("students").delete().eq("id", studentId);
    } catch {
      // Ignore: the admin sees the original failure below.
    }
    throw error;
  }

  return { studentId };
}
