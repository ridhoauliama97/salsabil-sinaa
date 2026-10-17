import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  activateAcademicYear,
  createAcademicYear,
  deleteAcademicYear,
  listAcademicYears,
  updateAcademicYear,
  type AcademicYearInput,
  type AcademicYearListFilters,
} from "./api";

export const academicYearKeys = {
  all: ["academic-years"] as const,
  list: (filters: AcademicYearListFilters) => ["academic-years", "list", filters] as const,
};

/** Paginated academic-year list; previous page data is kept while refetching. */
export function useAcademicYears(filters: AcademicYearListFilters) {
  return useQuery({
    queryKey: academicYearKeys.list(filters),
    queryFn: () => listAcademicYears(filters),
    placeholderData: keepPreviousData,
  });
}

function useInvalidateAcademicYears() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: academicYearKeys.all });
}

export function useCreateAcademicYear() {
  const invalidate = useInvalidateAcademicYears();
  return useMutation({
    mutationFn: (input: AcademicYearInput) => createAcademicYear(input),
    onSuccess: invalidate,
  });
}

export function useUpdateAcademicYear() {
  const invalidate = useInvalidateAcademicYears();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: AcademicYearInput }) =>
      updateAcademicYear(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteAcademicYear() {
  const invalidate = useInvalidateAcademicYears();
  return useMutation({
    mutationFn: (id: string) => deleteAcademicYear(id),
    onSuccess: invalidate,
  });
}

export function useActivateAcademicYear() {
  const invalidate = useInvalidateAcademicYears();
  return useMutation({
    mutationFn: (id: string) => activateAcademicYear(id),
    onSuccess: invalidate,
  });
}
