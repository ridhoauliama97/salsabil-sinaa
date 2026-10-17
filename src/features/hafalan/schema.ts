import { z } from "zod";

import type { SetoranInput } from "@/features/hafalan/api";

/**
 * Validation for the setoran form (SPEC §5.6).
 *
 * Numeric fields are edited as strings and refined here — the same pattern as
 * `capacity` in the Halaqah module — because `zodResolver` cannot infer a
 * usable form type from `z.coerce.number()` under React Hook Form. Conversion
 * to numbers happens once, in `toSetoranInput`.
 *
 * The ayah range is validated in two steps: the base object keeps the order
 * (to ≥ from), and `createSetoranSchema(ayahCount)` adds the surah's real
 * length once the form has loaded the surah list — a surah picked before the
 * options arrive cannot yet know its `ayah_count`.
 */
const numeric = (message: string) =>
  z
    .string()
    .min(1, message)
    .refine((value) => /^\d+$/.test(value), message);

const setoranBase = z.object({
  student_id: z.string().min(1, "Pilih Santri terlebih dahulu."),
  halaqah_id: z.string().optional(),
  surah_id: numeric("Pilih surah terlebih dahulu.").refine(
    (value) => Number(value) >= 1 && Number(value) <= 114,
    "Surah harus antara 1 dan 114.",
  ),
  type: z.enum(["ziyadah", "murojaah", "tilawah"]),
  quality: z.enum(["lancar", "cukup", "perlu_diulang"]),
  from_ayah: numeric("Ayat awal wajib diisi.").refine(
    (value) => Number(value) >= 1,
    "Ayat awal harus berupa angka minimal 1.",
  ),
  to_ayah: numeric("Ayat akhir wajib diisi.").refine(
    (value) => Number(value) >= 1,
    "Ayat akhir harus berupa angka minimal 1.",
  ),
  juz: numeric("Juz harus berupa angka 1–30.")
    .refine((value) => Number(value) >= 1 && Number(value) <= 30, "Juz harus antara 1 dan 30.")
    .optional(),
  record_date: z.string().min(1, "Tanggal setoran wajib diisi."),
  recorded_by: z.string().optional(),
  notes: z.string().trim().max(500, "Catatan maksimal 500 karakter.").optional(),
});

export function createSetoranSchema(ayahCount: number | null) {
  return setoranBase
    .refine((values) => Number(values.to_ayah) >= Number(values.from_ayah), {
      message: "Ayat akhir harus lebih besar atau sama dengan ayat awal.",
      path: ["to_ayah"],
    })
    .superRefine((values, context) => {
      if (ayahCount !== null && Number(values.to_ayah) > ayahCount) {
        context.addIssue({
          code: "custom",
          message: `Surah ini hanya memiliki ${ayahCount} ayat.`,
          path: ["to_ayah"],
        });
      }
    });
}

export type SetoranFormValues = z.infer<typeof setoranBase>;

export const SETORAN_FORM_DEFAULTS: SetoranFormValues = {
  student_id: "",
  halaqah_id: "",
  surah_id: "",
  type: "ziyadah",
  quality: "lancar",
  from_ayah: "1",
  to_ayah: "7",
  juz: undefined,
  record_date: new Date().toISOString().slice(0, 10),
  recorded_by: "",
  notes: "",
};

/**
 * Map validated form values onto the API payload. Empty optional strings
 * become null so Postgres stores a real NULL instead of "".
 */
export function toSetoranInput(values: SetoranFormValues): SetoranInput {
  const nullable = (value?: string) => (value && value.trim() !== "" ? value.trim() : null);
  const numericOrUndefined = (value?: string) =>
    value && value.trim() !== "" ? Number(value) : undefined;

  return {
    student_id: values.student_id,
    halaqah_id: nullable(values.halaqah_id),
    surah_id: Number(values.surah_id),
    type: values.type,
    quality: values.quality,
    from_ayah: Number(values.from_ayah),
    to_ayah: Number(values.to_ayah),
    juz: numericOrUndefined(values.juz) ?? null,
    record_date: values.record_date,
    recorded_by: nullable(values.recorded_by),
    notes: nullable(values.notes),
  };
}

/** Inverse of `toSetoranInput` for the edit form. */
export function toSetoranFormValues(input: SetoranInput): SetoranFormValues {
  return {
    student_id: input.student_id,
    halaqah_id: input.halaqah_id ?? "",
    surah_id: String(input.surah_id),
    type: input.type,
    quality: input.quality,
    from_ayah: String(input.from_ayah),
    to_ayah: String(input.to_ayah),
    juz: input.juz !== null ? String(input.juz) : undefined,
    record_date: input.record_date,
    recorded_by: input.recorded_by ?? "",
    notes: input.notes ?? "",
  };
}

/**
 * Validation for the per-santri target (SPEC §5.6). `due_date` must follow
 * `start_date` when both are present. Numeric fields are strings by the same
 * convention as the setoran form.
 */
export const targetSchema = z
  .object({
    target_juz: numeric("Target juz wajib diisi.").refine(
      (value) => Number(value) >= 1 && Number(value) <= 30,
      "Juz harus antara 1 dan 30.",
    ),
    target_ayat: numeric("Target ayat harus berupa angka minimal 1.")
      .refine((value) => Number(value) >= 1, "Target ayat harus berupa angka minimal 1.")
      .optional(),
    start_date: z.string().optional(),
    due_date: z.string().optional(),
    notes: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
  })
  .refine(
    (values) => !values.due_date || !values.start_date || values.due_date >= values.start_date,
    {
      message: "Tanggal selesai harus setelah tanggal mulai.",
      path: ["due_date"],
    },
  );

export type TargetFormValues = z.infer<typeof targetSchema>;

export const TARGET_FORM_DEFAULTS: TargetFormValues = {
  target_juz: "1",
  target_ayat: undefined,
  start_date: "",
  due_date: "",
  notes: "",
};

export function toTargetInput(values: TargetFormValues) {
  return {
    target_juz: Number(values.target_juz),
    target_ayat: values.target_ayat ? Number(values.target_ayat) : null,
    start_date: values.start_date || null,
    due_date: values.due_date || null,
    notes: values.notes?.trim() ? values.notes.trim() : null,
  };
}
