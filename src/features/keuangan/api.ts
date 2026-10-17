import { escapeLogicTreeTerm, SEARCH_ID_LIMIT } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";
import type { PaymentStatus } from "@/types/common";

/**
 * Data access for the Keuangan (SPP) and Tagihan modules (SPEC §5.11).
 *
 * Two admin pages read from this module because they share the same entities:
 * `/admin/keuangan` owns the fee types and the monthly recap, `/admin/tagihan`
 * owns the invoices and their payments. Filtering, sorting and pagination run
 * in Postgres (SPEC §7), mirroring the Santri/Ustadz modules.
 */

export const FREQUENCY_LABELS = {
  bulanan: "Bulanan",
  sekali: "Sekali Bayar",
  tahunan: "Tahunan",
} as const;
export type FeeFrequency = keyof typeof FREQUENCY_LABELS;

export const PAYMENT_METHOD_LABELS = {
  tunai: "Tunai",
  transfer: "Transfer",
} as const;
export type PaymentMethod = keyof typeof PAYMENT_METHOD_LABELS;

/** Status filter for the Tagihan list; "tunggakan" matches belum + sebagian. */
export const INVOICE_STATUS_FILTER_LABELS = {
  all: "Semua status",
  tunggakan: "Tunggakan",
  belum: "Belum Lunas",
  sebagian: "Sebagian",
  lunas: "Lunas",
} as const;
export type InvoiceStatusFilter = keyof typeof INVOICE_STATUS_FILTER_LABELS;

export const FEE_TYPE_STATUS_FILTER_LABELS = {
  all: "Semua status",
  aktif: "Aktif",
  nonaktif: "Nonaktif",
} as const;
export type FeeTypeStatusFilter = keyof typeof FEE_TYPE_STATUS_FILTER_LABELS;

/** Current month as `<input type="month">` produces it ("2026-10"). */
export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/** First day of a billing month. "2026-10" → "2026-10-01". */
export function monthToPeriod(month: string): string {
  return `${month}-01`;
}

/** Automatic due date for a billing month: the 10th. */
export function defaultDueDate(month: string): string {
  return `${month}-10`;
}

interface UnitRef {
  id: string;
  code: string;
  name: string;
}

type Relation<T> = T | T[] | null | undefined;

/**
 * A row as the untyped Supabase client hands it over: every column is `any` and
 * embedded relations are arrays, nested ones included. Casts need
 * `as unknown as RawRow` (see the note in `src/features/santri/api.ts`).
 */
type RawRow = Record<string, unknown>;

/** PostgREST returns even a to-one embed as an array — normalise to one row. */
function one<T>(value: Relation<T>): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/* -------------------------------------------------------------------------- */
/* Jenis biaya (fee_types)                                                    */
/* -------------------------------------------------------------------------- */

export interface FeeTypeRow {
  id: string;
  code: string;
  name: string;
  description: string | null;
  amount: number;
  frequency: FeeFrequency;
  unit_id: string | null;
  unit: UnitRef | null;
  is_active: boolean;
}

export interface FeeTypeListFilters {
  search?: string;
  status?: FeeTypeStatusFilter;
  page?: number;
  pageSize?: number;
  sortColumn?: "name" | "code" | "amount" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface FeeTypeListResult {
  rows: FeeTypeRow[];
  /** Total matching the filters, ignoring pagination. */
  total: number;
}

const FEE_TYPE_SELECT = `
  id, code, name, description, amount, frequency, unit_id, is_active,
  units ( id, code, name )
`;

function toFeeTypeRow(row: RawRow): FeeTypeRow {
  return {
    id: row.id as string,
    code: row.code as string,
    name: row.name as string,
    description: (row.description ?? null) as string | null,
    amount: Number(row.amount ?? 0),
    frequency: row.frequency as FeeFrequency,
    unit_id: (row.unit_id ?? null) as string | null,
    unit: one<UnitRef>(row.units as Relation<UnitRef>),
    is_active: Boolean(row.is_active),
  };
}

export async function listFeeTypes(filters: FeeTypeListFilters): Promise<FeeTypeListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("fee_types")
    .select(FEE_TYPE_SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "name", { ascending: filters.sortDirection !== "desc" })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = `%${escapeLogicTreeTerm(filters.search.trim())}%`;
    query = query.or(`name.ilike.${term},code.ilike.${term},description.ilike.${term}`);
  }

  if (filters.status === "aktif") {
    query = query.eq("is_active", true);
  } else if (filters.status === "nonaktif") {
    query = query.eq("is_active", false);
  }

  const { data, count, error } = await query;
  if (error) throw error;

  const rows = (data ?? []).map((row) => toFeeTypeRow(row as unknown as RawRow));

  return { rows, total: count ?? 0 };
}

/** One fee type by id, for the edit dialog. Null when not found or not visible. */
export async function fetchFeeType(feeTypeId: string): Promise<FeeTypeRow | null> {
  const { data, error } = await supabase
    .from("fee_types")
    .select(FEE_TYPE_SELECT)
    .eq("id", feeTypeId)
    .maybeSingle();

  if (error) throw error;
  return data ? toFeeTypeRow(data as unknown as RawRow) : null;
}

export type FeeTypeInput = {
  code: string;
  name: string;
  description?: string | null;
  amount: number;
  frequency: FeeFrequency;
  unit_id?: string | null;
  is_active: boolean;
};

export async function createFeeType(input: FeeTypeInput): Promise<void> {
  const { error } = await supabase.from("fee_types").insert(input);
  if (error) throw error;
}

export async function updateFeeType(id: string, input: Partial<FeeTypeInput>): Promise<void> {
  const { error } = await supabase.from("fee_types").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteFeeType(id: string): Promise<void> {
  const { error } = await supabase.from("fee_types").delete().eq("id", id);
  if (error) throw error;
}

/** Lightweight fee type list for filter/select controls. */
export interface FeeTypeOption {
  id: string;
  code: string;
  name: string;
  amount: number;
  frequency: FeeFrequency;
  unitId: string | null;
  unitCode: string | null;
  isActive: boolean;
}

export async function fetchFeeTypeOptions(): Promise<FeeTypeOption[]> {
  const { data, error } = await supabase
    .from("fee_types")
    .select("id, code, name, amount, frequency, unit_id, is_active, units ( code )")
    .order("name");

  if (error) throw error;

  return (data ?? []).map((row) => {
    const raw = row as unknown as RawRow;
    const unit = one<{ code: string }>(raw.units as Relation<{ code: string }>);
    return {
      id: raw.id as string,
      code: raw.code as string,
      name: raw.name as string,
      amount: Number(raw.amount ?? 0),
      frequency: raw.frequency as FeeFrequency,
      unitId: (raw.unit_id ?? null) as string | null,
      unitCode: unit?.code ?? null,
      isActive: Boolean(raw.is_active),
    };
  });
}

/** Everything the finance forms need: units, fee types and receiving staff. */
export interface FinanceFormOptions {
  units: UnitRef[];
  feeTypes: FeeTypeOption[];
  teachers: { id: string; full_name: string }[];
}

export async function fetchFinanceFormOptions(): Promise<FinanceFormOptions> {
  const [units, feeTypes, teachers] = await Promise.all([
    supabase.from("units").select("id, code, name").order("code"),
    fetchFeeTypeOptions(),
    supabase.from("teachers").select("id, full_name").eq("is_active", true).order("full_name"),
  ]);

  if (units.error) throw units.error;
  if (teachers.error) throw teachers.error;

  return {
    units: (units.data ?? []).map((row) => ({
      id: row.id as string,
      code: row.code as string,
      name: row.name as string,
    })),
    feeTypes,
    teachers: (teachers.data ?? []).map((row) => ({
      id: row.id as string,
      full_name: row.full_name as string,
    })),
  };
}

/* -------------------------------------------------------------------------- */
/* Tagihan (invoices)                                                         */
/* -------------------------------------------------------------------------- */

export interface InvoiceStudent {
  id: string;
  nis: string;
  full_name: string;
  class_name: string | null;
  unit_code: string | null;
}

export interface InvoiceRow {
  id: string;
  invoice_number: string;
  amount: number;
  paid_amount: number;
  status: PaymentStatus;
  /** First day of the billing month, an ISO date. */
  period: string;
  due_date: string | null;
  notes: string | null;
  student_id: string;
  student: InvoiceStudent | null;
  fee_type_id: string;
  feeType: { id: string; code: string; name: string } | null;
}

export interface InvoiceListFilters {
  search?: string;
  /** Billing month as `YYYY-MM`. */
  month?: string;
  status?: InvoiceStatusFilter;
  feeTypeId?: string;
  page?: number;
  pageSize?: number;
  sortColumn?: "period" | "due_date" | "amount" | "invoice_number" | "status";
  sortDirection?: "asc" | "desc";
}

export interface InvoiceListResult {
  rows: InvoiceRow[];
  total: number;
}

const INVOICE_SELECT = `
  id, invoice_number, amount, paid_amount, status, period, due_date, notes,
  student_id, fee_type_id,
  students!inner ( id, nis, full_name, classes ( name, units ( code ) ) ),
  fee_types ( id, code, name )
`;

function toInvoiceRow(row: RawRow): InvoiceRow {
  const student = one<{
    id: string;
    nis: string;
    full_name: string;
    classes: Relation<{ name: string; units: Relation<{ code: string }> }>;
  }>(row.students as never);
  const studentClass = one(student?.classes ?? null);
  const unit = one(studentClass?.units ?? null);
  const feeType = one<{ id: string; code: string; name: string }>(row.fee_types as never);

  return {
    id: row.id as string,
    invoice_number: row.invoice_number as string,
    amount: Number(row.amount ?? 0),
    paid_amount: Number(row.paid_amount ?? 0),
    status: row.status as PaymentStatus,
    period: row.period as string,
    due_date: (row.due_date ?? null) as string | null,
    notes: (row.notes ?? null) as string | null,
    student_id: row.student_id as string,
    student: student
      ? {
          id: student.id,
          nis: student.nis,
          full_name: student.full_name,
          class_name: studentClass?.name ?? null,
          unit_code: unit?.code ?? null,
        }
      : null,
    fee_type_id: row.fee_type_id as string,
    feeType,
  };
}

export async function listInvoices(filters: InvoiceListFilters): Promise<InvoiceListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("invoices")
    .select(INVOICE_SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "period", { ascending: filters.sortDirection === "asc" })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    // PostgREST rejects dotted paths inside `or=()` (PGRST100), so santri hits
    // are resolved to ids first and matched on the real `student_id` column —
    // the same first-hop pattern the Santri list uses for unit → classes.
    const term = escapeLogicTreeTerm(filters.search.trim());
    const { data: studentMatches, error: studentError } = await supabase
      .from("students")
      .select("id")
      .or(`full_name.ilike.%${term}%,nis.ilike.%${term}%`)
      .limit(SEARCH_ID_LIMIT);
    if (studentError) throw studentError;

    const studentIds = (studentMatches ?? []).map((row) => row.id as string);
    const clauses = [`invoice_number.ilike.%${term}%`];
    if (studentIds.length > 0) {
      clauses.push(`student_id.in.(${studentIds.join(",")})`);
    }
    query = query.or(clauses.join(","));
  }

  if (filters.month) {
    query = query.eq("period", monthToPeriod(filters.month));
  }

  if (filters.status === "tunggakan") {
    query = query.neq("status", "lunas");
  } else if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  if (filters.feeTypeId) {
    query = query.eq("fee_type_id", filters.feeTypeId);
  }

  const { data, count, error } = await query;
  if (error) throw error;

  const rows = (data ?? []).map((row) => toInvoiceRow(row as unknown as RawRow));

  return { rows, total: count ?? 0 };
}

/** One invoice by id, for the detail dialog and the printed receipt. */
export async function fetchInvoice(invoiceId: string): Promise<InvoiceRow | null> {
  const { data, error } = await supabase
    .from("invoices")
    .select(INVOICE_SELECT)
    .eq("id", invoiceId)
    .maybeSingle();

  if (error) throw error;
  return data ? toInvoiceRow(data as unknown as RawRow) : null;
}

export interface MonthlySummary {
  period: string;
  invoiceCount: number;
  billed: number;
  paid: number;
  outstanding: number;
  lunasCount: number;
  belumCount: number;
  sebagianCount: number;
  /** Distinct santri with at least one unpaid invoice this month. */
  unpaidStudentCount: number;
}

/**
 * Totals for one billing month (SPEC §5.11 "monthly income summary").
 *
 * Aggregated client-side on purpose: one month is bounded by
 * (active santri × active fee types), so this stays a small fetch no matter how
 * many months of history the school accumulates — unlike the paginated lists,
 * which must never be downloaded whole (SPEC §7).
 */
export async function fetchMonthlySummary(month: string): Promise<MonthlySummary> {
  const { data, error } = await supabase
    .from("invoices")
    .select("student_id, amount, paid_amount, status")
    .eq("period", monthToPeriod(month));

  if (error) throw error;

  const unpaidStudents = new Set<string>();
  const summary: MonthlySummary = {
    period: monthToPeriod(month),
    invoiceCount: 0,
    billed: 0,
    paid: 0,
    outstanding: 0,
    lunasCount: 0,
    belumCount: 0,
    sebagianCount: 0,
    unpaidStudentCount: 0,
  };

  for (const row of data ?? []) {
    const raw = row as unknown as RawRow;
    const status = raw.status as PaymentStatus;

    summary.invoiceCount += 1;
    summary.billed += Number(raw.amount ?? 0);
    summary.paid += Number(raw.paid_amount ?? 0);
    if (status === "lunas") summary.lunasCount += 1;
    else if (status === "sebagian") summary.sebagianCount += 1;
    else summary.belumCount += 1;
    if (status !== "lunas") unpaidStudents.add(raw.student_id as string);
  }

  summary.outstanding = summary.billed - summary.paid;
  summary.unpaidStudentCount = unpaidStudents.size;

  return summary;
}

export interface GenerateInvoicesInput {
  feeTypeId: string;
  /** Billing month as `YYYY-MM`. */
  month: string;
  /**
   * Restrict generation to one unit. Ignored (and unnecessary) when the fee
   * type is bound to a unit — that unit always wins.
   */
  unitId?: string;
  /** ISO date; defaults to the 10th of the billing month. */
  dueDate?: string;
}

export interface GenerateInvoicesResult {
  /** Rows inserted. */
  created: number;
  /** Rows skipped because the santri already had that bill for the month. */
  skipped: number;
}

/**
 * Generate SPP invoices for every active santri of a unit (or of the fee type's
 * own unit), skipping santri who already have the same (jenis biaya, bulan).
 *
 * The skip is enforced by `upsert(..., ignoreDuplicates)` against the
 * `invoices_unique_billing` index, not by a read-then-write race.
 */
export async function generateInvoices(
  input: GenerateInvoicesInput,
): Promise<GenerateInvoicesResult> {
  const { data: feeType, error: feeTypeError } = await supabase
    .from("fee_types")
    .select("id, code, amount, unit_id")
    .eq("id", input.feeTypeId)
    .single();

  if (feeTypeError) throw feeTypeError;
  if (!feeType) throw new Error("Jenis biaya tidak ditemukan.");

  // A unit-bound fee only ever bills that unit's santri; a shared fee can be
  // narrowed from the dialog.
  const unitId = (feeType.unit_id as string | null) ?? input.unitId ?? null;

  let studentsQuery = supabase
    .from("students")
    .select("id, nis, academic_year_id, class_id")
    .eq("status", "aktif")
    .not("class_id", "is", null)
    .order("nis");

  if (unitId) {
    const { data: classes, error: classError } = await supabase
      .from("classes")
      .select("id")
      .eq("unit_id", unitId);

    if (classError) throw classError;

    const classIds = (classes ?? []).map((row) => row.id as string);
    if (classIds.length === 0) return { created: 0, skipped: 0 };

    studentsQuery = studentsQuery.in("class_id", classIds);
  }

  const { data: students, error: studentsError } = await studentsQuery;
  if (studentsError) throw studentsError;
  if (!students || students.length === 0) return { created: 0, skipped: 0 };

  const period = monthToPeriod(input.month);
  const dueDate = input.dueDate ?? defaultDueDate(input.month);
  const code = feeType.code as string;

  const rows = students.map((student) => ({
    invoice_number: `INV-${input.month.replace("-", "")}-${student.nis as string}-${code}`,
    student_id: student.id as string,
    fee_type_id: input.feeTypeId,
    academic_year_id: (student.academic_year_id ?? null) as string | null,
    period,
    amount: Number(feeType.amount ?? 0),
    due_date: dueDate,
  }));

  const { data: inserted, error: insertError } = await supabase
    .from("invoices")
    .upsert(rows, { onConflict: "student_id,fee_type_id,period", ignoreDuplicates: true })
    .select("id");

  if (insertError) throw insertError;

  const created = inserted?.length ?? 0;
  return { created, skipped: rows.length - created };
}

/* -------------------------------------------------------------------------- */
/* Pembayaran (payments)                                                      */
/* -------------------------------------------------------------------------- */

export interface PaymentRow {
  id: string;
  invoice_id: string;
  amount: number;
  method: PaymentMethod;
  paid_at: string;
  /**
   * Storage object path inside the private `payment-proofs` bucket — not a
   * URL. Read it through `getPaymentProofUrl` (signed, one hour).
   */
  proof_url: string | null;
  reference: string | null;
  notes: string | null;
  received_by: string | null;
  receiver: { id: string; full_name: string } | null;
}

const PAYMENT_SELECT = `
  id, invoice_id, amount, method, paid_at, proof_url, reference, notes, received_by,
  teachers ( id, full_name )
`;

function toPaymentRow(row: RawRow): PaymentRow {
  return {
    id: row.id as string,
    invoice_id: row.invoice_id as string,
    amount: Number(row.amount ?? 0),
    method: row.method as PaymentMethod,
    paid_at: row.paid_at as string,
    proof_url: (row.proof_url ?? null) as string | null,
    reference: (row.reference ?? null) as string | null,
    notes: (row.notes ?? null) as string | null,
    received_by: (row.received_by ?? null) as string | null,
    receiver: one<{ id: string; full_name: string }>(row.teachers as never),
  };
}

export async function listInvoicePayments(invoiceId: string): Promise<PaymentRow[]> {
  const { data, error } = await supabase
    .from("payments")
    .select(PAYMENT_SELECT)
    .eq("invoice_id", invoiceId)
    .order("paid_at", { ascending: false });

  if (error) throw error;
  return (data ?? []).map((row) => toPaymentRow(row as unknown as RawRow));
}

export type PaymentInput = {
  invoice_id: string;
  amount: number;
  method: PaymentMethod;
  /** ISO timestamp. */
  paid_at: string;
  proof_url?: string | null;
  reference?: string | null;
  received_by?: string | null;
  notes?: string | null;
};

export async function createPayment(input: PaymentInput): Promise<void> {
  const { error } = await supabase.from("payments").insert(input);
  if (error) throw error;
}

export async function deletePayment(id: string): Promise<void> {
  const { error } = await supabase.from("payments").delete().eq("id", id);
  if (error) throw error;
}

export const PAYMENT_PROOF_BUCKET = "payment-proofs";

/**
 * Upload a payment proof and return its storage object path.
 *
 * The bucket is private (finance data), so no public URL exists; the path is
 * stored in `payments.proof_url` and exchanged for a signed URL on view.
 */
export async function uploadPaymentProof(invoiceId: string, file: File): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${invoiceId}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from(PAYMENT_PROOF_BUCKET)
    .upload(path, file, { cacheControl: "3600", upsert: false });

  if (error) throw error;
  return path;
}

/** Signed URL (one hour) for a payment proof object path. */
export async function getPaymentProofUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(PAYMENT_PROOF_BUCKET)
    .createSignedUrl(path, 60 * 60);

  if (error) throw error;
  return data?.signedUrl ?? null;
}
