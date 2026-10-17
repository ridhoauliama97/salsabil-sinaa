import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Eye, Printer, ReceiptText } from "lucide-react";
import { toast } from "sonner";

import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { StatusBadge } from "@/components/shared/status-badge";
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
  INVOICE_STATUS_FILTER_LABELS,
  type InvoiceRow,
  type InvoiceStatusFilter,
} from "@/features/keuangan/api";
import { GenerateInvoicesDialog } from "@/features/keuangan/generate-invoices-dialog";
import { InvoiceDetail } from "@/features/keuangan/invoice-detail";
import { useFeeTypeOptions, useInvoices } from "@/features/keuangan/hooks";
import { exportCsv } from "@/lib/csv";
import { formatBulan, formatIdr, formatTanggal } from "@/lib/format";

const ALL_FEE_TYPES = "__all__";

/**
 * Tagihan (SPP) — SPEC §5.11.
 *
 * The invoice worklist: filter by month/status/jenis biaya, generate a month's
 * bills in one go, record payments, and print a receipt per invoice.
 */
export default function Tagihan() {
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [status, setStatus] = useState<InvoiceStatusFilter>("all");
  const [feeTypeId, setFeeTypeId] = useState<string>(ALL_FEE_TYPES);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<
    "period" | "due_date" | "amount" | "invoice_number" | "status"
  >("period");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [generateOpen, setGenerateOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const { data: feeTypes } = useFeeTypeOptions();

  const filters = useMemo(
    () => ({
      search: search || undefined,
      month: month || undefined,
      status,
      feeTypeId: feeTypeId === ALL_FEE_TYPES ? undefined : feeTypeId,
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }),
    [search, month, status, feeTypeId, page, pageSize, sortColumn, sortDirection],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useInvoices(filters);

  const resetToFirstPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    if (["period", "due_date", "amount", "invoice_number", "status"].includes(columnId)) {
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
        `tagihan-${month || "semua"}-${new Date().toISOString().slice(0, 10)}`,
        [
          { header: "Nomor", value: (row: InvoiceRow) => row.invoice_number },
          { header: "Santri", value: (row: InvoiceRow) => row.student?.full_name ?? "" },
          { header: "NIS", value: (row: InvoiceRow) => row.student?.nis ?? "" },
          { header: "Kelas", value: (row: InvoiceRow) => row.student?.class_name ?? "" },
          { header: "Unit", value: (row: InvoiceRow) => row.student?.unit_code ?? "" },
          { header: "Jenis Biaya", value: (row: InvoiceRow) => row.feeType?.name ?? "" },
          { header: "Periode", value: (row: InvoiceRow) => formatBulan(row.period) },
          { header: "Nominal", value: (row: InvoiceRow) => row.amount },
          { header: "Terbayar", value: (row: InvoiceRow) => row.paid_amount },
          { header: "Status", value: (row: InvoiceRow) => row.status },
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

  const columns: DataTableColumn<InvoiceRow>[] = [
    {
      id: "nomor",
      header: "Nomor",
      sortValue: (row) => row.invoice_number,
      cell: (row) => <span className="font-mono text-xs">{row.invoice_number}</span>,
    },
    {
      id: "santri",
      header: "Santri",
      sortValue: (row) => row.student?.full_name ?? "",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.student?.full_name ?? "-"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {row.student?.nis ?? ""}
            {row.student?.class_name ? ` · ${row.student.class_name}` : ""}
            {row.student?.unit_code ? ` (${row.student.unit_code})` : ""}
          </p>
        </div>
      ),
    },
    {
      id: "jenis",
      header: "Jenis Biaya",
      cell: (row) => <span className="text-sm">{row.feeType?.name ?? "-"}</span>,
    },
    {
      id: "periode",
      header: "Periode",
      sortValue: (row) => row.period,
      cell: (row) => <span className="text-sm">{formatBulan(row.period)}</span>,
      defaultHidden: false,
    },
    {
      id: "jatuh_tempo",
      header: "Jatuh Tempo",
      sortValue: (row) => row.due_date ?? "",
      cell: (row) =>
        row.due_date ? (
          <span className="text-sm">{formatTanggal(row.due_date)}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
      defaultHidden: true,
    },
    {
      id: "nominal",
      header: "Nominal",
      sortValue: (row) => row.amount,
      cell: (row) => <span className="font-medium">{formatIdr(row.amount)}</span>,
      align: "right",
    },
    {
      id: "dibayar",
      header: "Dibayar",
      cell: (row) => (
        <span className={row.paid_amount > 0 ? "" : "text-muted-foreground"}>
          {formatIdr(row.paid_amount)}
        </span>
      ),
      align: "right",
    },
    {
      id: "status",
      header: "Status",
      sortValue: (row) => row.status,
      cell: (row) => <StatusBadge category="payment" value={row.status} />,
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
            onClick={() => setDetailId(row.id)}
            aria-label={`Lihat detail tagihan ${row.invoice_number}`}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" asChild>
            <Link
              to={`/admin/tagihan/${row.id}/kwitansi`}
              target="_blank"
              rel="noreferrer"
              aria-label={`Cetak kwitansi ${row.invoice_number}`}
              title="Cetak kwitansi"
            >
              <Printer className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Seo
        title="Tagihan SPP"
        description="Kelola tagihan SPP santri: generate bulanan, catat pembayaran, dan cetak kwitansi."
        path="/admin/tagihan"
      />

      <PageHeader
        title="Tagihan SPP"
        description="Generate tagihan bulanan, catat pembayaran, dan pantau tunggakan."
        actions={
          <>
            <Button variant="outline" onClick={() => void handleExport()}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button onClick={() => setGenerateOpen(true)}>
              <ReceiptText className="h-4 w-4" />
              Generate Tagihan
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor="filter-month" className="text-xs text-muted-foreground">
            Bulan
          </Label>
          <Input
            id="filter-month"
            type="month"
            value={month}
            onChange={(event) => resetToFirstPage(setMonth)(event.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="filter-status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            value={status}
            onValueChange={(value) => resetToFirstPage(setStatus)(value as InvoiceStatusFilter)}
          >
            <SelectTrigger id="filter-status" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(INVOICE_STATUS_FILTER_LABELS) as InvoiceStatusFilter[]).map((value) => (
                <SelectItem key={value} value={value}>
                  {INVOICE_STATUS_FILTER_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-fee-type" className="text-xs text-muted-foreground">
            Jenis Biaya
          </Label>
          <Select
            value={feeTypeId}
            onValueChange={(value) => resetToFirstPage(setFeeTypeId)(value)}
          >
            <SelectTrigger id="filter-fee-type" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_FEE_TYPES}>Semua jenis biaya</SelectItem>
              {(feeTypes ?? []).map((feeType) => (
                <SelectItem key={feeType.id} value={feeType.id}>
                  {feeType.unitCode ? `${feeType.name} (${feeType.unitCode})` : feeType.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat tagihan"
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
          caption="Daftar tagihan SPP"
          searchLabel="Cari nomor tagihan atau santri…"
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
          onRowClick={(row) => setDetailId(row.id)}
          emptyTitle="Belum ada tagihan"
          emptyDescription="Generate tagihan SPP untuk bulan yang dipilih."
          emptyAction={
            <Button onClick={() => setGenerateOpen(true)}>
              <ReceiptText className="h-4 w-4" />
              Generate Tagihan
            </Button>
          }
          toolbarExtra={isFetching && !isLoading ? <Skeleton className="h-9 w-20" /> : null}
        />
      )}

      <GenerateInvoicesDialog
        open={generateOpen}
        onOpenChange={setGenerateOpen}
        onGenerated={() => setPage(1)}
      />

      <InvoiceDetail invoiceId={detailId} onOpenChange={(open) => !open && setDetailId(null)} />
    </div>
  );
}
