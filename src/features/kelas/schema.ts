import { z } from "zod";

import type { ClassInput } from "@/features/kelas/api";

/**
 * Validation for the Unit & Kelas create/edit form (SPEC §5.4).
 *
 * The DB enforces uniqueness per (unit, tahun ajaran, nama); this schema only
 * guards the field shapes, and a duplicate name surfaces as an API error toast.
 */
export const classSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama kelas wajib diisi.")
    .max(60, "Nama kelas maksimal 60 karakter."),
  unit_id: z.string().min(1, "Pilih unit."),
  academic_year_id: z.string().min(1, "Pilih tahun ajaran."),
  /** Edited as a string; converted to a number (or null) in `toClassInput`. */
  capacity: z
    .string()
    .trim()
    .optional()
    .refine(
      (value) => !value || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 200),
      "Kapasitas harus berupa angka 1–200.",
    ),
  wali_kelas_id: z.string().optional(),
});

export type ClassFormValues = z.infer<typeof classSchema>;

export const CLASS_FORM_DEFAULTS: ClassFormValues = {
  name: "",
  unit_id: "",
  academic_year_id: "",
  capacity: "",
  wali_kelas_id: "",
};

/**
 * Map validated form values onto the API payload, converting empty strings to
 * null so the database stores a real NULL instead of "".
 */
export function toClassInput(values: ClassFormValues): ClassInput {
  const nullable = (value?: string) => (value && value.trim() !== "" ? value.trim() : null);

  return {
    name: values.name.trim(),
    unit_id: values.unit_id,
    academic_year_id: values.academic_year_id,
    capacity: values.capacity ? Number(values.capacity) : null,
    wali_kelas_id: nullable(values.wali_kelas_id),
  };
}
