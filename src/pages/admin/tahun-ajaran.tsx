import { useState } from "react";
import { CalendarCheck, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { ToneBadge } from "@/components/shared/status-badge";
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
import { AcademicYearForm } from "@/features/tahun-ajaran/academic-year-form";
import type { AcademicYearRow } from "@/features/tahun-ajaran/api";
import {
  useAcademicYears,
  useActivateAcademicYear,
  useDeleteAcademicYear,
} from "@/features/tahun-ajaran/hooks";
import { formatTanggal } from "@/lib/format";

type StatusFilter = "all" | "active" | "inactive";

export default function TahunAjaran() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"name" | "start_date" | "is_active">("start_date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicYearRow | null>(null);
  const [activating, setActivating] = useState<AcademicYearRow | null>(null);
  const [deleting, setDeleting] = useState<AcademicYearRow | null>(null);

  const activateYear = useActivateAcademicYear();
  const deleteYear = useDeleteAcademicYear();

  const { data, isLoading, isFetching, isError, error, refetch } = useAcademicYears({
    search: search || undefined,
    status,
    page,
    pageSize,
    sortColumn,
    sortDirection,
  });

  const resetToFirstPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    if (["name", "start_date", "is_active"].includes(columnId)) {
      setSortColumn(columnId as typeof sortColumn);
      setSortDirection(direction);
      setPage(1);
    }
  };

  const confirmActivate = async () => {
    if (!activating) return;
    await activateYear.mutateAsync(activating.id);
    toast.success("Tahun ajaran diaktifkan.", {
      description: `${activating.name} kini menjadi tahun ajaran aktif.`,
    });
    setActivating(null);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    await deleteYear.mutateAsync(deleting.id);
    toast.success("Tahun ajaran dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<AcademicYearRow>[] = [
    {
      id: "name",
      header: "Tahun Ajaran",
      sortValue: (row) => row.name,
      cell: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-medium">{row.name}</span>
          {row.is_active ? <ToneBadge tone="success">Aktif</ToneBadge> : null}
        </div>
      ),
    },
    {
      id: "periode",
      header: "Periode",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">
          {formatTanggal(row.start_date)} – {formatTanggal(row.end_date)}
        </span>
      ),
    },
    {
      id: "kelas",
      header: "Kelas",
      cell: (row) => (
        <span className="tabular-nums">
          {row.class_count > 0 ? `${row.class_count} kelas` : "-"}
        </span>
      ),
      align: "center",
      className: "w-28",
    },
    {
      id: "status",
      header: "Status",
      sortValue: (row) => (row.is_active ? 1 : 0),
      cell: (row) => (
        <ToneBadge tone={row.is_active ? "success" : "neutral"}>
          {row.is_active ? "Aktif" : "Tidak aktif"}
        </ToneBadge>
      ),
      align: "center",
      className: "w-32",
    },
    {
      id: "aksi",
      header: "Aksi",
      align: "right",
      hideable: false,
      className: "w-36",
      cell: (row) => (
        <div className="flex justify-end gap-1">
          {!row.is_active ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setActivating(row)}
              aria-label={`Aktifkan ${row.name}`}
            >
              <CalendarCheck className="h-4 w-4" />
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setEditing(row);
              setFormOpen(true);
            }}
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
            disabled={row.class_count > 0}
            title={row.class_count > 0 ? "Tidak bisa dihapus: masih ada kelas" : undefined}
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
        title="Tahun Ajaran"
        description="Kelola tahun ajaran aktif Sekolah Salsabil Sinaa."
        path="/admin/tahun-ajaran"
      />

      <PageHeader
        title="Tahun Ajaran"
        description="Kelola periode tahun ajaran. Hanya satu tahun ajaran yang aktif di satu waktu."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Tambah Tahun Ajaran
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 sm:max-w-48">
          <Label htmlFor="filter-status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            value={status}
            onValueChange={(value) => resetToFirstPage(setStatus)(value as StatusFilter)}
          >
            <SelectTrigger id="filter-status" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua status</SelectItem>
              <SelectItem value="active">Aktif</SelectItem>
              <SelectItem value="inactive">Tidak aktif</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat tahun ajaran"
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
          caption="Daftar tahun ajaran"
          searchLabel="Tahun ajaran"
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
          emptyTitle="Belum ada tahun ajaran"
          emptyDescription="Tambahkan tahun ajaran pertama untuk memulai."
          emptyAction={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Tambah Tahun Ajaran
            </Button>
          }
          toolbarExtra={isFetching && !isLoading ? <Skeleton className="h-9 w-20" /> : null}
        />
      )}

      <AcademicYearForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        year={editing}
        onSaved={() => setPage(1)}
      />

      <ConfirmDialog
        open={Boolean(activating)}
        onOpenChange={(open) => !open && setActivating(null)}
        title="Aktifkan tahun ajaran ini?"
        confirmLabel="Aktifkan"
        loading={activateYear.isPending}
        description={
          <>
            <p>
              <strong>{activating?.name}</strong> akan menjadi tahun ajaran aktif.
            </p>
            <p className="text-muted-foreground">
              Tahun ajaran lain yang masih aktif otomatis dinonaktifkan.
            </p>
          </>
        }
        onConfirm={confirmActivate}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus tahun ajaran?"
        destructive
        confirmLabel="Hapus"
        loading={deleteYear.isPending}
        description={
          <p>
            Tahun ajaran <strong>{deleting?.name}</strong> akan dihapus permanen.
          </p>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
