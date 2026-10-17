import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchDashboardSnapshot } from "@/features/dashboard/api";
import { supabase } from "@/lib/supabase";

/**
 * Pins the query shapes behind the dashboard snapshot (issue #15): three
 * head-counts, one day's attendance, the running month's setoran, and the
 * 8 newest santri. The page must render these — never hardcoded figures.
 */
interface Captured {
  select: string;
  filters: Record<string, unknown>;
  range: { from: number; to: number } | null;
  head: boolean;
}

function stubFromWithResults(results: Record<string, { data: unknown[]; count?: number }>) {
  /** One entry per `from(table)` call — a table can be queried twice. */
  const capturedByTable = new Map<string, Captured[]>();

  vi.spyOn(supabase, "from").mockImplementation(((table: string) => {
    const captured: Captured = { select: "", filters: {}, range: null, head: false };
    const list = capturedByTable.get(table) ?? [];
    list.push(captured);
    capturedByTable.set(table, list);

    const builder = {
      select: (value: string, options?: { count?: string; head?: boolean }) => {
        captured.select = value;
        captured.head = Boolean(options?.head);
        return builder;
      },
      eq: (column: string, value: unknown) => {
        captured.filters[column] = value;
        return builder;
      },
      gte: (column: string, value: unknown) => {
        captured.filters[`${column}.gte`] = value;
        return builder;
      },
      lte: (column: string, value: unknown) => {
        captured.filters[`${column}.lte`] = value;
        return builder;
      },
      order: () => builder,
      limit: () => builder,
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve(
          resolve({
            data: results[table]?.data ?? [],
            count: results[table]?.count ?? null,
            error: null,
          }),
        ),
    };
    return builder;
  }) as never);

  return {
    first: (table: string) => capturedByTable.get(table)?.[0],
    last: (table: string) => capturedByTable.get(table)?.at(-1),
  };
}

describe("fetchDashboardSnapshot", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("counts santri aktif, ustadz aktif and halaqah aktif with head requests", async () => {
    const captured = stubFromWithResults({
      students: { data: [], count: 21 },
      teachers: { data: [], count: 8 },
      halaqah: { data: [], count: 3 },
    });

    const snapshot = await fetchDashboardSnapshot();

    expect(snapshot.santriAktif).toBe(21);
    expect(snapshot.ustadzAktif).toBe(8);
    expect(snapshot.halaqahAktif).toBe(3);

    expect(captured.first("students")?.filters).toMatchObject({ status: "aktif" });
    expect(captured.first("students")?.head).toBe(true);
    expect(captured.first("teachers")?.filters).toMatchObject({ is_active: true });
    expect(captured.first("halaqah")?.filters).toMatchObject({ is_active: true });
  });

  it("scopes attendance to today's santri sheet and reports it", async () => {
    const today = new Date();
    const expectedDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const captured = stubFromWithResults({
      attendances: {
        data: [{ status: "hadir" }, { status: "hadir" }, { status: "izin" }],
        count: 3,
      },
    });

    const snapshot = await fetchDashboardSnapshot();

    expect(captured.first("attendances")?.filters).toMatchObject({
      attendance_date: expectedDate,
      kind: "santri",
    });
    expect(snapshot.kehadiran).toEqual({ hadir: 2, total: 3 });
  });

  it("returns kehadiran null when nothing has been recorded today", async () => {
    stubFromWithResults({
      attendances: { data: [], count: 0 },
    });

    const snapshot = await fetchDashboardSnapshot();

    // The card must show "belum ada", not an invented percentage.
    expect(snapshot.kehadiran).toBeNull();
  });

  it("aggregates the running month's setoran by type", async () => {
    const now = new Date();
    const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;

    const captured = stubFromWithResults({
      memorization_records: {
        data: [{ type: "ziyadah" }, { type: "ziyadah" }, { type: "murojaah" }, { type: "tilawah" }],
        count: 4,
      },
    });

    const snapshot = await fetchDashboardSnapshot();

    expect(captured.first("memorization_records")?.filters[`record_date.gte`]).toBe(from);
    expect(snapshot.hafalanBulanIni).toEqual({ total: 4, ziyadah: 2, murojaah: 1, tilawah: 1 });
  });

  it("fetches the 8 newest santri with their class and unit", async () => {
    const captured = stubFromWithResults({
      students: {
        data: [
          {
            id: "s-1",
            nis: "NIS001",
            full_name: "Ahmad Fauzan",
            status: "aktif",
            created_at: "2026-10-01T00:00:00Z",
            classes: [
              { name: "Kelas A", units: [{ id: "u-1", code: "RA", name: "Raudhatul Athfal" }] },
            ],
          },
        ],
      },
    });

    const snapshot = await fetchDashboardSnapshot();

    expect(captured.last("students")?.select).toContain("classes ( name, units ( code ) )");
    expect(snapshot.santriTerbaru).toEqual([
      {
        id: "s-1",
        nis: "NIS001",
        full_name: "Ahmad Fauzan",
        status: "aktif",
        created_at: "2026-10-01T00:00:00Z",
        className: "Kelas A",
        unitCode: "RA",
      },
    ]);
  });
});
