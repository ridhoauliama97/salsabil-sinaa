import { useState } from "react";
import { CalendarDays, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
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
import { ActivityForm } from "@/features/konten/activity-form";
import type { ActivityRow } from "@/features/konten/api";
import { useActivitiesList, useDeleteActivity } from "@/features/konten/hooks";
import { ACTIVITY_CATEGORY_OPTIONS, categoryLabel } from "@/features/konten/schema";
import { formatTanggal } from "@/lib/format";

type StatusFilter = "all" | "published" | "draft";

export default function Kegiatan() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"title" | "published_at" | "created_at">(
    "created_at",
  );
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ActivityRow | null>(null);
  const [deleting, setDeleting] = useState<ActivityRow | null>(null);

  const deleteActivity = useDeleteActivity();

  const { data, isLoading, isFetching, isError, error, refetch } = useActivitiesList({
    search: search || undefined,
    category: category === "all" ? "all" : (category as ActivityRow["category"]),
    status,
    page,
    pageSize,
    sortColumn,
    sortDirection,
  });

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    if (["title", "published_at", "created_at"].includes(columnId)) {
      setSortColumn(columnId as typeof sortColumn);
      setSortDirection(direction);
      setPage(1);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    await deleteActivity.mutateAsync(deleting.id);
    toast.success("Kegiatan dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<ActivityRow>[] = [
    {
      id: "judul",
      header: "Judul",
      sortValue: (row) => row.title,
      cell: (row) => (
        <div className="max-w-md space-y-0.5">
          <p className="font-medium">{row.title}</p>
          {row.schedule ? (
            <p className="line-clamp-1 text-xs text-muted-foreground">{row.schedule}</p>
          ) : null}
        </div>
      ),
    },
    {
      id: "kategori",
      header: "Kategori",
      cell: (row) => (
        <ToneBadge tone="neutral">
          {categoryLabel(ACTIVITY_CATEGORY_OPTIONS, row.category)}
        </ToneBadge>
      ),
      className: "w-36",
    },
    {
      id: "status",
      header: "Status",
      sortValue: (row) => (row.is_published ? 1 : 0),
      align: "center",
      className: "w-28",
      cell: (row) => (
        <ToneBadge tone={row.is_published ? "success" : "neutral"}>
          {row.is_published ? "Terbit" : "Draf"}
        </ToneBadge>
      ),
    },
    {
      id: "tanggal",
      header: "Terbit",
      sortValue: (row) => row.published_at ?? "",
      className: "w-40",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">
          {row.published_at ? formatTanggal(row.published_at) : "Belum terbit"}
        </span>
      ),
    },
    {
      id: "aksi",
      header: "Aksi",
      align: "right",
      hideable: false,
      className: "w-32",
      cell: (row) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" asChild>
            <a
              href={`/kegiatan/${row.slug}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`Lihat ${row.title} di situs`}
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setEditing(row);
              setFormOpen(true);
            }}
            aria-label={`Ubah ${row.title}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleting(row)}
            aria-label={`Hapus ${row.title}`}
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
        title="Konten Kegiatan"
        description="Kelola agenda kegiatan yang tampil di halaman publik Kegiatan."
        path="/admin/konten/kegiatan"
      />

      <PageHeader
        title="Konten Kegiatan"
        description="Atur agenda kegiatan, jadwal, lokasi, dan pesertanya."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Tambah Kegiatan
          </Button>
        }
      />

      <div className="grid gap-3 sm:max-w-2xl sm:grid-cols-2">
        <div>
          <Label htmlFor="filter-activity-category" className="text-xs text-muted-foreground">
            Kategori
          </Label>
          <Select
            value={category}
            onValueChange={(value) => {
              setCategory(value);
              setPage(1);
            }}
          >
            <SelectTrigger id="filter-activity-category" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua kategori</SelectItem>
              {ACTIVITY_CATEGORY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-activity-status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as StatusFilter);
              setPage(1);
            }}
          >
            <SelectTrigger id="filter-activity-status" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua status</SelectItem>
              <SelectItem value="published">Terbit</SelectItem>
              <SelectItem value="draft">Draf</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat kegiatan"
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
          caption="Daftar kegiatan"
          searchLabel="kegiatan"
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
          emptyTitle="Belum ada kegiatan"
          emptyDescription="Tambahkan agenda pertama agar tampil di halaman Kegiatan."
          emptyAction={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Tambah Kegiatan
            </Button>
          }
          toolbarExtra={
            isFetching && !isLoading ? (
              <CalendarDays className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            ) : null
          }
        />
      )}

      <ActivityForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        activity={editing}
        onSaved={() => setPage(1)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus kegiatan?"
        destructive
        confirmLabel="Hapus"
        loading={deleteActivity.isPending}
        description={
          <p>
            Kegiatan <strong>{deleting?.title}</strong> akan dihapus permanen.
          </p>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
