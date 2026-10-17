import { z } from "zod";

import type { FeeTypeInput, GenerateInvoicesInput, PaymentInput } from "@/features/keuangan/api";

/**
 * Validation for the Keuangan/Tagihan forms (SPEC §5.11).
 *
 * Numbers are edited as strings and refined with `/^\d+$/`, then converted once
 * in the `to*Input` helpers below — see the AGENTS.md note on why
 * `z.coerce.number()` is avoided.
 */

/**
 * Radix Select reserves `""` for its placeholder, so "berlaku untuk semua unit"
 * needs a real value; the `to*Input` helpers translate it back to null.
 */
export const ALL_UNITS = "__all__";

/* -------------------------------------------------------------------------- */
/* Jenis biaya                                                                */
/* -------------------------------------------------------------------------- */

export const feeTypeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Kode minimal 2 karakter.")
    .max(24, "Kode maksimal 24 karakter.")
    .regex(/^[A-Z0-9-]+$/, "Kode hanya boleh huruf kapital, angka, dan tanda hubung."),
  name: z.string().trim().min(3, "Nama minimal 3 karakter.").max(80, "Nama maksimal 80 karakter."),
  description: z.string().trim().max(200, "Keterangan maksimal 200 karakter.").optional(),
  amount: z
    .string()
    .trim()
    .min(1, "Nominal wajib diisi.")
    .refine((value) => /^\d+$/.test(value), "Nominal hanya boleh angka.")
    .refine((value) => Number(value) <= 100_000_000, "Nominal maksimal Rp100.000.000."),
  frequency: z.enum(["bulanan", "sekali", "tahunan"], { message: "Pilih frekuensi penagihan." }),
  /** Empty string = berlaku untuk semua unit. */
  unit_id: z.string().optional(),
  is_active: z.boolean(),
});

export type FeeTypeFormValues = z.infer<typeof feeTypeSchema>;

export const FEE_TYPE_FORM_DEFAULTS: FeeTypeFormValues = {
  code: "",
  name: "",
  description: "",
  amount: "",
  frequency: "bulanan",
  unit_id: "",
  is_active: true,
};

/** Map validated form values onto the API payload (empty string → null). */
export function toFeeTypeInput(values: FeeTypeFormValues): FeeTypeInput {
  const nullable = (value?: string) => (value && value.trim() !== "" ? value.trim() : null);
  const unitId = values.unit_id && values.unit_id !== ALL_UNITS ? values.unit_id : null;

  return {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    description: nullable(values.description),
    amount: Number(values.amount),
    frequency: values.frequency,
    unit_id: unitId,
    is_active: values.is_active,
  };
}

/* -------------------------------------------------------------------------- */
/* Generate tagihan                                                           */
/* -------------------------------------------------------------------------- */

export const generateInvoicesSchema = z.object({
  feeTypeId: z.string().min(1, "Pilih jenis biaya."),
  month: z.string().regex(/^\d{4}-\d{2}$/, "Pilih bulan tagihan."),
  /** Empty string = semua unit (only offered for unit-independent fees). */
  unitId: z.string().optional(),
  dueDate: z
    .string()
    .trim()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Format tanggal tidak valid.")
    .optional(),
});

export type GenerateInvoicesFormValues = z.infer<typeof generateInvoicesSchema>;

export function toGenerateInvoicesInput(values: GenerateInvoicesFormValues): GenerateInvoicesInput {
  const nullable = (value?: string) => (value && value.trim() !== "" ? value.trim() : undefined);
  const unitId = nullable(values.unitId);

  return {
    feeTypeId: values.feeTypeId,
    month: values.month,
    unitId: unitId === ALL_UNITS ? undefined : unitId,
    dueDate: nullable(values.dueDate),
  };
}

/* -------------------------------------------------------------------------- */
/* Pembayaran                                                                 */
/* -------------------------------------------------------------------------- */

export const paymentSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, "Nominal wajib diisi.")
    .refine((value) => /^\d+$/.test(value), "Nominal hanya boleh angka."),
  method: z.enum(["tunai", "transfer"], { message: "Pilih metode pembayaran." }),
  paid_at: z.string().trim().min(1, "Tanggal pembayaran wajib diisi."),
  reference: z.string().trim().max(60, "Referensi maksimal 60 karakter.").optional(),
  /** Teacher id; empty string = tidak dicatat. */
  received_by: z.string().optional(),
  notes: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
});

export type PaymentFormValues = z.infer<typeof paymentSchema>;

/** Today as `<input type="date">` wants it. */
export function todayIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate(),
  ).padStart(2, "0")}`;
}

export const PAYMENT_FORM_DEFAULTS: PaymentFormValues = {
  amount: "",
  method: "tunai",
  paid_at: todayIsoDate(),
  reference: "",
  received_by: "",
  notes: "",
};

/**
 * `<input type="date">` gives a bare date; store it as an ISO timestamp at
 * local midnight so the calendar day never shifts in the UI.
 */
function toIsoTimestamp(date: string): string {
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

export function toPaymentInput(values: PaymentFormValues, invoiceId: string): PaymentInput {
  const nullable = (value?: string) => (value && value.trim() !== "" ? value.trim() : null);

  return {
    invoice_id: invoiceId,
    amount: Number(values.amount),
    method: values.method,
    paid_at: toIsoTimestamp(values.paid_at),
    reference: nullable(values.reference),
    received_by: nullable(values.received_by),
    notes: nullable(values.notes),
  };
}
