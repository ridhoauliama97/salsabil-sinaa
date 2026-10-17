import { useState } from "react";
import { Info, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { ToneBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TestimonialRow } from "@/features/konten/api";
import { useDeleteTestimonial, useTestimonialsList } from "@/features/konten/hooks";
import { TestimonialForm } from "@/features/konten/testimonial-form";

type StatusFilter = "all" | "published" | "draft";

export default function Beranda() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"name" | "sort_order" | "created_at">("sort_order");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TestimonialRow | null>(null);
  const [deleting, setDeleting] = useState<TestimonialRow | null>(null);

  const deleteTestimonial = useDeleteTestimonial();

  const { data, isLoading, isError, error, refetch } = useTestimonialsList({
    search: search || undefined,
    status,
    page,
    pageSize,
    sortColumn,
    sortDirection,
  });

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    if (["name", "sort_order", "created_at"].includes(columnId)) {
      setSortColumn(columnId as typeof sortColumn);
      setSortDirection(direction);
      setPage(1);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    await deleteTestimonial.mutateAsync(deleting.id);
    toast.success("Testimoni dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<TestimonialRow>[] = [
    {
      id: "kutipan",
      header: "Highlight",
      cell: (row) => <p className="line-clamp-2 max-w-md text-sm">{row.highlight}</p>,
    },
    {
      id: "nama",
      header: "Wali Santri",
      sortValue: (row) => row.name,
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">
            {[row.relation, row.child_name].filter(Boolean).join(" · ") || "—"}
          </p>
        </div>
      ),
    },
    {
      id: "program",
      header: "Program",
      className: "w-32",
      cell: (row) => <span className="text-sm text-muted-foreground">{row.program ?? "—"}</span>,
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
            aria-label={`Ubah testimoni ${row.name}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleting(row)}
            aria-label={`Hapus testimoni ${row.name}`}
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
        title="Konten Beranda"
        description="Kelola testimoni yang tampil di beranda situs."
        path="/admin/konten/beranda"
      />

      <PageHeader
        title="Konten Beranda"
        description="Testimoni wali santri yang tampil di beranda situs."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Tambah Testimoni
          </Button>
        }
      />

      <Card>
        <CardHeader className="flex-row items-start gap-3 space-y-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            <Info className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <CardTitle className="text-base">Konten beranda lainnya</CardTitle>
            <CardDescription>
              Teks hero dan statistik beranda mengikuti data Santri, Ustadz, dan Halaqah secara
              otomatis. Kartu program diambil dari modul Konten Program, dan berita terbaru dari
              modul Konten Berita.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Modul ini fokus pada testimoni — kutipan singkat satu kalimat dari wali santri.
          </p>
        </CardContent>
      </Card>

      <div className="sm:max-w-48">
        <Label htmlFor="filter-testimonial-status" className="text-xs text-muted-foreground">
          Status
        </Label>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value as StatusFilter);
            setPage(1);
          }}
        >
          <SelectTrigger id="filter-testimonial-status" className="mt-1 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua status</SelectItem>
            <SelectItem value="published">Tampil</SelectItem>
            <SelectItem value="draft">Tersembunyi</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat testimoni"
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
          caption="Daftar testimoni"
          searchLabel="testimoni"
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
          emptyTitle="Belum ada testimoni"
          emptyDescription="Tambahkan highlight singkat dari wali santri untuk beranda."
          emptyAction={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Tambah Testimoni
            </Button>
          }
        />
      )}

      <TestimonialForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        testimonial={editing}
        onSaved={() => setPage(1)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus testimoni?"
        destructive
        confirmLabel="Hapus"
        loading={deleteTestimonial.isPending}
        description={
          <p>
            Testimoni dari <strong>{deleting?.name}</strong> akan dihapus permanen.
          </p>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
