import { escapeLogicTreeTerm } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";

/**
 * Data access for the Tahun Ajaran module (SPEC §5.10).
 *
 * Exactly one year may be active; activation goes through the
 * `activate_academic_year` RPC (migration 0021) so the swap is atomic.
 */

export interface AcademicYearRow {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  /** Classes that reference this year; the module blocks deleting those. */
  class_count: number;
}

export type AcademicYearSortColumn = "name" | "start_date" | "is_active" | "created_at";

export interface AcademicYearListFilters {
  search?: string;
  status?: "all" | "active" | "inactive";
  page?: number;
  pageSize?: number;
  sortColumn?: AcademicYearSortColumn;
  sortDirection?: "asc" | "desc";
}

export interface AcademicYearListResult {
  rows: AcademicYearRow[];
  /** Total matching the filters, ignoring pagination. */
  total: number;
}

/** PostgREST wraps every embedded relation in an array, possibly nested. */
type Relation<T> = T | T[] | null | undefined;

function one<T>(value: Relation<T>): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

const SELECT = `id, name, start_date, end_date, is_active, classes ( count )`;

export async function listAcademicYears(
  filters: AcademicYearListFilters,
): Promise<AcademicYearListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("academic_years")
    .select(SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "start_date", { ascending: filters.sortDirection !== "desc" })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    query = query.ilike("name", `%${escapeLogicTreeTerm(filters.search.trim())}%`);
  }

  if (filters.status === "active") query = query.eq("is_active", true);
  if (filters.status === "inactive") query = query.eq("is_active", false);

  const { data, count, error } = await query;
  if (error) throw error;

  const rows = (data ?? []).map((raw) => {
    const row = raw as unknown as Record<string, unknown>;
    const aggregate = one<{ count: number }>(row.classes as never);
    return {
      id: row.id as string,
      name: row.name as string,
      start_date: row.start_date as string,
      end_date: row.end_date as string,
      is_active: Boolean(row.is_active),
      class_count: Number(aggregate?.count ?? 0),
    };
  });

  return { rows, total: count ?? 0 };
}

export interface AcademicYearInput {
  name: string;
  start_date: string;
  end_date: string;
}

export async function createAcademicYear(input: AcademicYearInput): Promise<void> {
  const { error } = await supabase.from("academic_years").insert(input);
  if (error) throw error;
}

export async function updateAcademicYear(id: string, input: AcademicYearInput): Promise<void> {
  const { error } = await supabase.from("academic_years").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteAcademicYear(id: string): Promise<void> {
  const { error } = await supabase.from("academic_years").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Activate one year and deactivate the rest in one transaction. SECURITY
 * INVOKER + RLS: a non-admin call updates nothing and the RPC raises.
 */
export async function activateAcademicYear(id: string): Promise<void> {
  const { error } = await supabase.rpc("activate_academic_year", { p_id: id });
  if (error) throw error;
}
