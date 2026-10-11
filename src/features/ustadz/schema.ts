import { z } from "zod";

import type { TeacherInput } from "@/features/ustadz/api";

/**
 * Validation for the Ustadz/Ustadzah create/edit form (SPEC §5.3).
 *
 * Messages are plain Indonesian and appear inline under each field via
 * `FormField` + `fieldA11y`, matching the Santri module's conventions.
 */
export const teacherSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(3, "Nama minimal 3 karakter.")
    .max(120, "Nama maksimal 120 karakter."),
  gender: z.enum(["L", "P"], { message: "Pilih jenis kelamin." }),
  phone: z
    .string()
    .trim()
    .max(24, "Nomor telepon terlalu panjang.")
    .refine(
      (value) => !value || /^[+0-9()\s-]+$/.test(value),
      "Nomor telepon hanya boleh angka, spasi, dan tanda + ( ) -.",
    )
    .optional(),
  title: z.string().trim().max(80, "Gelar/jabatan terlalu panjang.").optional(),
  /** Comma-separated expertise, split into the DB's text[] on submit. */
  expertise: z.string().trim().max(200, "Daftar keahlian terlalu panjang.").optional(),
  bio: z.string().trim().max(2000, "Biografi terlalu panjang.").optional(),
  is_active: z.boolean(),
});

export type TeacherFormValues = z.infer<typeof teacherSchema>;

export const TEACHER_FORM_DEFAULTS: TeacherFormValues = {
  full_name: "",
  gender: "L",
  phone: "",
  title: "",
  expertise: "",
  bio: "",
  is_active: true,
};

/**
 * Map validated form values onto the API payload, converting empty strings to
 * null so the database stores a real NULL instead of "".
 */
export function toTeacherInput(values: TeacherFormValues): TeacherInput {
  const nullable = (value?: string) => (value && value.trim() !== "" ? value.trim() : null);

  return {
    full_name: values.full_name.trim(),
    gender: values.gender,
    phone: nullable(values.phone),
    title: nullable(values.title),
    expertise: values.expertise
      ? values.expertise
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : [],
    bio: nullable(values.bio),
    is_active: values.is_active,
    photo_url: null,
  };
}
