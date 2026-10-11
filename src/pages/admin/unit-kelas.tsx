import { useMemo, useState } from "react";
import { Download, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ClassForm } from "@/features/kelas/class-form";
import { CreateClassDialog } from "@/features/kelas/create-class-dialog";
import { ClassDetail } from "@/features/kelas/class-detail";
import { useClassFormOptions, useClasses, useDeleteClass } from "@/features/kelas/hooks";
import type { ClassRow } from "@/features/kelas/api";
import { exportCsv } from "@/lib/csv";

const ALL = "__all__";

export default function UnitKelas() {
  // `search` is owned by DataTable's debounced SearchInput, which reports the
  // query through onSearchChange below.
  const [search, setSearch] = useState("");
  const [unitId, setUnitId] = useState<string>(ALL);
  const [academicYearId, setAcademicYearId] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"name" | "created_at">("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ClassRow | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ClassRow | null>(null);

  const { data: options } = useClassFormOptions();
  const deleteClass = useDeleteClass();

  const filters = useMemo(
    () => ({
      search: search || undefined,
      unitId: unitId === ALL ? undefined : unitId,
      academicYearId: academicYearId === ALL ? undefined : academicYearId,
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }),
    [search, unitId, academicYearId, page, pageSize, sortColumn, sortDirection],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useClasses(filters);

  /**
   * Wrap a filter setter so any change also returns to page 1 — staying on page
   * 5 of a filtered-out result set would render an empty table.
   */
  const resetToFirstPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    // Only these columns have a server-side ORDER BY; anything else stays local.
    if (["name", "created_at"].includes(columnId)) {
      setSortColumn(columnId as typeof sortColumn);
      setSortDirection(direction);
      setPage(1);
    }
  };

  const handleExport = async () => {
    try {
      // Export what the user is looking at: the current page.
      const rows = data?.rows ?? [];
      if (rows.length === 0) {
        toast.info("Tidak ada data untuk diekspor.");
        return;
      }
      exportCsv(
        `data-kelas-${new Date().toISOString().slice(0, 10)}`,
        [
          { header: "Nama Kelas", value: (row: ClassRow) => row.name },
          { header: "Unit", value: (row: ClassRow) => row.unit?.code ?? "" },
          { header: "Tahun Ajaran", value: (row: ClassRow) => row.academicYear?.name ?? "" },
          { header: "Wali Kelas", value: (row: ClassRow) => row.waliKelas?.full_name ?? "" },
          { header: "Kapasitas", value: (row: ClassRow) => row.capacity ?? "" },
          { header: "Jumlah Santri", value: (row: ClassRow) => row.studentCount },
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
    await deleteClass.mutateAsync(deleting.id);
    toast.success("Data kelas dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<ClassRow>[] = [
    {
      id: "nama",
      header: "Kelas",
      sortValue: (row) => row.name,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.name}</p>
          <p className="truncate text-xs text-muted-foreground">{row.academicYear?.name ?? "-"}</p>
        </div>
      ),
    },
    {
      id: "unit",
      header: "Unit",
      cell: (row) =>
        row.unit?.code ? (
          <span className="font-semibold">{row.unit.code}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
      align: "center",
      className: "w-20",
    },
    {
      id: "wali_kelas",
      header: "Wali Kelas",
      cell: (row) => row.waliKelas?.full_name ?? <span className="text-muted-foreground">-</span>,
    },
    {
      id: "kapasitas",
      header: "Terisi / Kapasitas",
      cell: (row) => (
        <span className="font-mono text-xs">
          {row.studentCount}/{row.capacity ?? "∞"}
        </span>
      ),
      align: "center",
      className: "w-36",
    },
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
            onClick={() => setDetailId(row.id)}
            aria-label={`Lihat detail ${row.name}`}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditing(row)}
            aria-label={`Ubah ${row.name}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeleting(row)}
            aria-label={`Hapus ${row.name}`}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Seo
        title="Unit & Kelas"
        description="Kelola kelas RA, TPA, dan MDA beserta wali kelasnya."
        path="/admin/unit-kelas"
      />

      <PageHeader
        title="Unit & Kelas"
        description="Kelola kelas per unit, tahun ajaran, wali kelas, dan kapasitas."
        actions={
          <>
            <Button variant="outline" onClick={() => void handleExport()}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Tambah Kelas
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Label htmlFor="filter-unit" className="text-xs text-muted-foreground">
            Unit
          </Label>
          <Select value={unitId} onValueChange={(value) => resetToFirstPage(setUnitId)(value)}>
            <SelectTrigger id="filter-unit" className="mt-1 w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua unit</SelectItem>
              {(options?.units ?? []).map((unit) => (
                <SelectItem key={unit.id} value={unit.id}>
                  {unit.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1">
          <Label htmlFor="filter-year" className="text-xs text-muted-foreground">
            Tahun Ajaran
          </Label>
          <Select
            value={academicYearId}
            onValueChange={(value) => resetToFirstPage(setAcademicYearId)(value)}
          >
            <SelectTrigger id="filter-year" className="mt-1 w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua tahun ajaran</SelectItem>
              {(options?.academicYears ?? []).map((year) => (
                <SelectItem key={year.id} value={year.id}>
                  {year.name}
                  {year.isActive ? " (aktif)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat data kelas"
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
          caption="Daftar Kelas"
          searchLabel="Kelas"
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
          emptyTitle="Belum ada data kelas"
          emptyDescription="Tambahkan kelas pertama untuk memulai."
          emptyAction={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Tambah Kelas
            </Button>
          }
          toolbarExtra={isFetching && !isLoading ? <Skeleton className="h-9 w-20" /> : null}
        />
      )}

      <CreateClassDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSaved={() => setPage(1)}
      />

      <ClassForm
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        kelas={editing}
        onSaved={() => setPage(1)}
      />

      <ClassDetail classId={detailId} onOpenChange={(open) => !open && setDetailId(null)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus Data Kelas?"
        destructive
        confirmLabel="Hapus"
        loading={deleteClass.isPending}
        description={
          <>
            <p>
              Kelas <strong>{deleting?.name}</strong> ({deleting?.unit?.code}) akan dihapus
              permanen.
            </p>
            <p className="text-muted-foreground">
              {deleting?.studentCount
                ? `${deleting.studentCount} santri di kelas ini tetap tersimpan, hanya kehilangan penugasan kelasnya.`
                : "Tidak ada santri yang ditautkan ke kelas ini."}
            </p>
          </>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
