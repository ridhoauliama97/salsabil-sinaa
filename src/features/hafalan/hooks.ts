import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createSetoran,
  createTarget,
  deleteSetoran,
  deleteTarget,
  fetchHalaqahRecap,
  fetchSetoranFormOptions,
  fetchStudentProgress,
  fetchSurahs,
  listSetoran,
  updateSetoran,
  updateTarget,
  type SetoranInput,
  type SetoranListFilters,
} from "./api";

export const hafalanKeys = {
  all: ["hafalan"] as const,
  list: (filters: SetoranListFilters) => ["hafalan", "list", filters] as const,
  surahs: ["hafalan", "surahs"] as const,
  options: ["hafalan", "options"] as const,
  progress: (studentId: string) => ["hafalan", "progress", studentId] as const,
  recap: (month: string, halaqahId?: string) =>
    ["hafalan", "recap", month, halaqahId ?? ""] as const,
};

/** Paginated setoran list; previous page data avoids a table flash. */
export function useSetoran(filters: SetoranListFilters) {
  return useQuery({
    queryKey: hafalanKeys.list(filters),
    queryFn: () => listSetoran(filters),
    placeholderData: keepPreviousData,
  });
}

/** The 114-surah list. Static by nature, so it is cached for five minutes. */
export function useSurahs() {
  return useQuery({
    queryKey: hafalanKeys.surahs,
    queryFn: fetchSurahs,
    staleTime: 5 * 60_000,
  });
}

/** Santri aktif + halaqah + ustadz selects for the setoran form. */
export function useSetoranFormOptions() {
  return useQuery({
    queryKey: hafalanKeys.options,
    queryFn: fetchSetoranFormOptions,
    staleTime: 5 * 60_000,
  });
}

/** Per-santri progress view (target, juz, surah checklist, history). */
export function useStudentProgress(studentId: string | null) {
  return useQuery({
    queryKey: hafalanKeys.progress(studentId ?? ""),
    queryFn: () => fetchStudentProgress(studentId as string),
    enabled: Boolean(studentId),
  });
}

/** Setoran recap per halaqah for one month. */
export function useHalaqahRecap(month: string, halaqahId?: string) {
  return useQuery({
    queryKey: hafalanKeys.recap(month, halaqahId),
    queryFn: () => fetchHalaqahRecap(month, halaqahId),
    enabled: Boolean(month),
  });
}

function useInvalidateHafalan() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: hafalanKeys.all });
}

export function useCreateSetoran() {
  const invalidate = useInvalidateHafalan();
  return useMutation({
    mutationFn: (input: SetoranInput) => createSetoran(input),
    onSuccess: invalidate,
  });
}

export function useUpdateSetoran() {
  const invalidate = useInvalidateHafalan();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: SetoranInput }) => updateSetoran(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteSetoran() {
  const invalidate = useInvalidateHafalan();
  return useMutation({
    mutationFn: (id: string) => deleteSetoran(id),
    onSuccess: invalidate,
  });
}

export function useCreateTarget() {
  const invalidate = useInvalidateHafalan();
  return useMutation({
    mutationFn: (input: {
      student_id: string;
      target_juz: number;
      target_ayat?: number | null;
      start_date?: string | null;
      due_date?: string | null;
      notes?: string | null;
    }) => createTarget(input),
    onSuccess: invalidate,
  });
}

export function useUpdateTarget() {
  const invalidate = useInvalidateHafalan();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: {
        target_juz: number;
        target_ayat?: number | null;
        start_date?: string | null;
        due_date?: string | null;
        notes?: string | null;
      };
    }) => updateTarget(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteTarget() {
  const invalidate = useInvalidateHafalan();
  return useMutation({
    mutationFn: (id: string) => deleteTarget(id),
    onSuccess: invalidate,
  });
}
