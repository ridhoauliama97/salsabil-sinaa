import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/shared/form-field";
import { fieldA11y } from "@/lib/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ScheduleRow } from "@/features/jadwal/api";
import {
  useCreateSchedule,
  useScheduleFormOptions,
  useUpdateSchedule,
} from "@/features/jadwal/hooks";
import {
  DAY_LABELS,
  SCHEDULE_FORM_DEFAULTS,
  scheduleSchema,
  toScheduleFormValues,
  toScheduleInput,
  type ScheduleFormValues,
} from "@/features/jadwal/schema";

const NONE = "__none__";

interface ScheduleFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing; absent when creating. */
  schedule: ScheduleRow | null;
  onSaved: () => void;
}

/**
 * Create/edit flow for one timetable row (SPEC §5.8).
 *
 * A conflict (teacher, room, class or halaqah double-booked) raises in the
 * database trigger; the message is surfaced here as an error toast.
 */
export function ScheduleForm({ open, onOpenChange, schedule, onSaved }: ScheduleFormProps) {
  const createSchedule = useCreateSchedule();
  const updateSchedule = useUpdateSchedule();
  const { data: options } = useScheduleFormOptions();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: SCHEDULE_FORM_DEFAULTS,
  });

  useEffect(() => {
    if (!open) return;
    form.reset(schedule ? toScheduleFormValues(schedule) : SCHEDULE_FORM_DEFAULTS);
  }, [open, schedule, form]);

  const onSubmit = async (values: ScheduleFormValues) => {
    setSubmitting(true);
    try {
      const input = toScheduleInput(values);
      if (schedule) {
        await updateSchedule.mutateAsync({ id: schedule.id, input });
      } else {
        await createSchedule.mutateAsync(input);
      }
      toast.success(schedule ? "Jadwal diperbarui." : "Jadwal ditambahkan.");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast.error("Gagal menyimpan jadwal.", {
        description:
          error instanceof Error
            ? error.message
            : "Jadwal mungkin bentrok dengan jadwal lain pada jam yang sama.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const errors = form.formState.errors;
  const busy = submitting || createSchedule.isPending || updateSchedule.isPending;

  const classesForUnit = (options?.classes ?? []).filter(
    (kelas) => kelas.unitId === form.watch("unit_id"),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{schedule ? "Ubah Jadwal" : "Tambah Jadwal"}</DialogTitle>
          <DialogDescription>
            Jadwal yang bentrok dengan jam yang sama akan ditolak otomatis.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField
            label="Nama Kegiatan"
            htmlFor="schedule-title"
            error={errors.title?.message}
            required
          >
            <Input
              {...fieldA11y("schedule-title", undefined, errors.title?.message)}
              {...form.register("title")}
              disabled={busy}
              placeholder="Tahfiz pagi"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Hari"
              htmlFor="schedule-day_of_week"
              error={errors.day_of_week?.message}
              required
            >
              <Select
                value={form.watch("day_of_week")}
                onValueChange={(value) =>
                  form.setValue("day_of_week", value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="schedule-day_of_week">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DAY_LABELS.map((label, index) => (
                    <SelectItem key={index} value={String(index)}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField
              label="Tahun Ajaran"
              htmlFor="schedule-academic_year_id"
              error={errors.academic_year_id?.message}
            >
              <Select
                value={form.watch("academic_year_id") || NONE}
                onValueChange={(value) =>
                  form.setValue("academic_year_id", value === NONE ? "" : value, {
                    shouldDirty: true,
                  })
                }
                disabled={busy}
              >
                <SelectTrigger id="schedule-academic_year_id">
                  <SelectValue placeholder="Semua tahun ajaran" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Semua tahun ajaran</SelectItem>
                  {(options?.academicYears ?? []).map((year) => (
                    <SelectItem key={year.id} value={year.id}>
                      {year.name}
                      {year.isActive ? " (aktif)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Jam Mulai"
              htmlFor="schedule-start_time"
              error={errors.start_time?.message}
              required
            >
              <Input
                {...fieldA11y("schedule-start_time", undefined, errors.start_time?.message)}
                {...form.register("start_time")}
                disabled={busy}
                type="time"
              />
            </FormField>
            <FormField
              label="Jam Selesai"
              htmlFor="schedule-end_time"
              error={errors.end_time?.message}
              required
            >
              <Input
                {...fieldA11y("schedule-end_time", undefined, errors.end_time?.message)}
                {...form.register("end_time")}
                disabled={busy}
                type="time"
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Unit" htmlFor="schedule-unit_id" error={errors.unit_id?.message}>
              <Select
                value={form.watch("unit_id") || NONE}
                onValueChange={(value) => {
                  form.setValue("unit_id", value === NONE ? "" : value, { shouldDirty: true });
                  // The class list is scoped to the chosen unit; a stale class
                  // from the previous unit must not survive the switch.
                  form.setValue("class_id", "", { shouldDirty: true });
                }}
                disabled={busy}
              >
                <SelectTrigger id="schedule-unit_id">
                  <SelectValue placeholder="Pilih unit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa unit</SelectItem>
                  {(options?.units ?? []).map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>
                      {unit.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField
              label="Kelas"
              htmlFor="schedule-class_id"
              error={errors.class_id?.message}
              hint={form.watch("unit_id") ? undefined : "Pilih unit terlebih dahulu."}
            >
              <Select
                value={form.watch("class_id") || NONE}
                onValueChange={(value) =>
                  form.setValue("class_id", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy || !form.watch("unit_id")}
              >
                <SelectTrigger id="schedule-class_id">
                  <SelectValue placeholder="Pilih kelas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa kelas</SelectItem>
                  {classesForUnit.map((kelas) => (
                    <SelectItem key={kelas.id} value={kelas.id}>
                      {kelas.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Halaqah"
              htmlFor="schedule-halaqah_id"
              error={errors.halaqah_id?.message}
            >
              <Select
                value={form.watch("halaqah_id") || NONE}
                onValueChange={(value) =>
                  form.setValue("halaqah_id", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="schedule-halaqah_id">
                  <SelectValue placeholder="Pilih halaqah" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa halaqah</SelectItem>
                  {(options?.halaqah ?? []).map((halaqah) => (
                    <SelectItem key={halaqah.id} value={halaqah.id}>
                      {halaqah.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField
              label="Guru / Musyrif"
              htmlFor="schedule-teacher_id"
              error={errors.teacher_id?.message}
            >
              <Select
                value={form.watch("teacher_id") || NONE}
                onValueChange={(value) =>
                  form.setValue("teacher_id", value === NONE ? "" : value, { shouldDirty: true })
                }
                disabled={busy}
              >
                <SelectTrigger id="schedule-teacher_id">
                  <SelectValue placeholder="Pilih guru" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa guru</SelectItem>
                  {(options?.teachers ?? []).map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <FormField label="Ruang" htmlFor="schedule-room" error={errors.room?.message}>
            <Input
              {...fieldA11y("schedule-room", undefined, errors.room?.message)}
              {...form.register("room")}
              disabled={busy}
              placeholder="Ruang 1"
            />
          </FormField>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Batal
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
