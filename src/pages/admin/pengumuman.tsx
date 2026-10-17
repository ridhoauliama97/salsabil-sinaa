import { useMemo, useState } from "react";
import { Eye, Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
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
import { AudienceBadges } from "@/features/pengumuman/audience-badges";
import type { AnnouncementRow } from "@/features/pengumuman/api";
import {
  useAnnouncements,
  useAnnouncementFormOptions,
  useDeleteAnnouncement,
} from "@/features/pengumuman/hooks";
import { PengumumanDetail } from "@/features/pengumuman/pengumuman-detail";
import { PengumumanForm } from "@/features/pengumuman/pengumuman-form";
import { formatTanggal } from "@/lib/format";

type StatusFilter = "all" | "published" | "draft";

export default function Pengumuman() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"title" | "published_at" | "created_at">(
    "created_at",
  );
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AnnouncementRow | null>(null);
  const [viewing, setViewing] = useState<AnnouncementRow | null>(null);
  const [deleting, setDeleting] = useState<AnnouncementRow | null>(null);

  const deleteAnnouncement = useDeleteAnnouncement();
  const unitsQuery = useAnnouncementFormOptions();

  const { data, isLoading, isFetching, isError, error, refetch } = useAnnouncements({
    search: search || undefined,
    status,
    page,
    pageSize,
    sortColumn,
    sortDirection,
  });

  const unitCodes = useMemo(() => {
    const map = new Map<string, string>();
    for (const unit of unitsQuery.data ?? []) map.set(unit.id, unit.code);
    return map;
  }, [unitsQuery.data]);

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    if (["title", "published_at", "created_at"].includes(columnId)) {
      setSortColumn(columnId as typeof sortColumn);
      setSortDirection(direction);
      setPage(1);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    await deleteAnnouncement.mutateAsync(deleting.id);
    toast.success("Pengumuman dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<AnnouncementRow>[] = [
    {
      id: "judul",
      header: "Judul",
      sortValue: (row) => row.title,
      cell: (row) => (
        <div className="max-w-md space-y-0.5">
          <p className="font-medium">{row.title}</p>
          {row.body ? (
            <p className="line-clamp-1 text-xs text-muted-foreground">{row.body}</p>
          ) : null}
        </div>
      ),
    },
    {
      id: "audiens",
      header: "Audiens",
      cell: (row) => (
        <AudienceBadges
          targetRoles={row.target_roles}
          targetUnits={row.target_units}
          unitCodes={unitCodes}
        />
      ),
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
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setViewing(row)}
            aria-label={`Lihat ${row.title}`}
          >
            <Eye className="h-4 w-4" />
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
            onClick={() => setDeleting(row)}
            aria-label={`Hapus ${row.title}`}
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
        title="Pengumuman"
        description="Kelola pengumuman untuk ustadz, wali santri, dan seluruh unit."
        path="/admin/pengumuman"
      />

      <PageHeader
        title="Pengumuman"
        description="Terbitkan informasi untuk peran atau unit tertentu. Target kosong berarti semua pengguna."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Tambah Pengumuman
          </Button>
        }
      />

      <div className="sm:max-w-48">
        <Label htmlFor="filter-pengumuman-status" className="text-xs text-muted-foreground">
          Status
        </Label>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value as StatusFilter);
            setPage(1);
          }}
        >
          <SelectTrigger id="filter-pengumuman-status" className="mt-1 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua status</SelectItem>
            <SelectItem value="published">Terbit</SelectItem>
            <SelectItem value="draft">Draf</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat pengumuman"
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
          caption="Daftar pengumuman"
          searchLabel="pengumuman"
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
          emptyTitle="Belum ada pengumuman"
          emptyDescription="Terbitkan pengumuman pertama untuk ustadz dan wali santri."
          emptyAction={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Tambah Pengumuman
            </Button>
          }
          toolbarExtra={
            isFetching && !isLoading ? (
              <Megaphone className="h-4 w-4 text-muted-foreground" />
            ) : null
          }
        />
      )}

      <PengumumanForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        announcement={editing}
        onSaved={() => setPage(1)}
      />

      <PengumumanDetail
        open={Boolean(viewing)}
        onOpenChange={(open) => !open && setViewing(null)}
        announcement={viewing}
        unitCodes={unitCodes}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus pengumuman?"
        destructive
        confirmLabel="Hapus"
        loading={deleteAnnouncement.isPending}
        description={
          <p>
            Pengumuman <strong>{deleting?.title}</strong> akan dihapus permanen.
          </p>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
