import { z } from "zod";

import type { StudentInput } from "@/features/santri/api";

/**
 * Validation for the Santri create/edit form (SPEC §5.2).
 *
 * Messages are plain Indonesian and appear inline under each field via
 * `FormField` + `fieldA11y`.
 */
export const studentSchema = z.object({
  nis: z
    .string()
    .trim()
    .min(3, "NIS minimal 3 karakter.")
    .max(30, "NIS maksimal 30 karakter.")
    .regex(/^[A-Za-z0-9._-]+$/, "NIS hanya boleh huruf, angka, titik, garis."),
  full_name: z
    .string()
    .trim()
    .min(3, "Nama minimal 3 karakter.")
    .max(120, "Nama maksimal 120 karakter."),
  nickname: z.string().trim().max(60, "Nama panggilan maksimal 60 karakter.").optional(),
  gender: z.enum(["L", "P"], { message: "Pilih jenis kelamin." }),
  birth_place: z.string().trim().max(80, "Tempat lahir terlalu panjang.").optional(),
  birth_date: z
    .string()
    .optional()
    .refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value), "Tanggal lahir tidak valid."),
  status: z.enum(["aktif", "lulus", "nonaktif"]),
  class_id: z.string().optional(),
  academic_year_id: z.string().optional(),
  address: z.string().trim().max(300, "Alamat terlalu panjang.").optional(),
  notes: z.string().trim().max(1000, "Catatan terlalu panjang.").optional(),
});

export type StudentFormValues = z.infer<typeof studentSchema>;

export const STUDENT_FORM_DEFAULTS: StudentFormValues = {
  nis: "",
  full_name: "",
  nickname: "",
  gender: "L",
  birth_place: "",
  birth_date: "",
  status: "aktif",
  class_id: "",
  academic_year_id: "",
  address: "",
  notes: "",
};

/**
 * Map validated form values onto the API payload, converting empty strings to
 * null so the database stores a real NULL instead of "".
 */
export function toStudentInput(values: StudentFormValues): StudentInput {
  const nullable = (value?: string) => (value && value.trim() !== "" ? value.trim() : null);

  return {
    nis: values.nis.trim(),
    full_name: values.full_name.trim(),
    nickname: nullable(values.nickname),
    gender: values.gender,
    birth_place: nullable(values.birth_place),
    birth_date: nullable(values.birth_date),
    status: values.status,
    class_id: nullable(values.class_id),
    academic_year_id: nullable(values.academic_year_id),
    address: nullable(values.address),
    notes: nullable(values.notes),
    photo_url: null,
  };
}
