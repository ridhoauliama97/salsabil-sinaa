import { escapeLogicTreeTerm } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";

/**
 * Data access for the Log Aktivitas module (SPEC §5.17).
 *
 * `audit_logs` is append-only (0009): the UI can only read. actor_email is
 * denormalised on the row because auth.users is not reachable through
 * PostgREST (migration 0021 fills and backfills it).
 */

export type AuditAction = "insert" | "update" | "delete";

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  insert: "Tambah",
  update: "Ubah",
  delete: "Hapus",
};

export interface AuditTableOption {
  table: string;
  label: string;
}

/** Tables carrying an audit trigger, with their Indonesian screen names. */
export const AUDIT_TABLES: AuditTableOption[] = [
  { table: "students", label: "Data Santri" },
  { table: "teachers", label: "Ustadz & Staf" },
  { table: "guardians", label: "Wali Santri" },
  { table: "classes", label: "Unit & Kelas" },
  { table: "halaqah", label: "Halaqah" },
  { table: "academic_years", label: "Tahun Ajaran" },
  { table: "invoices", label: "Tagihan" },
  { table: "payments", label: "Pembayaran" },
  { table: "admissions", label: "PPDB" },
  { table: "programs", label: "Konten: Program" },
  { table: "news", label: "Konten: Berita" },
  { table: "activities", label: "Konten: Kegiatan" },
  { table: "gallery", label: "Konten: Galeri" },
  { table: "testimonials", label: "Konten: Testimoni" },
  { table: "announcements", label: "Pengumuman" },
  { table: "about_content", label: "Konten: Tentang" },
  { table: "vision_content", label: "Konten: Visi & Misi" },
  { table: "admission_content", label: "Konten: PPDB" },
  { table: "school_settings", label: "Pengaturan Sekolah" },
  { table: "profiles", label: "Pengguna" },
  { table: "user_roles", label: "Peran Pengguna" },
];

export function auditTableLabel(table: string): string {
  return AUDIT_TABLES.find((entry) => entry.table === table)?.label ?? table;
}

export interface AuditLogRow {
  id: number;
  created_at: string;
  actor_id: string | null;
  actor_email: string | null;
  action: AuditAction;
  table_name: string;
  row_id: string | null;
}

export interface AuditLogDetail extends AuditLogRow {
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
}

export interface AuditLogListFilters {
  /** Matches the actor email. */
  search?: string;
  action?: AuditAction | "all";
  /** "" or undefined means every table. */
  table?: string;
  /** Inclusive local-date bounds, yyyy-mm-dd. */
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface AuditLogListResult {
  rows: AuditLogRow[];
  total: number;
}

const SELECT = "id, created_at, actor_id, actor_email, action, table_name, row_id";

export async function listAuditLogs(filters: AuditLogListFilters): Promise<AuditLogListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("audit_logs")
    .select(SELECT, { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    query = query.ilike("actor_email", `%${escapeLogicTreeTerm(filters.search.trim())}%`);
  }
  if (filters.action && filters.action !== "all") query = query.eq("action", filters.action);
  if (filters.table) query = query.eq("table_name", filters.table);
  if (filters.from) query = query.gte("created_at", `${filters.from}T00:00:00`);
  if (filters.to) query = query.lte("created_at", `${filters.to}T23:59:59.999`);

  const { data, count, error } = await query;
  if (error) throw error;

  const rows = (data ?? []).map((raw) => {
    const row = raw as unknown as Record<string, unknown>;
    return {
      id: row.id as number,
      created_at: row.created_at as string,
      actor_id: (row.actor_id ?? null) as string | null,
      actor_email: (row.actor_email ?? null) as string | null,
      action: row.action as AuditAction,
      table_name: row.table_name as string,
      row_id: (row.row_id ?? null) as string | null,
    };
  });

  return { rows, total: count ?? 0 };
}

export async function fetchAuditLog(id: number): Promise<AuditLogDetail | null> {
  const { data, error } = await supabase
    .from("audit_logs")
    .select(`${SELECT}, before_data, after_data`)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = data as unknown as Record<string, unknown>;
  return {
    id: row.id as number,
    created_at: row.created_at as string,
    actor_id: (row.actor_id ?? null) as string | null,
    actor_email: (row.actor_email ?? null) as string | null,
    action: row.action as AuditAction,
    table_name: row.table_name as string,
    row_id: (row.row_id ?? null) as string | null,
    before_data: (row.before_data ?? null) as Record<string, unknown> | null,
    after_data: (row.after_data ?? null) as Record<string, unknown> | null,
  };
}

export interface FieldChange {
  key: string;
  before: unknown;
  after: unknown;
}

/**
 * Keys whose value differs between the snapshots. An insert has no `before`
 * (every key is a change), a delete has no `after`.
 */
export function changedFields(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null,
): FieldChange[] {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  const changes: FieldChange[] = [];

  for (const key of keys) {
    const beforeValue = before ? before[key] : undefined;
    const afterValue = after ? after[key] : undefined;
    if (JSON.stringify(beforeValue) !== JSON.stringify(afterValue)) {
      changes.push({ key, before: beforeValue, after: afterValue });
    }
  }

  return changes.sort((a, b) => a.key.localeCompare(b.key));
}

/** Human-readable cell for a JSON snapshot value. */
export function formatFieldValue(value: unknown): string {
  if (value === undefined || value === null) return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map((item) => formatFieldValue(item)).join(", ");
  return JSON.stringify(value);
}
