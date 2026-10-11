import { z } from "zod";

import type { HalaqahInput } from "@/features/halaqah/api";

/**
 * Validation for the Halaqah create/edit form (SPEC §5.5).
 *
 * The DB enforces a globally unique name; a duplicate surfaces as an API error
 * toast from `createHalaqah` / `updateHalaqah`.
 */
export const halaqahSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama halaqah wajib diisi.")
    .max(80, "Nama halaqah maksimal 80 karakter."),
  unit_id: z.string().optional(),
  academic_year_id: z.string().optional(),
  musyrif_id: z.string().optional(),
  /** Edited as a string; converted to a number (or null) in `toHalaqahInput`. */
  capacity: z
    .string()
    .trim()
    .optional()
    .refine(
      (value) => !value || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 200),
      "Kapasitas harus berupa angka 1–200.",
    ),
  room: z.string().trim().max(40, "Nama ruangan maksimal 40 karakter.").optional(),
  is_active: z.boolean(),
});

export type HalaqahFormValues = z.infer<typeof halaqahSchema>;

export const HALAQAH_FORM_DEFAULTS: HalaqahFormValues = {
  name: "",
  unit_id: "",
  academic_year_id: "",
  musyrif_id: "",
  capacity: "",
  room: "",
  is_active: true,
};

/**
 * Map validated form values onto the API payload, converting empty strings to
 * null so the database stores a real NULL instead of "".
 */
export function toHalaqahInput(values: HalaqahFormValues): HalaqahInput {
  const nullable = (value?: string) => (value && value.trim() !== "" ? value.trim() : null);

  return {
    name: values.name.trim(),
    unit_id: nullable(values.unit_id),
    academic_year_id: nullable(values.academic_year_id),
    musyrif_id: nullable(values.musyrif_id),
    capacity: values.capacity ? Number(values.capacity) : null,
    room: nullable(values.room),
    is_active: values.is_active,
  };
}
