import { useState } from "react";
import { ExternalLink, Newspaper, Pencil, Plus, Trash2 } from "lucide-react";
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
import type { NewsRow } from "@/features/konten/api";
import { useDeleteNews, useNewsList } from "@/features/konten/hooks";
import { NewsForm } from "@/features/konten/news-form";
import { NEWS_CATEGORY_OPTIONS, categoryLabel } from "@/features/konten/schema";
import { formatTanggal } from "@/lib/format";

type StatusFilter = "all" | "published" | "draft";

export default function Berita() {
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
  const [editing, setEditing] = useState<NewsRow | null>(null);
  const [deleting, setDeleting] = useState<NewsRow | null>(null);

  const deleteNews = useDeleteNews();

  const { data, isLoading, isFetching, isError, error, refetch } = useNewsList({
    search: search || undefined,
    category,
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
    await deleteNews.mutateAsync(deleting.id);
    toast.success("Berita dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<NewsRow>[] = [
    {
      id: "judul",
      header: "Judul",
      sortValue: (row) => row.title,
      cell: (row) => (
        <div className="max-w-md space-y-0.5">
          <p className="font-medium">{row.title}</p>
          {row.excerpt ? (
            <p className="line-clamp-1 text-xs text-muted-foreground">{row.excerpt}</p>
          ) : null}
        </div>
      ),
    },
    {
      id: "kategori",
      header: "Kategori",
      cell: (row) => (
        <ToneBadge tone="neutral">{categoryLabel(NEWS_CATEGORY_OPTIONS, row.category)}</ToneBadge>
      ),
      className: "w-32",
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
              href={`/berita/${row.slug}`}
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
        title="Konten Berita"
        description="Kelola berita yang tampil di halaman publik Berita."
        path="/admin/konten/berita"
      />

      <PageHeader
        title="Konten Berita"
        description="Tulis berita dan atur waktu terbitnya. Draf tidak tampil di situs."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Tambah Berita
          </Button>
        }
      />

      <div className="grid gap-3 sm:max-w-2xl sm:grid-cols-2">
        <div>
          <Label htmlFor="filter-news-category" className="text-xs text-muted-foreground">
            Kategori
          </Label>
          <Select
            value={category}
            onValueChange={(value) => {
              setCategory(value);
              setPage(1);
            }}
          >
            <SelectTrigger id="filter-news-category" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua kategori</SelectItem>
              {NEWS_CATEGORY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-news-status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as StatusFilter);
              setPage(1);
            }}
          >
            <SelectTrigger id="filter-news-status" className="mt-1 w-full">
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
          title="Gagal memuat berita"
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
          caption="Daftar berita"
          searchLabel="berita"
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
          emptyTitle="Belum ada berita"
          emptyDescription="Tulis berita pertama untuk halaman publik Berita."
          emptyAction={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Tambah Berita
            </Button>
          }
          toolbarExtra={
            isFetching && !isLoading ? (
              <Newspaper className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            ) : null
          }
        />
      )}

      <NewsForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        news={editing}
        onSaved={() => setPage(1)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus berita?"
        destructive
        confirmLabel="Hapus"
        loading={deleteNews.isPending}
        description={
          <p>
            Berita <strong>{deleting?.title}</strong> akan dihapus permanen.
          </p>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
