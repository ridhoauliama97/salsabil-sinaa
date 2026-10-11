import { z } from "zod";

import type { LessonInput, LessonStatus } from "@/features/materi/api";

/**
 * Validation for the lesson form (SPEC §5.7, non-graded).
 *
 * Iqra and Jilid are alternative tracks: at least one level should be present
 * so the per-Santri recap shows a position in the track. Numeric fields are
 * edited as strings and refined here (the repo-wide form convention), then
 * converted once in `toLessonInput`.
 */
export const LESSON_STATUS_LABELS: Record<LessonStatus, string> = {
  mulai: "Dimulai",
  selesai: "Selesai",
  belum: "Belum Selesai",
};

export const lessonSchema = z
  .object({
    student_id: z.string().min(1, "Pilih Santri terlebih dahulu."),
    lesson_title: z
      .string()
      .trim()
      .min(1, "Judul pelajaran wajib diisi.")
      .max(120, "Judul pelajaran maksimal 120 karakter."),
    iqra_level: z
      .string()
      .trim()
      .max(20, "Level Iqra maksimal 20 karakter.")
      .optional(),
    jilid_level: z
      .string()
      .refine(
        // Blank is legal: the field is optional, and clearing a text input
        // hands back "" (not undefined) — only an invalid non-blank value fails.
        (value) => value === "" || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 6),
        { message: "Jilid harus antara 1 dan 6." },
      )
      .optional(),
    lesson_date: z.string().min(1, "Tanggal pelajaran wajib diisi."),
    teacher_id: z.string().optional(),
    status: z.enum(["mulai", "selesai", "belum"]),
    notes: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
  })
  .refine(
    (values) => Boolean(values.iqra_level?.trim()) || values.jilid_level !== undefined,
    {
      message: "Isi level Iqra atau Jilid agar posisi Santri tercatat.",
      path: ["iqra_level"],
    },
  );

export type LessonFormValues = z.infer<typeof lessonSchema>;

export const LESSON_FORM_DEFAULTS: LessonFormValues = {
  student_id: "",
  lesson_title: "",
  iqra_level: "",
  jilid_level: undefined,
  lesson_date: new Date().toISOString().slice(0, 10),
  teacher_id: "",
  status: "selesai",
  notes: "",
};

/**
 * Map validated form values onto the API payload. Empty optional strings
 * become null so Postgres stores a real NULL instead of "".
 */
export function toLessonInput(values: LessonFormValues): LessonInput {
  const nullable = (value?: string) => (value && value.trim() !== "" ? value.trim() : null);

  return {
    student_id: values.student_id,
    lesson_title: values.lesson_title.trim(),
    iqra_level: nullable(values.iqra_level),
    jilid_level: values.jilid_level ? Number(values.jilid_level) : null,
    lesson_date: values.lesson_date,
    teacher_id: nullable(values.teacher_id),
    status: values.status,
    notes: nullable(values.notes),
  };
}

/** Inverse of `toLessonInput` for the edit form. */
export function toLessonFormValues(input: LessonInput): LessonFormValues {
  return {
    student_id: input.student_id,
    lesson_title: input.lesson_title,
    iqra_level: input.iqra_level ?? "",
    jilid_level: input.jilid_level !== null ? String(input.jilid_level) : undefined,
    lesson_date: input.lesson_date,
    teacher_id: input.teacher_id ?? "",
    status: input.status,
    notes: input.notes ?? "",
  };
}
