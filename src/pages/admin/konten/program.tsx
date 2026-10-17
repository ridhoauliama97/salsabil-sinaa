import { useState } from "react";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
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
import type { ProgramRow } from "@/features/konten/api";
import { useDeleteProgram, useProgramsList } from "@/features/konten/hooks";
import { ProgramForm } from "@/features/konten/program-form";
import { formatIdr } from "@/lib/format";

type StatusFilter = "all" | "active" | "inactive";

export default function Program() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"name" | "code" | "sort_order" | "created_at">(
    "sort_order",
  );
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProgramRow | null>(null);
  const [deleting, setDeleting] = useState<ProgramRow | null>(null);

  const deleteProgram = useDeleteProgram();

  const { data, isLoading, isError, error, refetch } = useProgramsList({
    search: search || undefined,
    status,
    page,
    pageSize,
    sortColumn,
    sortDirection,
  });

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    if (["name", "code", "sort_order", "created_at"].includes(columnId)) {
      setSortColumn(columnId as typeof sortColumn);
      setSortDirection(direction);
      setPage(1);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    await deleteProgram.mutateAsync(deleting.id);
    toast.success("Program dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<ProgramRow>[] = [
    {
      id: "nama",
      header: "Program",
      sortValue: (row) => row.name,
      cell: (row) => (
        <div className="max-w-md space-y-0.5">
          <p className="font-medium">{row.name}</p>
          {row.summary ? (
            <p className="line-clamp-1 text-xs text-muted-foreground">{row.summary}</p>
          ) : null}
        </div>
      ),
    },
    {
      id: "kode",
      header: "Kode",
      sortValue: (row) => row.code,
      align: "center",
      className: "w-24",
      cell: (row) => <ToneBadge tone="primary">{row.code}</ToneBadge>,
    },
    {
      id: "biaya",
      header: "Biaya",
      sortValue: (row) => row.tuition,
      align: "right",
      className: "w-36",
      cell: (row) => (
        <span className="text-sm">{row.tuition > 0 ? formatIdr(row.tuition) : "Dibicarakan"}</span>
      ),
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
      sortValue: (row) => (row.is_active ? 1 : 0),
      align: "center",
      className: "w-28",
      cell: (row) => (
        <ToneBadge tone={row.is_active ? "success" : "neutral"}>
          {row.is_active ? "Aktif" : "Nonaktif"}
        </ToneBadge>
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
              href={`/program/${row.slug}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`Lihat ${row.name} di situs`}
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
            aria-label={`Ubah ${row.name}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleting(row)}
            aria-label={`Hapus ${row.name}`}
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
        title="Konten Program"
        description="Kelola program RA, TPA, dan MDA yang tampil di halaman publik Program."
        path="/admin/konten/program"
      />

      <PageHeader
        title="Konten Program"
        description="Atur program, target hafalan, metode, dan informasi biaya."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Tambah Program
          </Button>
        }
      />

      <div className="sm:max-w-48">
        <Label htmlFor="filter-program-status" className="text-xs text-muted-foreground">
          Status
        </Label>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value as StatusFilter);
            setPage(1);
          }}
        >
          <SelectTrigger id="filter-program-status" className="mt-1 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua status</SelectItem>
            <SelectItem value="active">Aktif</SelectItem>
            <SelectItem value="inactive">Nonaktif</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat program"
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
          caption="Daftar program"
          searchLabel="program"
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
          emptyTitle="Belum ada program"
          emptyDescription="Tambahkan program pertama untuk halaman publik Program."
          emptyAction={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Tambah Program
            </Button>
          }
        />
      )}

      <ProgramForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        program={editing}
        onSaved={() => setPage(1)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus program?"
        destructive
        confirmLabel="Hapus"
        loading={deleteProgram.isPending}
        description={
          <p>
            Program <strong>{deleting?.name}</strong> akan dihapus permanen.
          </p>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
