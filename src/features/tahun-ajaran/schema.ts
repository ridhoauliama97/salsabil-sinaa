import { z } from "zod";

import type { AcademicYearInput } from "@/features/tahun-ajaran/api";

/**
 * Validation for the academic-year form (SPEC §5.10). Messages are plain
 * Indonesian and surface inline through `FormField`.
 */

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export const academicYearSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(4, "Nama tahun ajaran minimal 4 karakter, mis. 2026/2027.")
      .max(40, "Nama tahun ajaran maksimal 40 karakter."),
    start_date: z
      .string()
      .regex(datePattern, "Isi tanggal mulai yang valid.")
      .min(1, "Tanggal mulai wajib diisi."),
    end_date: z
      .string()
      .regex(datePattern, "Isi tanggal selesai yang valid.")
      .min(1, "Tanggal selesai wajib diisi."),
  })
  .refine(
    (values) => !values.start_date || !values.end_date || values.end_date > values.start_date,
    {
      message: "Tanggal selesai harus setelah tanggal mulai.",
      path: ["end_date"],
    },
  );

export type AcademicYearFormValues = z.infer<typeof academicYearSchema>;

export const ACADEMIC_YEAR_DEFAULTS: AcademicYearFormValues = {
  name: "",
  start_date: "",
  end_date: "",
};

export function toAcademicYearInput(values: AcademicYearFormValues): AcademicYearInput {
  return {
    name: values.name.trim(),
    start_date: values.start_date,
    end_date: values.end_date,
  };
}
