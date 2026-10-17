import { escapeLogicTreeTerm } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";
import type { Role, UnitCode } from "@/types/common";

/**
 * Data access for the Pengumuman module (SPEC §5.13).
 *
 * Listing is server-side: filtering, sorting and pagination happen in Postgres
 * (SPEC §7). An empty target (roles + units) means "everyone" — the public
 * Beranda and the admin dashboard read the same table.
 */

export interface AnnouncementRow {
  id: string;
  title: string;
  body: string | null;
  /** Empty means every role. */
  target_roles: Role[];
  /** Unit ids; empty means every unit. */
  target_units: string[];
  is_published: boolean;
  published_at: string | null;
  created_at: string;
}

export type AnnouncementSortColumn = "title" | "published_at" | "created_at";
export type AnnouncementStatusFilter = "all" | "published" | "draft";

export interface AnnouncementListFilters {
  search?: string;
  status?: AnnouncementStatusFilter;
  page?: number;
  pageSize?: number;
  sortColumn?: AnnouncementSortColumn;
  sortDirection?: "asc" | "desc";
}

export interface AnnouncementListResult {
  rows: AnnouncementRow[];
  /** Total matching the filters, ignoring pagination. */
  total: number;
}

const SELECT =
  "id, title, body, target_roles, target_units, is_published, published_at, created_at";

export async function listAnnouncements(
  filters: AnnouncementListFilters,
): Promise<AnnouncementListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("announcements")
    .select(SELECT, { count: "exact" })
    // Drafts have no published_at; keep them at the end of a date sort.
    .order(filters.sortColumn ?? "created_at", {
      ascending: filters.sortDirection === "asc",
      nullsFirst: false,
    })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = `%${escapeLogicTreeTerm(filters.search.trim())}%`;
    query = query.or(`title.ilike.${term},body.ilike.${term}`);
  }

  if (filters.status === "published") query = query.eq("is_published", true);
  if (filters.status === "draft") query = query.eq("is_published", false);

  const { data, count, error } = await query;
  if (error) throw error;

  const rows = (data ?? []).map((raw) => {
    const row = raw as unknown as Record<string, unknown>;
    return {
      id: row.id as string,
      title: row.title as string,
      body: (row.body ?? null) as string | null,
      target_roles: (row.target_roles ?? []) as Role[],
      target_units: (row.target_units ?? []) as string[],
      is_published: Boolean(row.is_published),
      published_at: (row.published_at ?? null) as string | null,
      created_at: row.created_at as string,
    };
  });

  return { rows, total: count ?? 0 };
}

export interface AnnouncementInput {
  title: string;
  body: string | null;
  target_roles: Role[];
  target_units: string[];
  is_published: boolean;
  published_at: string | null;
}

export async function createAnnouncement(
  input: AnnouncementInput,
  createdBy: string | null,
): Promise<void> {
  const { error } = await supabase
    .from("announcements")
    .insert({ ...input, created_by: createdBy });
  if (error) throw error;
}

export async function updateAnnouncement(id: string, input: AnnouncementInput): Promise<void> {
  const { error } = await supabase.from("announcements").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const { error } = await supabase.from("announcements").delete().eq("id", id);
  if (error) throw error;
}

export interface AnnouncementUnitOption {
  id: string;
  code: UnitCode;
  name: string;
}

/** Unit list for the audience picker and the table's unit chips. */
export async function fetchAnnouncementFormOptions(): Promise<AnnouncementUnitOption[]> {
  const { data, error } = await supabase.from("units").select("id, code, name").order("code");
  if (error) throw error;

  return (data ?? []).map((raw) => {
    const row = raw as unknown as Record<string, unknown>;
    return {
      id: row.id as string,
      code: row.code as UnitCode,
      name: row.name as string,
    };
  });
}
