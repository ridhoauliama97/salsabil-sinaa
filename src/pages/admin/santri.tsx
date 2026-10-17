import { useMemo, useState } from "react";
import { Download, Eye, Pencil, Plus, Trash2, UserRoundPlus } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { StatusBadge } from "@/components/shared/status-badge";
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
import { StudentForm } from "@/features/santri/student-form";
import { CreateStudentDialog } from "@/features/santri/create-student-dialog";
import { StudentDetail } from "@/features/santri/student-detail";
import { useDeleteStudent, useStudentFormOptions, useStudents } from "@/features/santri/hooks";
import type { StudentRow } from "@/features/santri/api";
import { exportCsv } from "@/lib/csv";
import { STUDENT_STATUS_LABELS, type StudentStatus } from "@/types/common";

const ALL = "__all__";

export default function Santri() {
  // `search` is owned by DataTable's debounced SearchInput, which reports the
  // query through onSortChange's sibling callback below.
  const [search, setSearch] = useState("");
  const [unitCode, setUnitCode] = useState<string>(ALL);
  const [status, setStatus] = useState<StudentStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"full_name" | "nis" | "created_at" | "status">(
    "full_name",
  );
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRow | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<StudentRow | null>(null);

  const { data: options } = useStudentFormOptions();
  const deleteStudent = useDeleteStudent();

  // The list filters by class id, not by unit code: see the note in `listStudents`.
  // An empty array is meaningful — it means the unit has no classes, and
  // `listStudents` then returns no rows rather than dropping the filter.
  const classIdsForUnit = useMemo(() => {
    if (unitCode === ALL || !options) return undefined;
    const unit = options.units.find((item) => item.code === unitCode);
    if (!unit) return [];
    return options.classes.filter((item) => item.unitCode === unit.code).map((item) => item.id);
  }, [options, unitCode]);

  const filters = useMemo(
    () => ({
      search: search || undefined,
      classIds: classIdsForUnit,
      status,
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }),
    [search, classIdsForUnit, status, page, pageSize, sortColumn, sortDirection],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useStudents(filters);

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
    if (["full_name", "nis", "status", "created_at"].includes(columnId)) {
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
        `data-santri-${new Date().toISOString().slice(0, 10)}`,
        [
          { header: "NIS", value: (row: StudentRow) => row.nis },
          { header: "Nama", value: (row: StudentRow) => row.full_name },
          {
            header: "Jenis Kelamin",
            value: (row: StudentRow) => (row.gender === "L" ? "Laki-laki" : "Perempuan"),
          },
          { header: "Unit", value: (row: StudentRow) => row.classes?.units?.code ?? "" },
          { header: "Kelas", value: (row: StudentRow) => row.classes?.name ?? "" },
          { header: "Status", value: (row: StudentRow) => STUDENT_STATUS_LABELS[row.status] },
          { header: "Tempat Lahir", value: (row: StudentRow) => row.birth_place ?? "" },
          { header: "Tanggal Lahir", value: (row: StudentRow) => row.birth_date ?? "" },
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
    await deleteStudent.mutateAsync(deleting.id);
    toast.success("Data Santri dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<StudentRow>[] = [
    {
      id: "nis",
      header: "NIS",
      sortValue: (row) => row.nis,
      cell: (row) => <span className="font-mono text-xs">{row.nis}</span>,
      className: "w-28",
    },
    {
      id: "nama",
      header: "Nama",
      sortValue: (row) => row.full_name,
      cell: (row) => (
        <div className="flex items-center gap-3">
          {row.photo_url ? (
            <img
              src={row.photo_url}
              alt=""
              width={32}
              height={32}
              loading="lazy"
              className="h-8 w-8 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground"
              aria-hidden="true"
            >
              {row.full_name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-medium">{row.full_name}</p>
            {row.nickname ? (
              <p className="truncate text-xs text-muted-foreground">{row.nickname}</p>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      id: "unit",
      header: "Unit",
      cell: (row) =>
        row.classes?.units?.code ? (
          <span className="font-semibold">{row.classes.units.code}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
      align: "center",
      className: "w-20",
    },
    {
      id: "kelas",
      header: "Kelas",
      cell: (row) => row.classes?.name ?? <span className="text-muted-foreground">-</span>,
    },
    {
      id: "status",
      header: "Status",
      sortValue: (row) => row.status,
      cell: (row) => <StatusBadge category="student" value={row.status} />,
      align: "center",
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
            aria-label={`Lihat detail ${row.full_name}`}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditing(row)}
            aria-label={`Ubah ${row.full_name}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeleting(row)}
            aria-label={`Hapus ${row.full_name}`}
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
        title="Data Santri"
        description="Kelola data Santri Salsabil Sinaa."
        path="/admin/santri"
      />

      <PageHeader
        title="Data Santri"
        description="Kelola data Santri per unit, kelas, dan tahun ajaran."
        actions={
          <>
            <Button variant="outline" onClick={() => void handleExport()}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <UserRoundPlus className="h-4 w-4" />
              Tambah Santri
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Label htmlFor="filter-unit" className="text-xs text-muted-foreground">
            Unit
          </Label>
          <Select value={unitCode} onValueChange={resetToFirstPage(setUnitCode)}>
            <SelectTrigger id="filter-unit" className="mt-1 w-full sm:w-40">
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

        <div className="flex-1 sm:max-w-48">
          <Label htmlFor="filter-status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            value={status}
            onValueChange={(value) => resetToFirstPage(setStatus)(value as StudentStatus | "all")}
          >
            <SelectTrigger id="filter-status" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua status</SelectItem>
              {(Object.keys(STUDENT_STATUS_LABELS) as StudentStatus[]).map((value) => (
                <SelectItem key={value} value={value}>
                  {STUDENT_STATUS_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat data Santri"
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
          caption="Daftar Santri"
          searchLabel="Santri"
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
          emptyTitle="Belum ada data Santri"
          emptyDescription="Tambahkan Santri pertama untuk memulai."
          emptyAction={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Tambah Santri
            </Button>
          }
          toolbarExtra={isFetching && !isLoading ? <Skeleton className="h-9 w-20" /> : null}
        />
      )}

      <CreateStudentDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSaved={() => setPage(1)}
      />

      <StudentForm
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        student={editing}
        onSaved={() => setPage(1)}
      />

      <StudentDetail studentId={detailId} onOpenChange={(open) => !open && setDetailId(null)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus Data Santri?"
        destructive
        confirmLabel="Hapus"
        loading={deleteStudent.isPending}
        description={
          <>
            <p>
              Data <strong>{deleting?.full_name}</strong> ({deleting?.nis}) akan dihapus permanen.
            </p>
            <p className="text-muted-foreground">
              Riwayat hafalan, absensi, dan tagihan yang terkait ikut terhapus.
            </p>
          </>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
