import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Download,
  Pencil,
  Plus,
  Power,
  ReceiptText,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { StatCard } from "@/components/shared/stat-card";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  currentMonth,
  FREQUENCY_LABELS,
  FEE_TYPE_STATUS_FILTER_LABELS,
  type FeeTypeRow,
  type FeeTypeStatusFilter,
} from "@/features/keuangan/api";
import { CreateFeeTypeDialog } from "@/features/keuangan/create-fee-type-dialog";
import { FeeTypeForm } from "@/features/keuangan/fee-type-form";
import {
  useDeleteFeeType,
  useFeeTypes,
  useMonthlySummary,
  useUpdateFeeType,
} from "@/features/keuangan/hooks";
import { exportCsv } from "@/lib/csv";
import { formatBulan, formatIdr } from "@/lib/format";

/**
 * Keuangan (SPP) — SPEC §5.11.
 *
 * Two halves: the monthly recap (what was billed, paid and is still owed) and
 * the fee-type catalogue that the Tagihan module generates invoices from.
 */
export default function Keuangan() {
  const [summaryMonth, setSummaryMonth] = useState(currentMonth());

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<FeeTypeStatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"name" | "code" | "amount" | "created_at">("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<FeeTypeRow | null>(null);
  const [deleting, setDeleting] = useState<FeeTypeRow | null>(null);

  const deleteFeeType = useDeleteFeeType();
  const updateFeeType = useUpdateFeeType();

  const summary = useMonthlySummary(summaryMonth);

  const filters = useMemo(
    () => ({ search: search || undefined, status, page, pageSize, sortColumn, sortDirection }),
    [search, status, page, pageSize, sortColumn, sortDirection],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useFeeTypes(filters);

  const resetToFirstPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    if (["name", "code", "amount", "created_at"].includes(columnId)) {
      setSortColumn(columnId as typeof sortColumn);
      setSortDirection(direction);
      setPage(1);
    }
  };

  const handleExport = async () => {
    try {
      const rows = data?.rows ?? [];
      if (rows.length === 0) {
        toast.info("Tidak ada data untuk diekspor.");
        return;
      }
      exportCsv(
        `jenis-biaya-${new Date().toISOString().slice(0, 10)}`,
        [
          { header: "Kode", value: (row: FeeTypeRow) => row.code },
          { header: "Nama", value: (row: FeeTypeRow) => row.name },
          { header: "Frekuensi", value: (row: FeeTypeRow) => FREQUENCY_LABELS[row.frequency] },
          { header: "Unit", value: (row: FeeTypeRow) => row.unit?.code ?? "Semua unit" },
          { header: "Nominal", value: (row: FeeTypeRow) => row.amount },
          { header: "Status", value: (row: FeeTypeRow) => (row.is_active ? "Aktif" : "Nonaktif") },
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
    await deleteFeeType.mutateAsync(deleting.id);
    toast.success("Jenis biaya dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<FeeTypeRow>[] = [
    {
      id: "kode",
      header: "Kode",
      sortValue: (row) => row.code,
      cell: (row) => <span className="font-mono text-xs">{row.code}</span>,
      className: "w-32",
    },
    {
      id: "nama",
      header: "Nama",
      sortValue: (row) => row.name,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.name}</p>
          {row.description ? (
            <p className="truncate text-xs text-muted-foreground">{row.description}</p>
          ) : null}
        </div>
      ),
    },
    {
      id: "frekuensi",
      header: "Frekuensi",
      cell: (row) => <span className="text-sm">{FREQUENCY_LABELS[row.frequency]}</span>,
    },
    {
      id: "unit",
      header: "Unit",
      cell: (row) =>
        row.unit ? (
          <ToneBadge tone="neutral">{row.unit.code}</ToneBadge>
        ) : (
          <span className="text-sm text-muted-foreground">Semua unit</span>
        ),
    },
    {
      id: "nominal",
      header: "Nominal",
      sortValue: (row) => row.amount,
      cell: (row) => <span className="font-medium">{formatIdr(row.amount)}</span>,
      align: "right",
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
            disabled={updateFeeType.isPending}
            onClick={async () => {
              try {
                await updateFeeType.mutateAsync({
                  id: row.id,
                  input: { is_active: !row.is_active },
                });
                toast.success(
                  row.is_active
                    ? `${row.name} dijadikan nonaktif.`
                    : `${row.name} diaktifkan kembali.`,
                );
              } catch (cause) {
                toast.error("Gagal mengubah status jenis biaya.", {
                  description: cause instanceof Error ? cause.message : "Coba lagi.",
                });
              }
            }}
            aria-label={row.is_active ? `Nonaktifkan ${row.name}` : `Aktifkan ${row.name}`}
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
      className: "w-24",
      cell: (row) => (
        <div className="flex justify-end gap-1">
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
        title="Keuangan (SPP)"
        description="Kelola jenis biaya dan rekap tagihan SPP Salsabil Sinaa."
        path="/admin/keuangan"
      />

      <PageHeader
        title="Keuangan (SPP)"
        description="Jenis biaya, rekap tagihan bulanan, dan pemasukan SPP."
        actions={
          <>
            <Button variant="outline" onClick={() => void handleExport()}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Tambah Jenis Biaya
            </Button>
          </>
        }
      />

      <section className="space-y-3" aria-labelledby="rekap-heading">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="rekap-heading" className="text-lg font-semibold">
            Rekap Bulanan
          </h2>
          <div className="sm:w-48">
            <Label htmlFor="summary-month" className="text-xs text-muted-foreground">
              Bulan
            </Label>
            <Input
              id="summary-month"
              type="month"
              value={summaryMonth}
              onChange={(event) => setSummaryMonth(event.target.value)}
              className="mt-1"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Tagihan"
            value={formatIdr(summary.data?.billed ?? 0)}
            hint={`${summary.data?.invoiceCount ?? 0} tagihan`}
            icon={ReceiptText}
            loading={summary.isLoading}
          />
          <StatCard
            label="Terbayar"
            value={formatIdr(summary.data?.paid ?? 0)}
            hint={`${summary.data?.lunasCount ?? 0} lunas · ${summary.data?.sebagianCount ?? 0} sebagian`}
            icon={Wallet}
            tone="success"
            loading={summary.isLoading}
          />
          <StatCard
            label="Tunggakan"
            value={formatIdr(summary.data?.outstanding ?? 0)}
            hint={`${(summary.data?.belumCount ?? 0) + (summary.data?.sebagianCount ?? 0)} tagihan belum lunas`}
            icon={AlertTriangle}
            tone="destructive"
            loading={summary.isLoading}
          />
          <StatCard
            label="Santri Menunggak"
            value={summary.data?.unpaidStudentCount ?? 0}
            hint="santri dengan tagihan belum lunas"
            icon={Users}
            tone="warning"
            loading={summary.isLoading}
          />
        </div>
        <p className="text-xs text-muted-foreground">Periode: {formatBulan(summaryMonth)}</p>
      </section>

      <section className="space-y-4" aria-labelledby="jenis-biaya-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="jenis-biaya-heading" className="text-lg font-semibold">
            Jenis Biaya
          </h2>
          <div className="sm:max-w-48">
            <Label htmlFor="fee-status" className="text-xs text-muted-foreground">
              Status
            </Label>
            <Select
              value={status}
              onValueChange={(value) => resetToFirstPage(setStatus)(value as FeeTypeStatusFilter)}
            >
              <SelectTrigger id="fee-status" className="mt-1 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(FEE_TYPE_STATUS_FILTER_LABELS) as FeeTypeStatusFilter[]).map(
                  (value) => (
                    <SelectItem key={value} value={value}>
                      {FEE_TYPE_STATUS_FILTER_LABELS[value]}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isError ? (
          <EmptyState
            title="Gagal memuat jenis biaya"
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
            caption="Daftar jenis biaya"
            searchLabel="Cari jenis biaya…"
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
            emptyTitle="Belum ada jenis biaya"
            emptyDescription="Tambahkan jenis biaya pertama, misalnya SPP bulanan."
            emptyAction={
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Tambah Jenis Biaya
              </Button>
            }
            toolbarExtra={isFetching && !isLoading ? <Skeleton className="h-9 w-20" /> : null}
          />
        )}
      </section>

      <CreateFeeTypeDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSaved={() => setPage(1)}
      />

      <FeeTypeForm
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        feeType={editing}
        onSaved={() => setPage(1)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus Jenis Biaya?"
        destructive
        confirmLabel="Hapus"
        loading={deleteFeeType.isPending}
        description={
          <>
            <p>
              Jenis biaya <strong>{deleting?.name}</strong> akan dihapus permanen.
            </p>
            <p className="text-muted-foreground">
              Jenis biaya yang sudah dipakai pada tagihan tidak dapat dihapus — nonaktifkan saja.
            </p>
          </>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
