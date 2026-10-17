import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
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
import type { GalleryRow } from "@/features/konten/api";
import { GalleryForm } from "@/features/konten/gallery-form";
import { useDeleteGalleryItem, useGalleryList } from "@/features/konten/hooks";
import { GALLERY_CATEGORY_OPTIONS, categoryLabel } from "@/features/konten/schema";

type StatusFilter = "all" | "published" | "draft";

export default function Galeri() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"title" | "sort_order" | "created_at">("created_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<GalleryRow | null>(null);
  const [deleting, setDeleting] = useState<GalleryRow | null>(null);

  const deleteItem = useDeleteGalleryItem();

  const { data, isLoading, isError, error, refetch } = useGalleryList({
    search: search || undefined,
    category,
    status,
    page,
    pageSize,
    sortColumn,
    sortDirection,
  });

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    if (["title", "sort_order", "created_at"].includes(columnId)) {
      setSortColumn(columnId as typeof sortColumn);
      setSortDirection(direction);
      setPage(1);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    await deleteItem.mutateAsync(deleting.id);
    toast.success("Foto galeri dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<GalleryRow>[] = [
    {
      id: "foto",
      header: "Foto",
      sortValue: (row) => row.title,
      cell: (row) => (
        <div className="flex items-center gap-3">
          <img
            src={row.image_url}
            alt=""
            width={64}
            height={40}
            loading="lazy"
            decoding="async"
            className="h-10 w-16 rounded-md border bg-muted/40 object-cover"
          />
          <div className="space-y-0.5">
            <p className="font-medium">{row.title}</p>
            {row.caption ? (
              <p className="line-clamp-1 text-xs text-muted-foreground">{row.caption}</p>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      id: "kategori",
      header: "Kategori",
      cell: (row) => (
        <ToneBadge tone="neutral">
          {categoryLabel(GALLERY_CATEGORY_OPTIONS, row.category)}
        </ToneBadge>
      ),
      className: "w-32",
    },
    {
      id: "urutan",
      header: "Urutan",
      sortValue: (row) => row.sort_order,
      align: "center",
      className: "w-24",
      cell: (row) => <span className="text-sm text-muted-foreground">{row.sort_order}</span>,
    },
    {
      id: "status",
      header: "Status",
      sortValue: (row) => (row.is_published ? 1 : 0),
      align: "center",
      className: "w-28",
      cell: (row) => (
        <ToneBadge tone={row.is_published ? "success" : "neutral"}>
          {row.is_published ? "Tampil" : "Tersembunyi"}
        </ToneBadge>
      ),
    },
    {
      id: "aksi",
      header: "Aksi",
      align: "right",
      hideable: false,
      className: "w-24",
      cell: (row) => (
        <div className="flex justify-end gap-1">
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
        title="Konten Galeri"
        description="Kelola foto galeri yang tampil di halaman publik Galeri."
        path="/admin/konten/galeri"
      />

      <PageHeader
        title="Konten Galeri"
        description="Unggah foto kegiatan dan fasilitas, lengkapi keterangan, lalu atur urutannya."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Tambah Foto
          </Button>
        }
      />

      <div className="grid gap-3 sm:max-w-2xl sm:grid-cols-2">
        <div>
          <Label htmlFor="filter-gallery-category" className="text-xs text-muted-foreground">
            Kategori
          </Label>
          <Select
            value={category}
            onValueChange={(value) => {
              setCategory(value);
              setPage(1);
            }}
          >
            <SelectTrigger id="filter-gallery-category" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua kategori</SelectItem>
              {GALLERY_CATEGORY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-gallery-status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as StatusFilter);
              setPage(1);
            }}
          >
            <SelectTrigger id="filter-gallery-status" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua status</SelectItem>
              <SelectItem value="published">Tampil</SelectItem>
              <SelectItem value="draft">Tersembunyi</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat galeri"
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
          caption="Daftar foto galeri"
          searchLabel="foto galeri"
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
          emptyTitle="Belum ada foto"
          emptyDescription="Unggah foto pertama untuk halaman publik Galeri."
          emptyAction={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Tambah Foto
            </Button>
          }
        />
      )}

      <GalleryForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        item={editing}
        onSaved={() => setPage(1)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus foto galeri?"
        destructive
        confirmLabel="Hapus"
        loading={deleteItem.isPending}
        description={
          <p>
            Foto <strong>{deleting?.title}</strong> akan dihapus dari galeri.
          </p>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
