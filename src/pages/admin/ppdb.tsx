import { useMemo, useState } from "react";
import { Download, Eye, UserRoundPlus } from "lucide-react";
import { toast } from "sonner";

import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { StatusBadge, ToneBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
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
  ADMISSION_STATUS_FILTER_LABELS,
  type AdmissionRow,
  type AdmissionStatusFilter,
} from "@/features/ppdb/api";
import { AdmissionDetail } from "@/features/ppdb/admission-detail";
import { ConvertAdmissionDialog } from "@/features/ppdb/convert-admission-dialog";
import { useAdmissionFormOptions, useAdmissions } from "@/features/ppdb/hooks";
import { exportCsv } from "@/lib/csv";
import { formatTanggal } from "@/lib/format";

const ALL_UNITS = "__all__";

/**
 * PPDB — SPEC §5.12.
 *
 * The applicant worklist: review submissions, move them through the status
 * workflow, and convert an accepted applicant into a Santri in one flow.
 */
export default function Ppdb() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AdmissionStatusFilter>("all");
  const [unitId, setUnitId] = useState<string>(ALL_UNITS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<
    "registration_number" | "full_name" | "status" | "created_at"
  >("created_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [detailId, setDetailId] = useState<string | null>(null);
  const [converting, setConverting] = useState<AdmissionRow | null>(null);

  const { data: options } = useAdmissionFormOptions();

  const filters = useMemo(
    () => ({
      search: search || undefined,
      status,
      unitId: unitId === ALL_UNITS ? undefined : unitId,
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }),
    [search, status, unitId, page, pageSize, sortColumn, sortDirection],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useAdmissions(filters);

  const resetToFirstPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    if (["registration_number", "full_name", "status", "created_at"].includes(columnId)) {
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
        `ppdb-${new Date().toISOString().slice(0, 10)}`,
        [
          { header: "No. Registrasi", value: (row: AdmissionRow) => row.registration_number },
          { header: "Nama", value: (row: AdmissionRow) => row.full_name },
          {
            header: "Jenis Kelamin",
            value: (row: AdmissionRow) => (row.gender === "L" ? "Laki-laki" : "Perempuan"),
          },
          { header: "Unit", value: (row: AdmissionRow) => row.unit?.code ?? "" },
          { header: "Wali", value: (row: AdmissionRow) => row.guardian_name },
          { header: "Telepon Wali", value: (row: AdmissionRow) => row.guardian_phone },
          { header: "Status", value: (row: AdmissionRow) => row.status },
          {
            header: "Dikonversi",
            value: (row: AdmissionRow) => (row.student_id ? "Ya" : "Belum"),
          },
          { header: "Tanggal Daftar", value: (row: AdmissionRow) => row.created_at.slice(0, 10) },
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

  const columns: DataTableColumn<AdmissionRow>[] = [
    {
      id: "registrasi",
      header: "No. Registrasi",
      sortValue: (row) => row.registration_number,
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-mono text-xs">{row.registration_number}</p>
          <p className="text-xs text-muted-foreground">{formatTanggal(row.created_at)}</p>
        </div>
      ),
    },
    {
      id: "nama",
      header: "Calon Santri",
      sortValue: (row) => row.full_name,
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.full_name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {row.gender === "L" ? "Laki-laki" : "Perempuan"}
            {row.birth_date ? ` · ${formatTanggal(row.birth_date)}` : ""}
          </p>
        </div>
      ),
    },
    {
      id: "unit",
      header: "Unit",
      cell: (row) =>
        row.unit ? (
          <ToneBadge tone="neutral">{row.unit.code}</ToneBadge>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
      align: "center",
    },
    {
      id: "wali",
      header: "Wali",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-sm">{row.guardian_name}</p>
          <p className="truncate text-xs text-muted-foreground">{row.guardian_phone}</p>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      sortValue: (row) => row.status,
      cell: (row) => (
        <div className="flex flex-col items-center gap-1">
          <StatusBadge category="admission" value={row.status} />
          {row.student_id ? <ToneBadge tone="success">Sudah dikonversi</ToneBadge> : null}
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
            onClick={() => setDetailId(row.id)}
            aria-label={`Lihat detail pendaftar ${row.full_name}`}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            disabled={Boolean(row.student_id)}
            onClick={() => setConverting(row)}
            aria-label={`Jadikan santri ${row.full_name}`}
            title={row.student_id ? "Sudah dikonversi" : "Jadikan santri"}
          >
            <UserRoundPlus className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Seo
        title="PPDB"
        description="Kelola pendaftaran santri baru Salsabil Sinaa: review, terima, dan konversi menjadi santri."
        path="/admin/ppdb"
      />

      <PageHeader
        title="PPDB"
        description="Pendaftaran santri baru: review berkas, ubah status, dan jadikan santri."
        actions={
          <Button variant="outline" onClick={() => void handleExport()}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
        <div>
          <Label htmlFor="ppdb-status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            value={status}
            onValueChange={(value) => resetToFirstPage(setStatus)(value as AdmissionStatusFilter)}
          >
            <SelectTrigger id="ppdb-status" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(ADMISSION_STATUS_FILTER_LABELS) as AdmissionStatusFilter[]).map(
                (value) => (
                  <SelectItem key={value} value={value}>
                    {ADMISSION_STATUS_FILTER_LABELS[value]}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="ppdb-unit" className="text-xs text-muted-foreground">
            Unit
          </Label>
          <Select value={unitId} onValueChange={(value) => resetToFirstPage(setUnitId)(value)}>
            <SelectTrigger id="ppdb-unit" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_UNITS}>Semua unit</SelectItem>
              {(options?.units ?? []).map((unit) => (
                <SelectItem key={unit.id} value={unit.id}>
                  {unit.code} — {unit.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat data PPDB"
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
          caption="Daftar pendaftar PPDB"
          searchLabel="Cari nama atau no. registrasi…"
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
          emptyTitle="Belum ada pendaftar"
          emptyDescription="Pendaftaran dari halaman publik PPDB akan muncul di sini."
          toolbarExtra={isFetching && !isLoading ? <Skeleton className="h-9 w-20" /> : null}
        />
      )}

      <AdmissionDetail admissionId={detailId} onOpenChange={(open) => !open && setDetailId(null)} />

      <ConvertAdmissionDialog
        open={Boolean(converting)}
        onOpenChange={(open) => !open && setConverting(null)}
        admission={converting}
        onSaved={() => setPage(1)}
      />
    </div>
  );
}
