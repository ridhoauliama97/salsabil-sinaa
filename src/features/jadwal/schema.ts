import { z } from "zod";

import type { ScheduleInput } from "@/features/jadwal/api";

/**
 * Validation for the jadwal form (SPEC §5.8).
 *
 * At least one resource (unit, class, halaqah or teacher) must be selected —
 * a timetable row with no owner cannot appear on any grid. Overlap between
 * resources is enforced by the database conflict trigger (0006), not here.
 */
export const DAY_LABELS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

export const scheduleSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Nama kegiatan wajib diisi.")
      .max(80, "Nama kegiatan maksimal 80 karakter."),
    unit_id: z.string().optional(),
    class_id: z.string().optional(),
    halaqah_id: z.string().optional(),
    teacher_id: z.string().optional(),
    // Edited as a string (Select values are strings) and refined here, the
    // same convention as every numeric form field in this repo.
    day_of_week: z
      .string()
      .refine(
        (value) => /^\d+$/.test(value) && Number(value) >= 0 && Number(value) <= 6,
        "Pilih hari terlebih dahulu.",
      ),
    start_time: z.string().min(1, "Jam mulai wajib diisi."),
    end_time: z.string().min(1, "Jam selesai wajib diisi."),
    room: z.string().trim().max(40, "Nama ruangan maksimal 40 karakter.").optional(),
    academic_year_id: z.string().optional(),
  })
  .refine(
    (values) =>
      Boolean(values.unit_id || values.class_id || values.halaqah_id || values.teacher_id),
    {
      message: "Pilih minimal satu pihak: unit, kelas, halaqah, atau guru.",
      path: ["unit_id"],
    },
  )
  .refine((values) => values.end_time > values.start_time, {
    message: "Jam selesai harus setelah jam mulai.",
    path: ["end_time"],
  });

export type ScheduleFormValues = z.infer<typeof scheduleSchema>;

export const SCHEDULE_FORM_DEFAULTS: ScheduleFormValues = {
  title: "",
  unit_id: "",
  class_id: "",
  halaqah_id: "",
  teacher_id: "",
  day_of_week: "1",
  start_time: "07:30",
  end_time: "09:00",
  room: "",
  academic_year_id: "",
};

/**
 * Map validated form values onto the API payload. Empty strings become null so
 * Postgres stores a real NULL instead of "".
 */
export function toScheduleInput(values: ScheduleFormValues): ScheduleInput {
  const nullable = (value?: string) => (value && value.trim() !== "" ? value.trim() : null);

  return {
    title: values.title.trim(),
    unit_id: nullable(values.unit_id),
    class_id: nullable(values.class_id),
    halaqah_id: nullable(values.halaqah_id),
    teacher_id: nullable(values.teacher_id),
    day_of_week: Number(values.day_of_week),
    start_time: values.start_time,
    end_time: values.end_time,
    room: nullable(values.room),
    academic_year_id: nullable(values.academic_year_id),
  };
}

/** Inverse of `toScheduleInput` for the edit form. */
export function toScheduleFormValues(input: ScheduleInput): ScheduleFormValues {
  return {
    title: input.title,
    unit_id: input.unit_id ?? "",
    class_id: input.class_id ?? "",
    halaqah_id: input.halaqah_id ?? "",
    teacher_id: input.teacher_id ?? "",
    day_of_week: String(input.day_of_week),
    start_time: input.start_time,
    end_time: input.end_time,
    room: input.room ?? "",
    academic_year_id: input.academic_year_id ?? "",
  };
}
