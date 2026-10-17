import { z } from "zod";

import type { ConvertAdmissionInput, GuardianRelation } from "@/features/ppdb/api";

/**
 * Validation for the PPDB conversion form (SPEC §5.12): turning an accepted
 * applicant into a Santri row.
 */
export const conversionSchema = z.object({
  nis: z
    .string()
    .trim()
    .min(1, "NIS wajib diisi.")
    .max(20, "NIS maksimal 20 karakter.")
    .regex(/^[0-9A-Za-z-]+$/, "NIS hanya boleh angka, huruf, dan tanda hubung."),
  classId: z.string().min(1, "Pilih kelas."),
  academicYearId: z.string().min(1, "Pilih tahun ajaran."),
  relation: z.enum(["Ayah", "Ibu", "Wali"], { message: "Pilih hubungan wali." }),
});

export type ConversionFormValues = z.infer<typeof conversionSchema>;

export const CONVERSION_FORM_DEFAULTS: ConversionFormValues = {
  nis: "",
  classId: "",
  academicYearId: "",
  relation: "Ayah",
};

export function toConvertAdmissionInput(
  values: ConversionFormValues,
  admissionId: string,
): ConvertAdmissionInput {
  return {
    admissionId,
    nis: values.nis.trim(),
    classId: values.classId,
    academicYearId: values.academicYearId,
    relation: values.relation as GuardianRelation,
  };
}
