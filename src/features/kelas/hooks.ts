import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createClass,
  deleteClass,
  fetchClass,
  fetchClassFormOptions,
  fetchClassRoster,
  listClasses,
  updateClass,
  type ClassInput,
  type ClassListFilters,
} from "./api";

export const classKeys = {
  all: ["classes"] as const,
  list: (filters: ClassListFilters) => ["classes", "list", filters] as const,
  detail: (classId: string) => ["classes", "detail", classId] as const,
  roster: (classId: string) => ["classes", "roster", classId] as const,
  options: ["classes", "options"] as const,
};

/** Paginated class list. Previous page data is kept to avoid a table flash. */
export function useClasses(filters: ClassListFilters) {
  return useQuery({
    queryKey: classKeys.list(filters),
    queryFn: () => listClasses(filters),
    placeholderData: keepPreviousData,
  });
}

/**
 * A single class, fetched directly by id.
 *
 * The detail dialog cannot reuse the list query: it needs a record that may sit
 * on any page, or be excluded entirely by the list's active filters.
 */
export function useClass(classId: string | null) {
  return useQuery({
    queryKey: classKeys.detail(classId ?? ""),
    queryFn: () => fetchClass(classId as string),
    enabled: Boolean(classId),
  });
}

/** Santri in one class, for the detail dialog. */
export function useClassRoster(classId: string | null) {
  return useQuery({
    queryKey: classKeys.roster(classId ?? ""),
    queryFn: () => fetchClassRoster(classId as string),
    enabled: Boolean(classId),
  });
}

/** Units, academic years and active teachers for the form's selects. */
export function useClassFormOptions() {
  return useQuery({
    queryKey: classKeys.options,
    queryFn: () => fetchClassFormOptions(),
    // These rarely change; staleTime avoids refetching on every mount.
    staleTime: 5 * 60_000,
  });
}

function useInvalidateClasses() {
  const client = useQueryClient();
  return () => {
    client.invalidateQueries({ queryKey: classKeys.all });
    // New/changed classes must also appear in the Santri module's class select.
    client.invalidateQueries({ queryKey: ["students", "options"] });
  };
}

export function useCreateClass() {
  const invalidate = useInvalidateClasses();
  return useMutation({
    mutationFn: (input: ClassInput) => createClass(input),
    onSuccess: invalidate,
  });
}

export function useUpdateClass() {
  const invalidate = useInvalidateClasses();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ClassInput }) => updateClass(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteClass() {
  const invalidate = useInvalidateClasses();
  return useMutation({
    mutationFn: (id: string) => deleteClass(id),
    onSuccess: invalidate,
  });
}
