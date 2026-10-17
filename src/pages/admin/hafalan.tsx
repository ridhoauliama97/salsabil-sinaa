import { useMemo, useState } from "react";
import { Download, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { StatusBadge } from "@/components/shared/status-badge";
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
import { CreateSetoranDialog } from "@/features/hafalan/create-setoran-dialog";
import { SetoranForm } from "@/features/hafalan/setoran-form";
import { StudentProgress } from "@/features/hafalan/student-progress";
import {
  useDeleteSetoran,
  useHalaqahRecap,
  useSetoran,
  useSetoranFormOptions,
} from "@/features/hafalan/hooks";
import type { HalaqahRecapRow, SetoranRow } from "@/features/hafalan/api";
import { exportCsv } from "@/lib/csv";
import {
  MEMORIZATION_QUALITY_LABELS,
  MEMORIZATION_TYPE_LABELS,
  type MemorizationQuality,
  type MemorizationType,
} from "@/types/common";

const ALL = "__all__";

const today = () => new Date().toISOString().slice(0, 10);

export default function Hafalan() {
  const [tab, setTab] = useState("setoran");

  return (
    <div className="space-y-6">
      <Seo
        title="Hafalan"
        description="Catat setoran hafalan, pantau progres Santri, dan rekap per halaqah."
        path="/admin/hafalan"
      />

      <PageHeader
        title="Hafalan"
        description="Catat setoran harian, pantau progres juz dan surah, serta rekap per halaqah."
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="setoran">Setoran</TabsTrigger>
          <TabsTrigger value="progres">Progres Santri</TabsTrigger>
          <TabsTrigger value="rekap">Rekap</TabsTrigger>
        </TabsList>
        <TabsContent value="setoran" className="space-y-6 pt-6">
          <SetoranTab />
        </TabsContent>
        <TabsContent value="progres" className="space-y-6 pt-6">
          <ProgresTab />
        </TabsContent>
        <TabsContent value="rekap" className="space-y-6 pt-6">
          <RekapTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 1: Setoran
// ---------------------------------------------------------------------------

type SetoranFilters = {
  search: string;
  halaqahId: string;
  type: MemorizationType | "all";
  quality: MemorizationQuality | "all";
  dateFrom: string;
  dateTo: string;
  page: number;
  pageSize: number;
  sortColumn: "record_date" | "created_at";
  sortDirection: "asc" | "desc";
};

function SetoranTab() {
  const [search, setSearch] = useState("");
  const [halaqahId, setHalaqahId] = useState<string>(ALL);
  const [type, setType] = useState<MemorizationType | "all">("all");
  const [quality, setQuality] = useState<MemorizationQuality | "all">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"record_date" | "created_at">("record_date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<SetoranRow | null>(null);
  const [deleting, setDeleting] = useState<SetoranRow | null>(null);

  const { data: options } = useSetoranFormOptions();
  const deleteSetoran = useDeleteSetoran();

  const filters = useMemo(
    () => ({
      search: search || undefined,
      halaqahId: halaqahId === ALL ? undefined : halaqahId,
      type: type === "all" ? undefined : type,
      quality: quality === "all" ? undefined : quality,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }),
    [search, halaqahId, type, quality, dateFrom, dateTo, page, pageSize, sortColumn, sortDirection],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useSetoran(filters);

  const resetToFirstPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    if (["record_date", "created_at"].includes(columnId)) {
      setSortColumn(columnId as SetoranFilters["sortColumn"]);
      setSortDirection(direction);
      setPage(1);
    }
  };

  const handleExport = async () => {
    try {
      const rows = data?.rows ?? [];
      if (rows.length === 0) {
        toast.info("Tidak ada data untuk diekspor.");
        return;
      }
      exportCsv(
        `setoran-hafalan-${today()}`,
        [
          { header: "Tanggal", value: (row: SetoranRow) => row.record_date },
          { header: "NIS", value: (row: SetoranRow) => row.student?.nis ?? "" },
          { header: "Santri", value: (row: SetoranRow) => row.student?.full_name ?? "" },
          { header: "Halaqah", value: (row: SetoranRow) => row.halaqah?.name ?? "" },
          { header: "Surah", value: (row: SetoranRow) => row.surah?.latin_name ?? "" },
          { header: "Ayat", value: (row: SetoranRow) => `${row.from_ayah}-${row.to_ayah}` },
          { header: "Juz", value: (row: SetoranRow) => row.juz ?? "" },
          { header: "Jenis", value: (row: SetoranRow) => MEMORIZATION_TYPE_LABELS[row.type] },
          {
            header: "Kualitas",
            value: (row: SetoranRow) =>
              row.quality ? MEMORIZATION_QUALITY_LABELS[row.quality] : "",
          },
          { header: "Catatan", value: (row: SetoranRow) => row.notes ?? "" },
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

  const confirmDelete = async () => {
    if (!deleting) return;
    await deleteSetoran.mutateAsync(deleting.id);
    toast.success("Setoran dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<SetoranRow>[] = [
    {
      id: "tanggal",
      header: "Tanggal",
      sortValue: (row) => row.record_date,
      cell: (row) => <span className="text-sm">{row.record_date}</span>,
      className: "w-28",
    },
    {
      id: "santri",
      header: "Santri",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.student?.full_name ?? "-"}</p>
          <p className="text-xs text-muted-foreground">{row.student?.nis}</p>
        </div>
      ),
    },
    {
      id: "surah",
      header: "Surah",
      cell: (row) => (
        <div>
          <p className="font-medium">{row.surah?.latin_name ?? `Surah ${row.surah_id}`}</p>
          <p className="text-xs text-muted-foreground">
            Ayat {row.from_ayah}–{row.to_ayah}
            {row.juz ? ` · Juz ${row.juz}` : ""}
          </p>
        </div>
      ),
    },
    {
      id: "jenis",
      header: "Jenis",
      cell: (row) => <StatusBadge category="memorizationType" value={row.type} />,
      align: "center",
    },
    {
      id: "kualitas",
      header: "Kualitas",
      sortValue: (row) => row.quality ?? "",
      cell: (row) =>
        row.quality ? (
          <StatusBadge category="quality" value={row.quality} />
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
      align: "center",
    },
    {
      id: "aksi",
      header: "Aksi",
      align: "right",
      hideable: false,
      className: "w-28",
      cell: (row) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditing(row)}
            aria-label={`Ubah setoran ${row.student?.full_name ?? ""}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeleting(row)}
            aria-label={`Hapus setoran ${row.student?.full_name ?? ""}`}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end lg:flex-1">
          <div className="flex-1">
            <Label htmlFor="filter-halaqah" className="text-xs text-muted-foreground">
              Halaqah
            </Label>
            <Select
              value={halaqahId}
              onValueChange={(value) => resetToFirstPage(setHalaqahId)(value)}
            >
              <SelectTrigger id="filter-halaqah" className="mt-1 w-full sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Semua halaqah</SelectItem>
                {(options?.students ?? []).length > 0
                  ? halaqahOptions(options?.students ?? []).map((halaqah) => (
                      <SelectItem key={halaqah.id} value={halaqah.id}>
                        {halaqah.name}
                      </SelectItem>
                    ))
                  : null}
              </SelectContent>
            </Select>
          </div>

          <div className="sm:w-40">
            <Label htmlFor="filter-type" className="text-xs text-muted-foreground">
              Jenis
            </Label>
            <Select
              value={type}
              onValueChange={(value) =>
                resetToFirstPage(setType)(value as MemorizationType | "all")
              }
            >
              <SelectTrigger id="filter-type" className="mt-1 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua jenis</SelectItem>
                {(Object.entries(MEMORIZATION_TYPE_LABELS) as [MemorizationType, string][]).map(
                  ([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="sm:w-40">
            <Label htmlFor="filter-quality" className="text-xs text-muted-foreground">
              Kualitas
            </Label>
            <Select
              value={quality}
              onValueChange={(value) =>
                resetToFirstPage(setQuality)(value as MemorizationQuality | "all")
              }
            >
              <SelectTrigger id="filter-quality" className="mt-1 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua kualitas</SelectItem>
                {(
                  Object.entries(MEMORIZATION_QUALITY_LABELS) as [MemorizationQuality, string][]
                ).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div>
            <Label htmlFor="filter-date-from" className="text-xs text-muted-foreground">
              Dari Tanggal
            </Label>
            <Input
              id="filter-date-from"
              type="date"
              value={dateFrom}
              onChange={(event) => resetToFirstPage(setDateFrom)(event.target.value)}
              className="mt-1 w-full sm:w-40"
            />
          </div>
          <div>
            <Label htmlFor="filter-date-to" className="text-xs text-muted-foreground">
              Sampai
            </Label>
            <Input
              id="filter-date-to"
              type="date"
              value={dateTo}
              onChange={(event) => resetToFirstPage(setDateTo)(event.target.value)}
              className="mt-1 w-full sm:w-40"
            />
          </div>
          <div className="flex gap-2 sm:pb-0.5">
            <Button variant="outline" onClick={() => void handleExport()}>
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Catat Setoran
            </Button>
          </div>
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat data setoran"
          description={error instanceof Error ? error.message : "Coba muat ulang."}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              Muat Ulang
            </Button>
          }
        />
      ) : (
        <DataTable
          manual
          columns={columns}
          rows={data?.rows ?? []}
          totalRows={data?.total ?? 0}
          getRowId={(row) => row.id}
          caption="Daftar Setoran Hafalan"
          searchLabel="setoran"
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          loading={isLoading}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
          sortColumnId={sortColumn}
          sortDirection={sortDirection}
          onSortChange={handleSortChange}
          emptyTitle="Belum ada setoran"
          emptyDescription="Catat setoran pertama dengan tombol Catat Setoran."
          emptyAction={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Catat Setoran
            </Button>
          }
          toolbarExtra={isFetching && !isLoading ? <Skeleton className="h-9 w-20" /> : null}
        />
      )}

      <CreateSetoranDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSaved={() => setPage(1)}
      />

      <SetoranForm
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        setoran={editing}
        onSaved={() => setPage(1)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus Setoran?"
        destructive
        confirmLabel="Hapus"
        loading={deleteSetoran.isPending}
        description={
          <p>
            Setoran <strong>{deleting?.student?.full_name}</strong> (
            {deleting?.surah?.latin_name ?? `surah ${deleting?.surah_id}`} ayat{" "}
            {deleting?.from_ayah}–{deleting?.to_ayah}) akan dihapus permanen.
          </p>
        }
        onConfirm={confirmDelete}
      />
    </>
  );
}

/** Distinct halaqah list derived from the form options (student → halaqah). */
function halaqahOptions(
  students: { halaqahId: string | null; halaqahName: string | null }[],
): { id: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const student of students) {
    if (student.halaqahId && student.halaqahName) {
      seen.set(student.halaqahId, student.halaqahName);
    }
  }
  return [...seen.entries()].map(([id, name]) => ({ id, name }));
}

// ---------------------------------------------------------------------------
// Tab 2: Progres Santri
// ---------------------------------------------------------------------------

function ProgresTab() {
  const { data: options } = useSetoranFormOptions();
  const [studentId, setStudentId] = useState<string>("");

  const effectiveStudentId = studentId || options?.students[0]?.id || "";

  return (
    <div className="space-y-4">
      <div className="max-w-sm">
        <Label htmlFor="progress-student" className="text-xs text-muted-foreground">
          Santri
        </Label>
        <Select value={effectiveStudentId} onValueChange={setStudentId}>
          <SelectTrigger id="progress-student" className="mt-1 w-full">
            <SelectValue placeholder="Pilih Santri" />
          </SelectTrigger>
          <SelectContent>
            {(options?.students ?? []).map((student) => (
              <SelectItem key={student.id} value={student.id}>
                {student.full_name}
                {student.halaqahName ? ` — ${student.halaqahName}` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {effectiveStudentId ? (
        <StudentProgress
          studentId={effectiveStudentId}
          studentName={
            options?.students.find((student) => student.id === effectiveStudentId)?.full_name ?? ""
          }
        />
      ) : (
        <EmptyState
          title="Belum ada Santri aktif"
          description="Tambahkan Santri terlebih dahulu untuk melihat progres hafalan."
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 3: Rekap per halaqah per bulan
// ---------------------------------------------------------------------------

function RekapTab() {
  const now = new Date();
  const [month, setMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
  );
  const [halaqahId, setHalaqahId] = useState<string>(ALL);

  const { data, isLoading, isError, error, refetch } = useHalaqahRecap(
    month,
    halaqahId === ALL ? undefined : halaqahId,
  );

  const halaqahs = useMemo(
    () => (data ?? []).map((row) => ({ id: row.halaqahId, name: row.halaqahName })),
    [data],
  );

  const handleExport = async () => {
    try {
      const rows = data ?? [];
      if (rows.length === 0) {
        toast.info("Tidak ada data untuk diekspor.");
        return;
      }
      exportCsv(
        `rekap-hafalan-${month}`,
        [
          { header: "Halaqah", value: (row: HalaqahRecapRow) => row.halaqahName },
          { header: "Santri Setoran", value: (row: HalaqahRecapRow) => row.activeStudents },
          { header: "Total Setoran", value: (row: HalaqahRecapRow) => row.total },
          { header: "Ziyadah", value: (row: HalaqahRecapRow) => row.ziyadah },
          { header: "Murojaah", value: (row: HalaqahRecapRow) => row.murojaah },
          { header: "Tilawah", value: (row: HalaqahRecapRow) => row.tilawah },
          { header: "Lancar", value: (row: HalaqahRecapRow) => row.lancar },
          { header: "Cukup", value: (row: HalaqahRecapRow) => row.cukup },
          { header: "Perlu Diulang", value: (row: HalaqahRecapRow) => row.perluDiulang },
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

  const columns: DataTableColumn<HalaqahRecapRow>[] = [
    {
      id: "halaqah",
      header: "Halaqah",
      cell: (row) => <span className="font-medium">{row.halaqahName}</span>,
    },
    {
      id: "santri",
      header: "Santri Setoran",
      cell: (row) => row.activeStudents,
      align: "center",
      className: "w-24",
    },
    {
      id: "total",
      header: "Total",
      cell: (row) => <span className="font-semibold">{row.total}</span>,
      align: "center",
      className: "w-20",
    },
    { id: "ziyadah", header: "Ziyadah", cell: (row) => row.ziyadah, align: "center" },
    { id: "murojaah", header: "Murojaah", cell: (row) => row.murojaah, align: "center" },
    { id: "tilawah", header: "Tilawah", cell: (row) => row.tilawah, align: "center" },
    { id: "lancar", header: "Lancar", cell: (row) => row.lancar, align: "center" },
    { id: "cukup", header: "Cukup", cell: (row) => row.cukup, align: "center" },
    { id: "perlu", header: "Perlu Diulang", cell: (row) => row.perluDiulang, align: "center" },
    {
      id: "aksi",
      header: "Aksi",
      align: "right",
      hideable: false,
      className: "w-32",
      cell: (row) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setHalaqahId(row.halaqahId)}
            aria-label={`Saring ke ${row.halaqahName}`}
          >
            <Eye className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div>
          <Label htmlFor="rekap-month" className="text-xs text-muted-foreground">
            Bulan
          </Label>
          <Input
            id="rekap-month"
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className="mt-1 w-full sm:w-44"
          />
        </div>

        <div>
          <Label htmlFor="rekap-halaqah" className="text-xs text-muted-foreground">
            Halaqah
          </Label>
          <Select value={halaqahId} onValueChange={setHalaqahId}>
            <SelectTrigger id="rekap-halaqah" className="mt-1 w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua halaqah</SelectItem>
              {halaqahs.map((halaqah) => (
                <SelectItem key={halaqah.id} value={halaqah.id}>
                  {halaqah.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button variant="outline" className="sm:mb-0.5" onClick={() => void handleExport()}>
          <Download className="h-4 w-4" />
          Export
        </Button>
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
          getRowId={(row) => row.halaqahId}
          caption={`Rekap Hafalan ${month}`}
          loading={isLoading}
          emptyTitle="Belum ada setoran bulan ini"
          emptyDescription="Setoran yang tercatat pada bulan ini akan tampil di sini."
        />
      )}
    </>
  );
}
