import { z } from "zod";

import type { SchoolIdentityInput } from "@/features/pengaturan/api";

/**
 * Validation for the school identity form (SPEC §5.16). Messages are plain
 * Indonesian and surface inline through `FormField`.
 */

const optional = (max: number, message: string) => z.string().trim().max(max, message).optional();

export const schoolIdentitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama sekolah minimal 3 karakter.")
    .max(120, "Nama sekolah maksimal 120 karakter."),
  short_name: optional(60, "Nama singkat maksimal 60 karakter."),
  tagline: optional(200, "Tagline maksimal 200 karakter."),
  bank_name: optional(60, "Nama bank maksimal 60 karakter."),
  bank_account_number: z
    .string()
    .trim()
    .max(40, "Nomor rekening maksimal 40 karakter.")
    .regex(/^[0-9 .-]*$/, "Nomor rekening hanya boleh angka, spasi, titik, atau garis.")
    .optional(),
  bank_account_name: optional(120, "Nama pemilik rekening maksimal 120 karakter."),
});

export type SchoolIdentityFormValues = z.infer<typeof schoolIdentitySchema>;

export const SCHOOL_IDENTITY_DEFAULTS: SchoolIdentityFormValues = {
  name: "",
  short_name: "",
  tagline: "",
  bank_name: "",
  bank_account_number: "",
  bank_account_name: "",
};

/** Row → form values, so an empty column edits as an empty input. */
export function toSchoolIdentityFormValues(row: {
  name: string;
  short_name: string | null;
  tagline: string | null;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_account_name: string | null;
}): SchoolIdentityFormValues {
  return {
    name: row.name,
    short_name: row.short_name ?? "",
    tagline: row.tagline ?? "",
    bank_name: row.bank_name ?? "",
    bank_account_number: row.bank_account_number ?? "",
    bank_account_name: row.bank_account_name ?? "",
  };
}

/** Map form values onto the API payload; "" becomes NULL. */
export function toSchoolIdentityInput(values: SchoolIdentityFormValues): SchoolIdentityInput {
  const nullable = (value?: string) => (value && value.trim() !== "" ? value.trim() : null);

  return {
    name: values.name.trim(),
    short_name: nullable(values.short_name),
    tagline: nullable(values.tagline),
    bank_name: nullable(values.bank_name),
    bank_account_number: nullable(values.bank_account_number),
    bank_account_name: nullable(values.bank_account_name),
  };
}
