import { useMemo, useState } from "react";
import { CalendarDays, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { Seo } from "@/components/shared/seo";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScheduleForm } from "@/features/jadwal/schedule-form";
import { useDeleteSchedule, useScheduleFormOptions, useSchedules } from "@/features/jadwal/hooks";
import type { ScheduleRow } from "@/features/jadwal/api";
import { DAY_LABELS } from "@/features/jadwal/schema";

const ALL = "__all__";

export default function Jadwal() {
  const [unitId, setUnitId] = useState<string>(ALL);
  const [classId, setClassId] = useState<string>(ALL);
  const [halaqahId, setHalaqahId] = useState<string>(ALL);
  const [teacherId, setTeacherId] = useState<string>(ALL);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleRow | null>(null);
  const [deleting, setDeleting] = useState<ScheduleRow | null>(null);

  const { data: options } = useScheduleFormOptions();
  const deleteSchedule = useDeleteSchedule();

  const filters = useMemo(
    () => ({
      unitId: unitId === ALL ? undefined : unitId,
      classId: classId === ALL ? undefined : classId,
      halaqahId: halaqahId === ALL ? undefined : halaqahId,
      teacherId: teacherId === ALL ? undefined : teacherId,
    }),
    [unitId, classId, halaqahId, teacherId],
  );

  const { data: schedules, isLoading, isError, error, refetch } = useSchedules(filters);

  const confirmDelete = async () => {
    if (!deleting) return;
    await deleteSchedule.mutateAsync(deleting.id);
    toast.success("Jadwal dihapus.");
    setDeleting(null);
  };

  const classesForUnit = useMemo(() => {
    const list = options?.classes ?? [];
    const filtered =
      unitId === ALL
        ? list
        : list.filter((kelas) => kelas.unitId === unitId);
    // unitLabel starts with the unit code, so this sorts by unit then class.
    return [...filtered].sort((a, b) => a.unitLabel.localeCompare(b.unitLabel));
  }, [options, unitId]);

  return (
    <div className="space-y-6">
      <Seo
        title="Jadwal Kegiatan"
        description="Jadwal kegiatan mingguan per unit, kelas, halaqah, dan guru."
        path="/admin/jadwal"
      />

      <PageHeader
        title="Jadwal Kegiatan"
        description="Tata jadwal mingguan: halaqah subuh, sekolah, dan murojaah."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Tambah Jadwal
          </Button>
        }
      />

      {/* Filter bar */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label htmlFor="filter-schedule-unit" className="text-xs text-muted-foreground">
            Unit
          </Label>
          <Select
            value={unitId}
            onValueChange={(value) => {
              setUnitId(value);
              setClassId(ALL);
            }}
          >
            <SelectTrigger id="filter-schedule-unit" className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua unit</SelectItem>
              {(options?.units ?? []).map((unit) => (
                <SelectItem key={unit.id} value={unit.id}>
                  {unit.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-schedule-class" className="text-xs text-muted-foreground">
            Kelas
          </Label>
          <Select value={classId} onValueChange={setClassId}>
            <SelectTrigger id="filter-schedule-class" className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua kelas</SelectItem>
              {classesForUnit.map((kelas) => (
                <SelectItem key={kelas.id} value={kelas.id}>
                  {kelas.unitLabel}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-schedule-halaqah" className="text-xs text-muted-foreground">
            Halaqah
          </Label>
          <Select value={halaqahId} onValueChange={setHalaqahId}>
            <SelectTrigger id="filter-schedule-halaqah" className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua halaqah</SelectItem>
              {(options?.halaqah ?? []).map((halaqah) => (
                <SelectItem key={halaqah.id} value={halaqah.id}>
                  {halaqah.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="filter-schedule-teacher" className="text-xs text-muted-foreground">
            Guru
          </Label>
          <Select value={teacherId} onValueChange={setTeacherId}>
            <SelectTrigger id="filter-schedule-teacher" className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua guru</SelectItem>
              {(options?.teachers ?? []).map((teacher) => (
                <SelectItem key={teacher.id} value={teacher.id}>
                  {teacher.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError ? (
        <div className="rounded-lg border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Gagal memuat jadwal."}
          <Button variant="outline" size="sm" className="ml-4" onClick={() => void refetch()}>
            Muat Ulang
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <div className="grid min-w-[900px] grid-cols-7">
            {DAY_LABELS.map((label, index) => (
              <div
                key={label}
                className={`border-b px-3 py-2 text-center text-sm font-semibold ${
                  index === 6 ? "" : "border-r"
                }`}
              >
                {label}
              </div>
            ))}
            {DAY_LABELS.map((label, dayIndex) => {
              const dayRows = (schedules ?? []).filter((row) => row.day_of_week === dayIndex);
              return (
                <div
                  key={label}
                  className={`min-h-40 p-2 ${dayIndex === 6 ? "" : "border-r"} ${
                    isLoading ? "animate-pulse" : ""
                  }`}
                >
                  {isLoading ? (
                    <div className="space-y-2">
                      {Array.from({ length: 3 }).map((_, index) => (
                        <div key={index} className="h-16 rounded-md bg-muted" />
                      ))}
                    </div>
                  ) : dayRows.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">—</p>
                  ) : (
                    <div className="space-y-2">
                      {dayRows.map((row) => (
                        <ScheduleCard
                          key={row.id}
                          schedule={row}
                          onEdit={() => {
                            setEditing(row);
                            setFormOpen(true);
                          }}
                          onDelete={() => setDeleting(row)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ScheduleForm
        open={formOpen}
        onOpenChange={(open) => !open && setFormOpen(false)}
        schedule={editing}
        onSaved={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus Jadwal?"
        destructive
        confirmLabel="Hapus"
        loading={deleteSchedule.isPending}
        description={
          <p>
            Jadwal <strong>{deleting?.title}</strong> pada hari{" "}
            {deleting ? DAY_LABELS[deleting.day_of_week] : ""} jam {deleting?.start_time}–
            {deleting?.end_time} akan dihapus permanen.
          </p>
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}

function ScheduleCard({
  schedule,
  onEdit,
  onDelete,
}: {
  schedule: ScheduleRow;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group rounded-md border bg-background p-2 shadow-sm transition-colors hover:border-primary/50">
      <div className="flex items-start justify-between gap-1">
        <p className="text-xs font-semibold leading-tight">{schedule.title}</p>
        <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={onEdit}
            aria-label={`Ubah ${schedule.title}`}
          >
            <Pencil className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-destructive hover:text-destructive"
            onClick={onDelete}
            aria-label={`Hapus ${schedule.title}`}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>
      <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
        <CalendarDays className="h-3 w-3" />
        {schedule.start_time}–{schedule.end_time}
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {schedule.unit?.code ? (
          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
            {schedule.unit.code}
          </span>
        ) : null}
        {schedule.class?.name ? (
          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            {schedule.class.name}
          </span>
        ) : null}
        {schedule.halaqah?.name ? (
          <span className="rounded bg-info/10 px-1.5 py-0.5 text-[10px] font-medium text-info">
            {schedule.halaqah.name}
          </span>
        ) : null}
        {schedule.teacher?.full_name ? (
          <span className="rounded bg-warning/10 px-1.5 py-0.5 text-[10px] font-medium text-warning">
            {schedule.teacher.full_name}
          </span>
        ) : null}
        {schedule.room ? (
          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
            {schedule.room}
          </span>
        ) : null}
      </div>
    </div>
  );
}
