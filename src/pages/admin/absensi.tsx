import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";

import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AttendanceSheet } from "@/features/absensi/attendance-sheet";
import { useAttendanceOptions, useAttendanceRecap } from "@/features/absensi/hooks";
import type { AttendanceRecapRow } from "@/features/absensi/api";
import { exportCsv } from "@/lib/csv";

const ALL = "__all__";

export default function Absensi() {
  const [tab, setTab] = useState("catat");

  return (
    <div className="space-y-6">
      <Seo
        title="Absensi"
        description="Catat absensi harian Santri dan ustadz, serta rekap kehadiran bulanan."
        path="/admin/absensi"
      />

      <PageHeader
        title="Absensi"
        description="Catat kehadiran harian Santri dan ustadz/ustadzah, lalu rekap per bulan."
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="catat">Catat Absensi</TabsTrigger>
          <TabsTrigger value="rekap">Rekap Bulanan</TabsTrigger>
        </TabsList>
        <TabsContent value="catat" className="pt-6">
          <AttendanceSheet onSaved={() => undefined} />
        </TabsContent>
        <TabsContent value="rekap" className="space-y-6 pt-6">
          <RekapTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 2: Rekap bulanan
// ---------------------------------------------------------------------------

function RekapTab() {
  const now = new Date();
  const [month, setMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
  );
  const [unitCode, setUnitCode] = useState<string>(ALL);
  const [classId, setClassId] = useState<string>(ALL);
  const [halaqahId, setHalaqahId] = useState<string>(ALL);
  const [kind, setKind] = useState<"santri" | "ustadz">("santri");

  const { data: options } = useAttendanceOptions();

  const effectiveClassId = classId === ALL ? undefined : classId;
  const effectiveHalaqahId = halaqahId === ALL ? undefined : halaqahId;

  const { data, isLoading, isError, error, refetch } = useAttendanceRecap({
    month,
    kind,
    classId: effectiveClassId,
    halaqahId: effectiveHalaqahId,
  });

  const classes = useMemo(() => {
    const list = options?.classes ?? [];
    const filtered =
      unitCode === ALL
        ? list
        : list.filter((kelas) => {
            const unit = (options?.units ?? []).find((item) => item.code === unitCode);
            return unit ? kelas.unitId === unit.id : false;
          });
    // unitLabel starts with the unit code, so this sorts by unit then class.
    return [...filtered].sort((a, b) => a.unitLabel.localeCompare(b.unitLabel));
  }, [options, unitCode]);

  const handleExport = async () => {
    try {
      const rows = data ?? [];
      if (rows.length === 0) {
        toast.info("Tidak ada data untuk diekspor.");
        return;
      }
      exportCsv(
        `rekap-absensi-${month}-${kind}`,
        [
          { header: "Nama", value: (row: AttendanceRecapRow) => row.name },
          { header: "NIS", value: (row: AttendanceRecapRow) => row.nis ?? "" },
          { header: "Hadir", value: (row: AttendanceRecapRow) => row.hadir },
          { header: "Izin", value: (row: AttendanceRecapRow) => row.izin },
          { header: "Sakit", value: (row: AttendanceRecapRow) => row.sakit },
          { header: "Alpha", value: (row: AttendanceRecapRow) => row.alpha },
          { header: "Total Hari", value: (row: AttendanceRecapRow) => row.total },
          { header: "% Hadir", value: (row: AttendanceRecapRow) => row.rate },
        ],
        rows,
      );
      toast.success(`${rows.length} baris diekspor ke CSV.`);
    } catch (cause) {
      toast.error("Gagal mengekspor data.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    }
  };

  const columns: DataTableColumn<AttendanceRecapRow>[] = [
    {
      id: "nama",
      header: "Nama",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.name}</p>
          {row.nis ? <p className="text-xs text-muted-foreground">{row.nis}</p> : null}
        </div>
      ),
    },
    { id: "hadir", header: "Hadir", cell: (row) => row.hadir, align: "center", className: "w-16" },
    { id: "izin", header: "Izin", cell: (row) => row.izin, align: "center", className: "w-16" },
    { id: "sakit", header: "Sakit", cell: (row) => row.sakit, align: "center", className: "w-16" },
    { id: "alpha", header: "Alpha", cell: (row) => row.alpha, align: "center", className: "w-16" },
    { id: "total", header: "Total", cell: (row) => row.total, align: "center", className: "w-16" },
    {
      id: "rate",
      header: "% Hadir",
      cell: (row) => (
        <span
          className={
            row.rate >= 90
              ? "font-semibold text-success"
              : row.rate >= 75
                ? "font-medium text-warning"
                : "font-medium text-destructive"
          }
        >
          {row.rate}%
        </span>
      ),
      align: "center",
      className: "w-20",
    },
  ];

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <Label htmlFor="rekap-month" className="text-xs text-muted-foreground">
            Bulan
          </Label>
          <Input
            id="rekap-month"
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="rekap-kind" className="text-xs text-muted-foreground">
            Jenis
          </Label>
          <Select
            value={kind}
            onValueChange={(value) => {
              // Ustadz rows carry no class/halaqah — stale filters would
              // silently return nothing for the other kind.
              setKind(value as "santri" | "ustadz");
              setClassId(ALL);
              setHalaqahId(ALL);
            }}
          >
            <SelectTrigger id="rekap-kind" className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="santri">Santri</SelectItem>
              <SelectItem value="ustadz">Ustadz/Ustadzah</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {kind === "santri" ? (
          <>
            <div>
              <Label htmlFor="rekap-unit" className="text-xs text-muted-foreground">
                Unit
              </Label>
              <Select
                value={unitCode}
                onValueChange={(value) => {
                  setUnitCode(value);
                  setClassId(ALL);
                }}
              >
                <SelectTrigger id="rekap-unit" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Semua unit</SelectItem>
                  {(options?.units ?? []).map((unit) => (
                    <SelectItem key={unit.id} value={unit.code}>
                      {unit.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="rekap-class" className="text-xs text-muted-foreground">
                Kelas
              </Label>
              <Select value={classId} onValueChange={setClassId}>
                <SelectTrigger id="rekap-class" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Semua kelas</SelectItem>
                  {classes.map((kelas) => (
                    <SelectItem key={kelas.id} value={kelas.id}>
                      {kelas.unitLabel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="rekap-halaqah" className="text-xs text-muted-foreground">
                Halaqah
              </Label>
              <Select value={halaqahId} onValueChange={setHalaqahId}>
                <SelectTrigger id="rekap-halaqah" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Semua halaqah</SelectItem>
                  {(options?.halaqah ?? []).map((halaqah) => (
                    <SelectItem key={halaqah.id} value={halaqah.id}>
                      {halaqah.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        ) : (
          <div className="lg:col-span-3" />
        )}

        <div className="flex items-end">
          <Button variant="outline" className="w-full" onClick={() => void handleExport()}>
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat rekap"
          description={error instanceof Error ? error.message : "Coba muat ulang."}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              Muat Ulang
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          rows={data ?? []}
          getRowId={(row) => row.subjectId}
          caption={`Rekap Absensi ${month}`}
          loading={isLoading}
          emptyTitle="Belum ada absensi bulan ini"
          emptyDescription="Absensi yang tercatat pada bulan ini akan tampil di sini."
          toolbarExtra={isLoading ? <Skeleton className="h-9 w-20" /> : null}
        />
      )}
    </>
  );
}
