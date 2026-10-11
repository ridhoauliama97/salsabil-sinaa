import { useMemo, useState } from "react";
import { Download, Eye, Pencil, Plus, Power, Trash2 } from "lucide-react";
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
import { HalaqahForm } from "@/features/halaqah/halaqah-form";
import { CreateHalaqahDialog } from "@/features/halaqah/create-halaqah-dialog";
import { HalaqahDetail } from "@/features/halaqah/halaqah-detail";
import { useDeleteHalaqah, useHalaqah, useHalaqahFormOptions, useUpdateHalaqah } from "@/features/halaqah/hooks";
import type { HalaqahRow } from "@/features/halaqah/api";
import { exportCsv } from "@/lib/csv";

const ALL = "__all__";

type HalaqahStatusFilter = "aktif" | "nonaktif" | "all";

const STATUS_FILTER_LABELS: Record<HalaqahStatusFilter, string> = {
  all: "Semua status",
  aktif: "Aktif",
  nonaktif: "Nonaktif",
};

export default function Halaqah() {
  // `search` is owned by DataTable's debounced SearchInput, which reports the
  // query through onSearchChange below.
  const [search, setSearch] = useState("");
  const [unitId, setUnitId] = useState<string>(ALL);
  const [status, setStatus] = useState<HalaqahStatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"name" | "created_at">("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<HalaqahRow | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<HalaqahRow | null>(null);

  const { data: options } = useHalaqahFormOptions();
  const deleteHalaqah = useDeleteHalaqah();
  const updateHalaqah = useUpdateHalaqah();

  const filters = useMemo(
    () => ({
      search: search || undefined,
      unitId: unitId === ALL ? undefined : unitId,
      status,
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }),
    [search, unitId, status, page, pageSize, sortColumn, sortDirection],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useHalaqah(filters);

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
        `data-halaqah-${new Date().toISOString().slice(0, 10)}`,
        [
          { header: "Nama", value: (row: HalaqahRow) => row.name },
          { header: "Musyrif", value: (row: HalaqahRow) => row.musyrif?.full_name ?? "" },
          { header: "Unit", value: (row: HalaqahRow) => row.unit?.code ?? "" },
          { header: "Ruang", value: (row: HalaqahRow) => row.room ?? "" },
          { header: "Kapasitas", value: (row: HalaqahRow) => row.capacity ?? "" },
          { header: "Anggota", value: (row: HalaqahRow) => row.memberCount },
          {
            header: "Status",
            value: (row: HalaqahRow) => (row.is_active ? "Aktif" : "Nonaktif"),
          },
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
    await deleteHalaqah.mutateAsync(deleting.id);
    toast.success("Data halaqah dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<HalaqahRow>[] = [
    {
      id: "nama",
      header: "Halaqah",
      sortValue: (row) => row.name,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.name}</p>
          {row.room ? <p className="truncate text-xs text-muted-foreground">{row.room}</p> : null}
        </div>
      ),
    },
    {
      id: "musyrif",
      header: "Musyrif",
      cell: (row) => row.musyrif?.full_name ?? <span className="text-muted-foreground">-</span>,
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
      id: "terisi",
      header: "Anggota",
      cell: (row) => (
        <span className="font-mono text-xs">
          {row.memberCount}/{row.capacity ?? "∞"}
        </span>
      ),
      align: "center",
      className: "w-20",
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
            disabled={updateHalaqah.isPending}
            onClick={async () => {
              try {
                await updateHalaqah.mutateAsync({
                  id: row.id,
                  input: { is_active: !row.is_active },
                });
                toast.success(
                  row.is_active
                    ? `${row.name} dijadikan nonaktif.`
                    : `${row.name} diaktifkan kembali.`,
                );
              } catch (cause) {
                toast.error("Gagal mengubah status halaqah.", {
                  description: cause instanceof Error ? cause.message : "Coba lagi.",
                });
              }
            }}
            aria-label={
              row.is_active ? `Nonaktifkan ${row.name}` : `Aktifkan ${row.name}`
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
        title="Halaqah"
        description="Kelola halaqah tahfiz, musyrif, dan anggotanya."
        path="/admin/halaqah"
      />

      <PageHeader
        title="Halaqah"
        description="Kelola kelompok tahfiz: musyrif, anggota, dan jadwalnya."
        actions={
          <>
            <Button variant="outline" onClick={() => void handleExport()}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Tambah Halaqah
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

        <div className="flex-1 sm:max-w-48">
          <Label htmlFor="filter-status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            value={status}
            onValueChange={(value) => resetToFirstPage(setStatus)(value as HalaqahStatusFilter)}
          >
            <SelectTrigger id="filter-status" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(STATUS_FILTER_LABELS) as HalaqahStatusFilter[]).map((value) => (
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
          title="Gagal memuat data halaqah"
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
          caption="Daftar Halaqah"
          searchLabel="Halaqah"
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
          emptyTitle="Belum ada data halaqah"
          emptyDescription="Tambahkan halaqah pertama untuk memulai."
          emptyAction={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Tambah Halaqah
            </Button>
          }
          toolbarExtra={isFetching && !isLoading ? <Skeleton className="h-9 w-20" /> : null}
        />
      )}

      <CreateHalaqahDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSaved={() => setPage(1)}
      />

      <HalaqahForm
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        halaqah={editing}
        onSaved={() => setPage(1)}
      />

      <HalaqahDetail halaqahId={detailId} onOpenChange={(open) => !open && setDetailId(null)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus Data Halaqah?"
        destructive
        confirmLabel="Hapus"
        loading={deleteHalaqah.isPending}
        description={
          <>
            <p>
              Halaqah <strong>{deleting?.name}</strong> akan dihapus permanen.
            </p>
            <p className="text-muted-foreground">
              {deleting?.memberCount
                ? `${deleting.memberCount} anggota dikeluarkan dari halaqah ini. Santri tetap terdaftar, data hafalan tidak ikut terhapus.`
                : "Halaqah ini belum memiliki anggota."}
            </p>
          </>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
