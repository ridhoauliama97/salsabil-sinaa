import { useState } from "react";
import { Eye } from "lucide-react";

import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { ToneBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AuditDetail } from "@/features/log-aktivitas/audit-detail";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_TABLES,
  auditTableLabel,
  type AuditAction,
  type AuditLogRow,
} from "@/features/log-aktivitas/api";
import { useAuditLogs } from "@/features/log-aktivitas/hooks";
import { formatWaktu } from "@/lib/format";

const ACTION_TONES = {
  insert: "success",
  update: "info",
  delete: "destructive",
} as const;

export default function LogAktivitas() {
  const [search, setSearch] = useState("");
  const [action, setAction] = useState<AuditAction | "all">("all");
  const [table, setTable] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailId, setDetailId] = useState<number | null>(null);

  const { data, isLoading, isError, error, refetch } = useAuditLogs({
    search: search || undefined,
    action,
    table: table || undefined,
    from: from || undefined,
    to: to || undefined,
    page,
    pageSize,
  });

  const columns: DataTableColumn<AuditLogRow>[] = [
    {
      id: "waktu",
      header: "Waktu",
      className: "w-44",
      cell: (row) => <span className="text-sm">{formatWaktu(row.created_at)}</span>,
    },
    {
      id: "aktor",
      header: "Pelaku",
      cell: (row) => <span className="text-sm">{row.actor_email ?? "Sistem"}</span>,
    },
    {
      id: "aksi",
      header: "Aksi",
      align: "center",
      className: "w-24",
      cell: (row) => (
        <ToneBadge tone={ACTION_TONES[row.action]}>{AUDIT_ACTION_LABELS[row.action]}</ToneBadge>
      ),
    },
    {
      id: "tabel",
      header: "Modul",
      cell: (row) => <span className="text-sm">{auditTableLabel(row.table_name)}</span>,
    },
    {
      id: "data",
      header: "ID Data",
      className: "w-40",
      cell: (row) => (
        <span className="font-mono text-xs text-muted-foreground" title={row.row_id ?? undefined}>
          {row.row_id ? `${row.row_id.slice(0, 8)}…` : "—"}
        </span>
      ),
    },
    {
      id: "aksi-detail",
      header: "Aksi",
      align: "right",
      hideable: false,
      className: "w-20",
      cell: (row) => (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setDetailId(row.id)}
          aria-label={`Lihat detail aktivitas ${row.id}`}
        >
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Seo
        title="Log Aktivitas"
        description="Jejak audit perubahan data yang dilakukan admin dan ustadz."
        path="/admin/log-aktivitas"
      />

      <PageHeader
        title="Log Aktivitas"
        description="Catatan perubahan data bersifat permanen (append-only) dan tidak bisa diubah dari aplikasi."
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label htmlFor="filter-log-action" className="text-xs text-muted-foreground">
            Aksi
          </Label>
          <Select
            value={action}
            onValueChange={(value) => {
              setAction(value as AuditAction | "all");
              setPage(1);
            }}
          >
            <SelectTrigger id="filter-log-action" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua aksi</SelectItem>
              <SelectItem value="insert">{AUDIT_ACTION_LABELS.insert}</SelectItem>
              <SelectItem value="update">{AUDIT_ACTION_LABELS.update}</SelectItem>
              <SelectItem value="delete">{AUDIT_ACTION_LABELS.delete}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-log-table" className="text-xs text-muted-foreground">
            Modul
          </Label>
          <Select
            value={table || "all"}
            onValueChange={(value) => {
              setTable(value === "all" ? "" : value);
              setPage(1);
            }}
          >
            <SelectTrigger id="filter-log-table" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua modul</SelectItem>
              {AUDIT_TABLES.map((entry) => (
                <SelectItem key={entry.table} value={entry.table}>
                  {entry.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-log-from" className="text-xs text-muted-foreground">
            Dari Tanggal
          </Label>
          <Input
            id="filter-log-from"
            type="date"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="filter-log-to" className="text-xs text-muted-foreground">
            Sampai Tanggal
          </Label>
          <Input
            id="filter-log-to"
            type="date"
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
            className="mt-1"
          />
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat log aktivitas"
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
          getRowId={(row) => String(row.id)}
          caption="Daftar log aktivitas"
          searchLabel="email pelaku"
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
          emptyTitle="Belum ada aktivitas"
          emptyDescription="Perubahan data dari modul admin akan tercatat di sini."
        />
      )}

      <AuditDetail
        open={detailId !== null}
        onOpenChange={(open) => !open && setDetailId(null)}
        logId={detailId}
      />
    </div>
  );
}
