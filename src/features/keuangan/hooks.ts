import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createFeeType,
  createPayment,
  deleteFeeType,
  deletePayment,
  fetchFeeType,
  fetchFeeTypeOptions,
  fetchFinanceFormOptions,
  fetchInvoice,
  fetchMonthlySummary,
  generateInvoices,
  getPaymentProofUrl,
  listFeeTypes,
  listInvoicePayments,
  listInvoices,
  updateFeeType,
  uploadPaymentProof,
  type FeeTypeInput,
  type FeeTypeListFilters,
  type GenerateInvoicesInput,
  type InvoiceListFilters,
  type PaymentInput,
} from "./api";

export const feeTypeKeys = {
  all: ["fee-types"] as const,
  list: (filters: FeeTypeListFilters) => ["fee-types", "list", filters] as const,
  detail: (feeTypeId: string) => ["fee-types", "detail", feeTypeId] as const,
  options: ["fee-types", "options"] as const,
  formOptions: ["fee-types", "form-options"] as const,
};

export const invoiceKeys = {
  all: ["invoices"] as const,
  list: (filters: InvoiceListFilters) => ["invoices", "list", filters] as const,
  detail: (invoiceId: string) => ["invoices", "detail", invoiceId] as const,
  payments: (invoiceId: string) => ["invoices", "payments", invoiceId] as const,
  summary: (month: string) => ["invoices", "summary", month] as const,
};

/* -------------------------------------------------------------------------- */
/* Jenis biaya                                                                */
/* -------------------------------------------------------------------------- */

/** Paginated fee type list. Previous page data is kept to avoid a table flash. */
export function useFeeTypes(filters: FeeTypeListFilters) {
  return useQuery({
    queryKey: feeTypeKeys.list(filters),
    queryFn: () => listFeeTypes(filters),
    placeholderData: keepPreviousData,
  });
}

export function useFeeType(feeTypeId: string | null) {
  return useQuery({
    queryKey: feeTypeKeys.detail(feeTypeId ?? ""),
    queryFn: () => fetchFeeType(feeTypeId as string),
    enabled: Boolean(feeTypeId),
  });
}

/** Active + inactive fee types, for filter dropdowns and the generate dialog. */
export function useFeeTypeOptions() {
  return useQuery({
    queryKey: feeTypeKeys.options,
    queryFn: () => fetchFeeTypeOptions(),
    staleTime: 5 * 60 * 1000,
  });
}

/** Units, fee types and receiving staff for the finance forms. */
export function useFinanceFormOptions() {
  return useQuery({
    queryKey: feeTypeKeys.formOptions,
    queryFn: () => fetchFinanceFormOptions(),
    staleTime: 5 * 60 * 1000,
  });
}

function useInvalidateFinance() {
  const client = useQueryClient();
  return () => {
    client.invalidateQueries({ queryKey: feeTypeKeys.all });
    client.invalidateQueries({ queryKey: invoiceKeys.all });
  };
}

export function useCreateFeeType() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: (input: FeeTypeInput) => createFeeType(input),
    onSuccess: invalidate,
  });
}

export function useUpdateFeeType() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<FeeTypeInput> }) =>
      updateFeeType(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteFeeType() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: (id: string) => deleteFeeType(id),
    onSuccess: invalidate,
  });
}

/* -------------------------------------------------------------------------- */
/* Tagihan                                                                    */
/* -------------------------------------------------------------------------- */

export function useInvoices(filters: InvoiceListFilters) {
  return useQuery({
    queryKey: invoiceKeys.list(filters),
    queryFn: () => listInvoices(filters),
    placeholderData: keepPreviousData,
  });
}

/**
 * A single invoice, fetched directly by id.
 *
 * The detail dialog cannot reuse the list query: the invoice may sit on any
 * page or be excluded by the list's active filters.
 */
export function useInvoice(invoiceId: string | null) {
  return useQuery({
    queryKey: invoiceKeys.detail(invoiceId ?? ""),
    queryFn: () => fetchInvoice(invoiceId as string),
    enabled: Boolean(invoiceId),
  });
}

export function useInvoicePayments(invoiceId: string | null) {
  return useQuery({
    queryKey: invoiceKeys.payments(invoiceId ?? ""),
    queryFn: () => listInvoicePayments(invoiceId as string),
    enabled: Boolean(invoiceId),
  });
}

export function useMonthlySummary(month: string) {
  return useQuery({
    queryKey: invoiceKeys.summary(month),
    queryFn: () => fetchMonthlySummary(month),
    placeholderData: keepPreviousData,
  });
}

export function useGenerateInvoices() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: (input: GenerateInvoicesInput) => generateInvoices(input),
    onSuccess: invalidate,
  });
}

/* -------------------------------------------------------------------------- */
/* Pembayaran                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Record a payment, uploading its proof first when the user attached one.
 *
 * The invoice id is available before the row exists (the invoice is already
 * saved), so the proof can be namespaced by it.
 */
export function useCreatePayment() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: async ({ input, proofFile }: { input: PaymentInput; proofFile?: File | null }) => {
      let proofUrl = input.proof_url ?? null;
      if (proofFile) proofUrl = await uploadPaymentProof(input.invoice_id, proofFile);
      await createPayment({ ...input, proof_url: proofUrl });
    },
    onSuccess: invalidate,
  });
}

export function useDeletePayment() {
  const invalidate = useInvalidateFinance();
  return useMutation({
    mutationFn: (id: string) => deletePayment(id),
    onSuccess: invalidate,
  });
}

/**
 * Signed URL for a payment proof. `staleTime` stays just under the one-hour
 * signature so a cached URL is never handed out already expired.
 */
export function usePaymentProofUrl(path: string | null) {
  return useQuery({
    queryKey: ["payment-proofs", path],
    queryFn: () => getPaymentProofUrl(path as string),
    enabled: Boolean(path),
    staleTime: 50 * 60 * 1000,
    retry: false,
  });
}
