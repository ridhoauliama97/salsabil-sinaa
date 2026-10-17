import { BookOpenCheck, ClipboardCheck, GraduationCap, Users } from "lucide-react";

import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDashboardSnapshot } from "@/features/dashboard/hooks";
import { formatTanggal } from "@/lib/format";
import type { DashboardSantriRow } from "@/features/dashboard/api";

/**
 * Dashboard admin (SPEC §5.1) — every figure comes from the live tables
 * (issue #15: the page previously rendered hardcoded sample data).
 *
 * "Kehadiran Hari Ini" is honest about absence: when no attendance has been
 * recorded today the card shows "—" rather than an invented percentage, and
 * the hafalan card reports the running month's real setoran counts.
 */
export default function Dashboard() {
  const { data: snapshot, isLoading, isError, error, refetch } = useDashboardSnapshot();

  const columns: DataTableColumn<DashboardSantriRow>[] = [
    {
      id: "nis",
      header: "NIS",
      cell: (row) => <span className="font-mono text-xs">{row.nis}</span>,
    },
    {
      id: "nama",
      header: "Nama Santri",
      sortValue: (row) => row.full_name,
      searchText: (row) => row.full_name,
      cell: (row) => <span className="font-medium">{row.full_name}</span>,
    },
    {
      id: "kelas",
      header: "Unit · Kelas",
      sortValue: (row) => `${row.unitCode ?? ""} ${row.className ?? ""}`,
      align: "center",
      cell: (row) =>
        row.unitCode || row.className ? (
          <span>
            {row.unitCode ? <span className="font-semibold">{row.unitCode}</span> : null}
            {row.unitCode && row.className ? " · " : ""}
            {row.className ?? <span className="text-muted-foreground">Tanpa kelas</span>}
          </span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      id: "status",
      header: "Status",
      align: "center",
      cell: (row) => <StatusBadge category="student" value={row.status} />,
    },
    {
      id: "terdaftar",
      header: "Terdaftar",
      sortValue: (row) => row.created_at,
      align: "right",
      cell: (row) => (
        <span className="tabular-nums text-muted-foreground">{formatTanggal(row.created_at)}</span>
      ),
    },
  ];

  const kehadiranValue = snapshot?.kehadiran
    ? `${Math.round((snapshot.kehadiran.hadir / snapshot.kehadiran.total) * 100)}%`
    : "—";
  const kehadiranHint = snapshot?.kehadiran
    ? `${snapshot.kehadiran.hadir} dari ${snapshot.kehadiran.total} santri tercatat hadir`
    : "Belum ada absensi yang dicatat hari ini";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assalamu'alaikum"
        description="Ringkasan aktivitas sekolah hari ini."
      />

      {isError ? (
        <EmptyState
          title="Gagal memuat ringkasan"
          description={error instanceof Error ? error.message : "Coba muat ulang."}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              Muat Ulang
            </Button>
          }
        />
      ) : null}

      <section aria-label="Statistik sekolah" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Santri Aktif"
          value={snapshot?.santriAktif ?? 0}
          hint="Status aktif di semua unit"
          icon={GraduationCap}
          loading={isLoading}
        />
        <StatCard
          label="Ustadz & Ustadzah"
          value={snapshot?.ustadzAktif ?? 0}
          hint="Belum termasuk staf non-ajar"
          icon={Users}
          tone="info"
          loading={isLoading}
        />
        <StatCard
          label="Halaqah Aktif"
          value={snapshot?.halaqahAktif ?? 0}
          hint="Halaqah berstatus aktif"
          icon={BookOpenCheck}
          tone="accent"
          loading={isLoading}
        />
        <StatCard
          label="Kehadiran Hari Ini"
          value={kehadiranValue}
          hint={kehadiranHint}
          icon={ClipboardCheck}
          tone="success"
          loading={isLoading}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Setoran Hafalan Bulan Ini</CardTitle>
            <CardDescription>Rekapan jenis setoran pada bulan berjalan</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold tabular-nums">
                {snapshot?.hafalanBulanIni.total ?? 0}
              </span>
              <span className="text-sm text-muted-foreground">setoran tercatat</span>
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Ziyadah</dt>
                <dd className="font-medium tabular-nums">
                  {snapshot?.hafalanBulanIni.ziyadah ?? 0}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Murojaah</dt>
                <dd className="font-medium tabular-nums">
                  {snapshot?.hafalanBulanIni.murojaah ?? 0}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Tilawah</dt>
                <dd className="font-medium tabular-nums">
                  {snapshot?.hafalanBulanIni.tilawah ?? 0}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-muted-foreground">
              Rincian per santri dan per halaqah ada di menu Hafalan.
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Santri Terbaru</CardTitle>
            <CardDescription>8 pendaftaran santri terakhir</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={columns}
              rows={snapshot?.santriTerbaru ?? []}
              getRowId={(row) => row.id}
              caption="Santri terbaru berdasarkan tanggal terdaftar"
              pageSize={8}
              loading={isLoading}
              emptyTitle="Belum ada data Santri"
              emptyDescription="Tambahkan data Santri untuk memulai."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
