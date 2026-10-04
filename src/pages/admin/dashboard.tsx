import { BookOpenCheck, ClipboardCheck, GraduationCap, Users } from "lucide-react";

import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { ProgressRing } from "@/components/shared/progress-ring";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { supabaseReady } from "@/lib/supabase";
import type { StudentStatus } from "@/types/common";

/**
 * Step 1 scope: proves the shared admin components render with representative
 * data. Real Supabase queries arrive with the dashboard module (Step 4).
 */
interface SantriRow {
  id: string;
  nama: string;
  unit: "RA" | "TPA" | "MDA";
  angkatan: number;
  status: StudentStatus;
  juz: number;
}

const SANTRI_SAMPLE: SantriRow[] = [
  { id: "1", nama: "Ahmad Fauzan Ramadhan", unit: "TPA", angkatan: 1447, status: "aktif", juz: 8 },
  { id: "2", nama: "Siti Nur Halimah", unit: "MDA", angkatan: 1448, status: "aktif", juz: 12 },
  { id: "3", nama: "Abdullah Faqih", unit: "RA", angkatan: 1447, status: "aktif", juz: 2 },
  { id: "4", nama: "Muhammad Rijal", unit: "TPA", angkatan: 1446, status: "lulus", juz: 30 },
  { id: "5", nama: "Aisyah Zahra", unit: "MDA", angkatan: 1448, status: "aktif", juz: 6 },
  { id: "6", nama: "Hafizuddin Al-Amin", unit: "TPA", angkatan: 1447, status: "nonaktif", juz: 4 },
];

export default function Dashboard() {
  const columns: DataTableColumn<SantriRow>[] = [
    {
      id: "nama",
      header: "Nama Santri",
      sortValue: (row) => row.nama,
      searchText: (row) => row.nama,
      cell: (row) => <span className="font-medium">{row.nama}</span>,
    },
    {
      id: "unit",
      header: "Unit",
      sortValue: (row) => row.unit,
      align: "center",
      cell: (row) => <StatusBadge category="student" value={row.status} />,
    },
    {
      id: "angkatan",
      header: "Angkatan",
      sortValue: (row) => row.angkatan,
      align: "right",
      cell: (row) => <span className="tabular-nums">{row.angkatan}</span>,
    },
    {
      id: "juz",
      header: "Hafalan",
      sortValue: (row) => row.juz,
      align: "right",
      cell: (row) => <span className="tabular-nums">{row.juz} / 30 juz</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assalamu'alaikum"
        description="Ringkasan aktivitas sekolah hari ini."
        actions={
          <span className="hidden text-xs text-muted-foreground sm:inline">
            {supabaseReady ? "Supabase tersambung" : "Supabase belum dikonfigurasi"}
          </span>
        }
      />

      <section aria-label="Statistik sekolah" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Santri"
          value={SANTRI_SAMPLE.length}
          hint="Aktif di semua unit"
          icon={GraduationCap}
          trend={{ value: 4.2 }}
        />
        <StatCard
          label="Ustadz & Ustadzah"
          value={12}
          hint="Termasuk 2 staf"
          icon={Users}
          tone="info"
        />
        <StatCard
          label="Halaqah Aktif"
          value={9}
          hint="Subuh, MSA, Asar"
          icon={BookOpenCheck}
          tone="accent"
        />
        <StatCard
          label="Kehadiran Hari Ini"
          value="94%"
          hint="2 Santri belum hadir"
          icon={ClipboardCheck}
          tone="success"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Progres Hafalan</CardTitle>
            <CardDescription>Rata-rata setoran bulan ini</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <ProgressRing value={18} max={30} caption="18 dari 30 juz" className="mx-auto" />
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Ziyadah</span>
                  <span className="tabular-nums font-medium">128 ayat</span>
                </div>
                <Skeleton className="h-2 w-full" />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Murojaah</span>
                  <span className="tabular-nums font-medium">64 ayat</span>
                </div>
                <Skeleton className="h-2 w-full" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Santri Terbaru</CardTitle>
            <CardDescription>Data contoh untuk memvalidasi komponen tabel</CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={columns}
              rows={SANTRI_SAMPLE}
              getRowId={(row) => row.id}
              caption="Contoh data Santri"
              searchLabel="Santri"
              pageSize={5}
              emptyTitle="Belum ada data Santri"
              emptyDescription="Tambahkan data Santri untuk memulai."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
