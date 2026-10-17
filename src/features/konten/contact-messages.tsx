import { useState } from "react";
import { Eye, Mail, MailOpen, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { ToneBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import type { ContactMessageRow } from "@/features/konten/api";
import {
  useContactMessages,
  useDeleteContactMessage,
  useSetContactMessageRead,
} from "@/features/konten/hooks";
import { formatWaktu } from "@/lib/format";

/**
 * "Pesan Masuk" inbox for contact-form submissions (SPEC §5.14, tab Kontak).
 *
 * Opening a message marks it read; the row action toggles it back when needed.
 * Deleting asks for confirmation first.
 */
export function ContactMessages() {
  const [search, setSearch] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewing, setViewing] = useState<ContactMessageRow | null>(null);
  const [deleting, setDeleting] = useState<ContactMessageRow | null>(null);

  const { data, isLoading, isError, error, refetch } = useContactMessages({
    search: search || undefined,
    unreadOnly,
    page,
    pageSize,
  });
  const setRead = useSetContactMessageRead();
  const deleteMessage = useDeleteContactMessage();

  const openDetail = (row: ContactMessageRow) => {
    setViewing(row);
    if (!row.is_read) {
      // Best-effort: a failed read-flag write must not block reading the message.
      void setRead.mutateAsync({ id: row.id, isRead: true }).catch(() => undefined);
    }
  };

  const toggleRead = async (row: ContactMessageRow) => {
    try {
      await setRead.mutateAsync({ id: row.id, isRead: !row.is_read });
      toast.success(row.is_read ? "Ditandai belum dibaca." : "Ditandai sudah dibaca.");
    } catch (cause) {
      toast.error("Gagal memperbarui status pesan.", {
        description: cause instanceof Error ? cause.message : "Coba lagi.",
      });
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    await deleteMessage.mutateAsync(deleting.id);
    toast.success("Pesan dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<ContactMessageRow>[] = [
    {
      id: "pengirim",
      header: "Pengirim",
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    {
      id: "subjek",
      header: "Subjek",
      cell: (row) => (
        <div className="max-w-md space-y-0.5">
          <p className="text-sm">{row.subject ?? "Tanpa subjek"}</p>
          <p className="line-clamp-1 text-xs text-muted-foreground">{row.message}</p>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      align: "center",
      className: "w-24",
      cell: (row) => (
        <ToneBadge tone={row.is_read ? "neutral" : "info"}>
          {row.is_read ? "Dibaca" : "Baru"}
        </ToneBadge>
      ),
    },
    {
      id: "waktu",
      header: "Masuk",
      className: "w-40",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">{formatWaktu(row.created_at)}</span>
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
            onClick={() => openDetail(row)}
            aria-label={`Lihat pesan dari ${row.name}`}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void toggleRead(row)}
            aria-label={
              row.is_read
                ? `Tandai belum dibaca dari ${row.name}`
                : `Tandai dibaca dari ${row.name}`
            }
          >
            {row.is_read ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleting(row)}
            aria-label={`Hapus pesan dari ${row.name}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Pesan Masuk</h2>
          <p className="text-sm text-muted-foreground">Pesan dari formulir kontak situs publik.</p>
        </div>

        <Label className="flex cursor-pointer items-center gap-2 font-normal">
          <Checkbox
            checked={unreadOnly}
            onCheckedChange={(checked) => {
              setUnreadOnly(checked === true);
              setPage(1);
            }}
          />
          Hanya yang belum dibaca
        </Label>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat pesan masuk"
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
          caption="Daftar pesan masuk"
          searchLabel="pesan"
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
          emptyTitle="Belum ada pesan"
          emptyDescription="Pesan dari formulir kontak akan muncul di sini."
        />
      )}

      <Dialog open={Boolean(viewing)} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{viewing?.subject ?? "Pesan tanpa subjek"}</DialogTitle>
            <DialogDescription>
              {viewing ? `Dari ${viewing.name} — ${formatWaktu(viewing.created_at)}` : null}
            </DialogDescription>
          </DialogHeader>

          {viewing ? (
            <div className="space-y-4">
              <dl className="grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="break-all">{viewing.email}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Telepon</dt>
                  <dd>{viewing.phone ?? "—"}</dd>
                </div>
              </dl>

              <Separator />

              <p className="whitespace-pre-wrap text-sm">{viewing.message}</p>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus pesan?"
        destructive
        confirmLabel="Hapus"
        loading={deleteMessage.isPending}
        description={
          <p>
            Pesan dari <strong>{deleting?.name}</strong> akan dihapus permanen.
          </p>
        }
        onConfirm={confirmDelete}
      />
    </section>
  );
}
