import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { AdmissionStatus } from "@/types/common";
import {
  convertAdmission,
  fetchAdmission,
  fetchAdmissionFormOptions,
  listAdmissions,
  suggestNextNis,
  updateAdmissionStatus,
  type AdmissionListFilters,
  type ConvertAdmissionInput,
} from "./api";

export const admissionKeys = {
  all: ["admissions"] as const,
  list: (filters: AdmissionListFilters) => ["admissions", "list", filters] as const,
  detail: (admissionId: string) => ["admissions", "detail", admissionId] as const,
  formOptions: ["admissions", "form-options"] as const,
  nextNis: ["admissions", "next-nis"] as const,
};

/** Paginated applicant list. Previous page data is kept to avoid a table flash. */
export function useAdmissions(filters: AdmissionListFilters) {
  return useQuery({
    queryKey: admissionKeys.list(filters),
    queryFn: () => listAdmissions(filters),
    placeholderData: keepPreviousData,
  });
}

export function useAdmission(admissionId: string | null) {
  return useQuery({
    queryKey: admissionKeys.detail(admissionId ?? ""),
    queryFn: () => fetchAdmission(admissionId as string),
    enabled: Boolean(admissionId),
  });
}

/** Units, classes and academic years for the conversion form. */
export function useAdmissionFormOptions() {
  return useQuery({
    queryKey: admissionKeys.formOptions,
    queryFn: () => fetchAdmissionFormOptions(),
    staleTime: 5 * 60 * 1000,
  });
}

/** Next free NIS suggestion; only fetched while the conversion dialog is open. */
export function useNextNis(enabled: boolean) {
  return useQuery({
    queryKey: admissionKeys.nextNis,
    queryFn: () => suggestNextNis(),
    enabled,
    staleTime: 0,
  });
}

function useInvalidateAdmissions() {
  const client = useQueryClient();
  return () => {
    client.invalidateQueries({ queryKey: admissionKeys.all });
    // Conversion creates a Santri, which the Santri list and the public site
    // statistics both read.
    client.invalidateQueries({ queryKey: ["students"] });
    client.invalidateQueries({ queryKey: ["content"] });
  };
}

export function useUpdateAdmissionStatus() {
  const invalidate = useInvalidateAdmissions();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: AdmissionStatus }) =>
      updateAdmissionStatus(id, status),
    onSuccess: invalidate,
  });
}

export function useConvertAdmission() {
  const invalidate = useInvalidateAdmissions();
  return useMutation({
    mutationFn: (input: ConvertAdmissionInput) => convertAdmission(input),
    onSuccess: invalidate,
  });
}
