import { useMemo, useState } from "react";
import { Download, Eye, Pencil, Plus, Power, Trash2, UserRoundPlus } from "lucide-react";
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
import { TeacherForm } from "@/features/ustadz/teacher-form";
import { CreateTeacherDialog } from "@/features/ustadz/create-teacher-dialog";
import { TeacherDetail } from "@/features/ustadz/teacher-detail";
import { useDeleteTeacher, useTeachers, useUpdateTeacher } from "@/features/ustadz/hooks";
import type { TeacherRow } from "@/features/ustadz/api";
import { exportCsv } from "@/lib/csv";
import { ToneBadge } from "@/components/shared/status-badge";

type TeacherStatusFilter = "aktif" | "nonaktif" | "all";

const STATUS_FILTER_LABELS: Record<TeacherStatusFilter, string> = {
  all: "Semua status",
  aktif: "Aktif",
  nonaktif: "Nonaktif",
};

export default function Ustadz() {
  // `search` is owned by DataTable's debounced SearchInput, which reports the
  // query through onSearchChange below.
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TeacherStatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"full_name" | "title" | "created_at">("full_name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherRow | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<TeacherRow | null>(null);

  const deleteTeacher = useDeleteTeacher();
  const updateTeacher = useUpdateTeacher();

  const filters = useMemo(
    () => ({
      search: search || undefined,
      status,
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }),
    [search, status, page, pageSize, sortColumn, sortDirection],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useTeachers(filters);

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
    if (["full_name", "title", "created_at"].includes(columnId)) {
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
        `data-ustadz-${new Date().toISOString().slice(0, 10)}`,
        [
          { header: "Nama", value: (row: TeacherRow) => row.full_name },
          {
            header: "Jenis Kelamin",
            value: (row: TeacherRow) => (row.gender === "L" ? "Laki-laki" : "Perempuan"),
          },
          { header: "Gelar/Jabatan", value: (row: TeacherRow) => row.title ?? "" },
          { header: "Telepon", value: (row: TeacherRow) => row.phone ?? "" },
          { header: "Keahlian", value: (row: TeacherRow) => row.expertise.join("; ") },
          { header: "Status", value: (row: TeacherRow) => (row.is_active ? "Aktif" : "Nonaktif") },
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
    await deleteTeacher.mutateAsync(deleting.id);
    toast.success("Data Ustadz dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<TeacherRow>[] = [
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
            {row.title ? (
              <p className="truncate text-xs text-muted-foreground">{row.title}</p>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      id: "telepon",
      header: "Telepon",
      cell: (row) => row.phone ?? <span className="text-muted-foreground">-</span>,
    },
    {
      id: "keahlian",
      header: "Keahlian",
      defaultHidden: true,
      cell: (row) =>
        row.expertise.length > 0 ? (
          <span className="text-sm">{row.expertise.join(", ")}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      id: "status",
      header: "Status",
      sortValue: (row) => (row.is_active ? "aktif" : "nonaktif"),
      cell: (row) => (
        <div className="flex items-center justify-center gap-1">
          <ToneBadge tone={row.is_active ? "success" : "neutral"}>
            {row.is_active ? "Aktif" : "Nonaktif"}
          </ToneBadge>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-primary"
            disabled={updateTeacher.isPending}
            onClick={async () => {
              try {
                await updateTeacher.mutateAsync({
                  id: row.id,
                  input: { is_active: !row.is_active },
                });
                toast.success(
                  row.is_active
                    ? `${row.full_name} dijadikan nonaktif.`
                    : `${row.full_name} diaktifkan kembali.`,
                );
              } catch (cause) {
                toast.error("Gagal mengubah status ustadz.", {
                  description: cause instanceof Error ? cause.message : "Coba lagi.",
                });
              }
            }}
            aria-label={
              row.is_active ? `Nonaktifkan ${row.full_name}` : `Aktifkan ${row.full_name}`
            }
            title={row.is_active ? "Nonaktifkan" : "Aktifkan"}
          >
            <Power className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      ),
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
        title="Data Ustadz"
        description="Kelola data ustadz, ustadzah, dan staf Salsabil Sinaa."
        path="/admin/ustadz"
      />

      <PageHeader
        title="Data Ustadz & Staf"
        description="Kelola data ustadz, ustadzah, dan staf sekolah."
        actions={
          <>
            <Button variant="outline" onClick={() => void handleExport()}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <UserRoundPlus className="h-4 w-4" />
              Tambah Ustadz
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 sm:max-w-48">
          <Label htmlFor="filter-status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            value={status}
            onValueChange={(value) => resetToFirstPage(setStatus)(value as TeacherStatusFilter)}
          >
            <SelectTrigger id="filter-status" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(STATUS_FILTER_LABELS) as TeacherStatusFilter[]).map((value) => (
                <SelectItem key={value} value={value}>
                  {STATUS_FILTER_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat data Ustadz"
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
          caption="Daftar Ustadz dan Staf"
          searchLabel="Ustadz"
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
          emptyTitle="Belum ada data Ustadz"
          emptyDescription="Tambahkan ustadz atau staf pertama untuk memulai."
          emptyAction={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Tambah Ustadz
            </Button>
          }
          toolbarExtra={isFetching && !isLoading ? <Skeleton className="h-9 w-20" /> : null}
        />
      )}

      <CreateTeacherDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSaved={() => setPage(1)}
      />

      <TeacherForm
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        teacher={editing}
        onSaved={() => setPage(1)}
      />

      <TeacherDetail teacherId={detailId} onOpenChange={(open) => !open && setDetailId(null)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus Data Ustadz?"
        destructive
        confirmLabel="Hapus"
        loading={deleteTeacher.isPending}
        description={
          <>
            <p>
              Data <strong>{deleting?.full_name}</strong> akan dihapus permanen.
            </p>
            <p className="text-muted-foreground">
              Akun login terkait tidak ikut terhapus, namun profilnya tidak lagi terhubung.
            </p>
          </>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
