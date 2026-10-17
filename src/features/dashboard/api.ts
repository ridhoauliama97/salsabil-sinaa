import { supabase } from "@/lib/supabase";
import type { StudentStatus } from "@/types/common";

/**
 * Data access for the admin dashboard (SPEC §5.1).
 *
 * Everything is a bounded aggregate: three head-counts, one day's attendance
 * rows, one month's setoran rows, and the 8 newest santri. Issue #15: the
 * page used to render hardcoded sample figures — every number here now comes
 * from the same cloud tables the admin modules write to.
 */

export interface DashboardSantriRow {
  id: string;
  nis: string;
  full_name: string;
  status: StudentStatus;
  created_at: string;
  className: string | null;
  unitCode: string | null;
}

export interface DashboardSnapshot {
  santriAktif: number;
  ustadzAktif: number;
  halaqahAktif: number;
  /**
   * Today's santri attendance, `null` when no attendance has been recorded
   * today — the card then says so instead of inventing a percentage.
   */
  kehadiran: { hadir: number; total: number } | null;
  /** Setoran counts for the running month, split by type. */
  hafalanBulanIni: { total: number; ziyadah: number; murojaah: number; tilawah: number };
  santriTerbaru: DashboardSantriRow[];
}

/** A row as the untyped Supabase client hands it over: every column is `any`. */
type RawRow = Record<string, unknown>;

/** Local calendar date as `YYYY-MM-DD` (the `<input type="date">` shape). */
export function todayIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate(),
  ).padStart(2, "0")}`;
}

/** First and last day of the running month as `YYYY-MM-DD`. */
function monthBounds(): { from: string; to: string } {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return {
    from: `${month}-01`,
    to: `${month}-${String(lastDay).padStart(2, "0")}`,
  };
}

/** PostgREST wraps every embedded relation in an array, possibly nested. */
type Relation<T> = T | T[] | null | undefined;

function one<T>(value: Relation<T>): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/** Exact row count without transferring rows (`head: true`). */
async function countEq(table: string, column: string, value: string | boolean): Promise<number> {
  const { count, error } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq(column, value);
  if (error) throw error;
  return count ?? 0;
}

function toSantriTerbaru(rows: RawRow[]): DashboardSantriRow[] {
  return rows.map((row) => {
    const kelas = one<{ name: string; units: Relation<{ code: string }> }>(
      row.classes as never,
    );
    const unit = one<{ code: string }>(kelas?.units ?? null);
    return {
      id: row.id as string,
      nis: row.nis as string,
      full_name: row.full_name as string,
      status: row.status as StudentStatus,
      created_at: row.created_at as string,
      className: kelas?.name ?? null,
      unitCode: unit?.code ?? null,
    };
  });
}

export async function fetchDashboardSnapshot(): Promise<DashboardSnapshot> {
  const bounds = monthBounds();

  const [santriAktif, ustadzAktif, halaqahAktif, attendance, hafalan, santriTerbaru] =
    await Promise.all([
      countEq("students", "status", "aktif"),
      countEq("teachers", "is_active", true),
      countEq("halaqah", "is_active", true),
      (async () => {
        const { data, count, error } = await supabase
          .from("attendances")
          .select("status", { count: "exact" })
          .eq("attendance_date", todayIsoDate())
          .eq("kind", "santri");
        if (error) throw error;
        const total = count ?? 0;
        if (total === 0) return null;
        const hadir = (data ?? []).filter((row) => row.status === "hadir").length;
        return { hadir, total };
      })(),
      (async () => {
        const { data, count, error } = await supabase
          .from("memorization_records")
          .select("type", { count: "exact" })
          .gte("record_date", bounds.from)
          .lte("record_date", bounds.to)
          .limit(5000);
        if (error) throw error;
        const rows = data ?? [];
        return {
          total: count ?? rows.length,
          ziyadah: rows.filter((row) => row.type === "ziyadah").length,
          murojaah: rows.filter((row) => row.type === "murojaah").length,
          tilawah: rows.filter((row) => row.type === "tilawah").length,
        };
      })(),
      (async () => {
        const { data, error } = await supabase
          .from("students")
          .select(
            "id, nis, full_name, status, created_at, classes ( name, units ( code ) )",
          )
          .order("created_at", { ascending: false })
          .limit(8);
        if (error) throw error;
        return toSantriTerbaru((data ?? []) as unknown as RawRow[]);
      })(),
    ]);

  return {
    santriAktif,
    ustadzAktif,
    halaqahAktif,
    kehadiran: attendance,
    hafalanBulanIni: hafalan,
    santriTerbaru,
  };
}
