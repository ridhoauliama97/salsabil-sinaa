import { useMemo, useState } from "react";
import { Download, Eye, Pencil, Plus, Trash2 } from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { CreateLessonDialog } from "@/features/materi/create-lesson-dialog";
import { LessonDetail } from "@/features/materi/lesson-detail";
import { LessonForm } from "@/features/materi/lesson-form";
import { useDeleteLesson, useLessonFormOptions, useLessons } from "@/features/materi/hooks";
import type { LessonRow, LessonStatus } from "@/features/materi/api";
import { LESSON_STATUS_LABELS } from "@/features/materi/schema";
import { exportCsv } from "@/lib/csv";

const ALL = "__all__";

export default function Materi() {
  // `search` is owned by DataTable's debounced SearchInput, reported via
  // onSearchChange below.
  const [search, setSearch] = useState("");
  const [unitCode, setUnitCode] = useState<string>(ALL);
  const [classId, setClassId] = useState<string>(ALL);
  const [studentId, setStudentId] = useState<string>(ALL);
  const [status, setStatus] = useState<LessonStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<"lesson_date" | "created_at">("lesson_date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<LessonRow | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<LessonRow | null>(null);

  const { data: options } = useLessonFormOptions();
  const deleteLesson = useDeleteLesson();

  const classes = useMemo(() => {
    const list = options?.classes ?? [];
    const filtered =
      unitCode === ALL
        ? list
        : list.filter((kelas) => {
            const unit = (options?.units ?? []).find((item) => item.code === unitCode);
            return unit ? kelas.unitId === unit.id : false;
          });
    // unitLabel starts with the unit code, so this sorts by unit then class.
    return [...filtered].sort((a, b) => a.unitLabel.localeCompare(b.unitLabel));
  }, [options, unitCode]);

  // Lessons have no class column of their own — the list filters through the
  // `students.class_id` embed, so the page resolves unit → class ids (same
  // pattern as the Santri page). Empty arrays are meaningful: they mean
  // "nothing matches this unit yet", not "drop the filter".
  const classIdsForUnit = useMemo(() => {
    if (classId !== ALL) return [classId];
    if (unitCode === ALL || !options) return undefined;
    return classes.map((kelas) => kelas.id);
  }, [classId, unitCode, options, classes]);

  const filters = useMemo(
    () => ({
      search: search || undefined,
      classIds: classIdsForUnit,
      studentId: studentId === ALL ? undefined : studentId,
      status: status === "all" ? undefined : status,
      page,
      pageSize,
      sortColumn,
      sortDirection,
    }),
    [search, classIdsForUnit, studentId, status, page, pageSize, sortColumn, sortDirection],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useLessons(filters);

  /**
   * Wrap a filter setter so any change also returns to page 1 — staying on
   * page 5 of a filtered-out result set would render an empty table.
   */
  const resetToFirstPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const handleSortChange = (columnId: string, direction: "asc" | "desc") => {
    // Only these columns have a server-side ORDER BY; anything else stays local.
    if (["lesson_date", "created_at"].includes(columnId)) {
      setSortColumn(columnId as typeof sortColumn);
      setSortDirection(direction);
      setPage(1);
    }
  };

  const handleExport = async () => {
    try {
      // Export what the user is looking at: the current page.
      const rows = data?.rows ?? [];
      if (rows.length === 0) {
        toast.info("Tidak ada data untuk diekspor.");
        return;
      }
      exportCsv(
        `materi-pelajaran-${new Date().toISOString().slice(0, 10)}`,
        [
          { header: "Tanggal", value: (row: LessonRow) => row.lesson_date },
          { header: "NIS", value: (row: LessonRow) => row.student?.nis ?? "" },
          { header: "Santri", value: (row: LessonRow) => row.student?.full_name ?? "" },
          { header: "Unit", value: (row: LessonRow) => row.unitCode ?? "" },
          { header: "Kelas", value: (row: LessonRow) => row.className ?? "" },
          { header: "Pelajaran", value: (row: LessonRow) => row.lesson_title },
          { header: "Level Iqra", value: (row: LessonRow) => row.iqra_level ?? "" },
          { header: "Jilid", value: (row: LessonRow) => row.jilid_level ?? "" },
          {
            header: "Status",
            value: (row: LessonRow) => LESSON_STATUS_LABELS[row.status],
          },
          { header: "Guru", value: (row: LessonRow) => row.teacher?.full_name ?? "" },
          { header: "Catatan", value: (row: LessonRow) => row.notes ?? "" },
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
    await deleteLesson.mutateAsync(deleting.id);
    toast.success("Catatan pelajaran dihapus.");
    setDeleting(null);
  };

  const columns: DataTableColumn<LessonRow>[] = [
    {
      id: "tanggal",
      header: "Tanggal",
      sortValue: (row) => row.lesson_date,
      cell: (row) => <span className="text-sm">{row.lesson_date}</span>,
      className: "w-28",
    },
    {
      id: "santri",
      header: "Santri",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.student?.full_name ?? "-"}</p>
          <p className="text-xs text-muted-foreground">{row.student?.nis}</p>
        </div>
      ),
    },
    {
      id: "unit",
      header: "Unit",
      cell: (row) =>
        row.unitCode ? (
          <span className="font-semibold">{row.unitCode}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
      align: "center",
      className: "w-20",
    },
    {
      id: "pelajaran",
      header: "Pelajaran",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.lesson_title}</p>
          <div className="flex gap-1.5">
            {row.iqra_level ? <ToneBadge tone="primary">{row.iqra_level}</ToneBadge> : null}
            {row.jilid_level !== null ? (
              <ToneBadge tone="info">Jilid {row.jilid_level}</ToneBadge>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      sortValue: (row) => row.status,
      cell: (row) => (
        <ToneBadge
          tone={row.status === "selesai" ? "success" : row.status === "mulai" ? "info" : "neutral"}
        >
          {LESSON_STATUS_LABELS[row.status]}
        </ToneBadge>
      ),
      align: "center",
    },
    {
      id: "guru",
      header: "Guru",
      cell: (row) => row.teacher?.full_name ?? <span className="text-muted-foreground">-</span>,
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
            onClick={() => setDetailId(row.student_id)}
            aria-label={`Lihat progres ${row.student?.full_name ?? ""}`}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditing(row)}
            aria-label={`Ubah pelajaran ${row.student?.full_name ?? ""}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeleting(row)}
            aria-label={`Hapus pelajaran ${row.student?.full_name ?? ""}`}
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
        title="Materi MDA/TPA"
        description="Catat progres pelajaran non-graded: level Iqra/Jilid per Santri."
        path="/admin/materi"
      />

      <PageHeader
        title="Materi MDA/TPA"
        description="Catatan pelajaran non-graded: posisi Iqra/Jilid dan progres per Santri."
        actions={
          <>
            <Button variant="outline" onClick={() => void handleExport()}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Catat Pelajaran
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <Label htmlFor="filter-lesson-unit" className="text-xs text-muted-foreground">
            Unit
          </Label>
          <Select
            value={unitCode}
            onValueChange={(value) => {
              setUnitCode(value);
              setClassId(ALL);
              setStudentId(ALL);
              setPage(1);
            }}
          >
            <SelectTrigger id="filter-lesson-unit" className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua unit</SelectItem>
              {(options?.units ?? []).map((unit) => (
                <SelectItem key={unit.id} value={unit.code}>
                  {unit.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-lesson-class" className="text-xs text-muted-foreground">
            Kelas
          </Label>
          <Select
            value={classId}
            onValueChange={(value) => {
              setClassId(value);
              setStudentId(ALL);
              setPage(1);
            }}
          >
            <SelectTrigger id="filter-lesson-class" className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua kelas</SelectItem>
              {classes.map((kelas) => (
                <SelectItem key={kelas.id} value={kelas.id}>
                  {kelas.unitLabel}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-lesson-student" className="text-xs text-muted-foreground">
            Santri
          </Label>
          <Select
            value={studentId}
            onValueChange={(value) => resetToFirstPage(setStudentId)(value)}
          >
            <SelectTrigger id="filter-lesson-student" className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua Santri</SelectItem>
              {(options?.students ?? [])
                .filter(
                  (student) =>
                    (classId === ALL || student.classId === classId) &&
                    (unitCode === ALL || student.unitCode === unitCode),
                )
                .map((student) => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.full_name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-lesson-status" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            value={status}
            onValueChange={(value) => resetToFirstPage(setStatus)(value as LessonStatus | "all")}
          >
            <SelectTrigger id="filter-lesson-status" className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua status</SelectItem>
              {(Object.entries(LESSON_STATUS_LABELS) as [LessonStatus, string][]).map(
                ([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError ? (
        <EmptyState
          title="Gagal memuat data pelajaran"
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
          caption="Daftar Catatan Pelajaran"
          searchLabel="pelajaran"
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
          emptyTitle="Belum ada catatan pelajaran"
          emptyDescription="Catat pelajaran pertama untuk memulai."
          emptyAction={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Catat Pelajaran
            </Button>
          }
          toolbarExtra={isFetching && !isLoading ? <Skeleton className="h-9 w-20" /> : null}
        />
      )}

      <CreateLessonDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSaved={() => setPage(1)}
      />

      <LessonForm
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        lesson={editing}
        onSaved={() => setPage(1)}
      />

      <LessonDetail studentId={detailId} onOpenChange={(open) => !open && setDetailId(null)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus Catatan Pelajaran?"
        destructive
        confirmLabel="Hapus"
        loading={deleteLesson.isPending}
        description={
          <p>
            Catatan <strong>{deleting?.lesson_title}</strong> untuk{" "}
            <strong>{deleting?.student?.full_name}</strong> tanggal {deleting?.lesson_date} akan
            dihapus permanen.
          </p>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
