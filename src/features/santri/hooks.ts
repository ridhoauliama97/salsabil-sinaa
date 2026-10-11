import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createStudent,
  deleteStudent,
  fetchStudent,
  fetchStudentFormOptions,
  fetchStudentGuardians,
  listStudents,
  removeStudentPhoto,
  setStudentPhoto,
  updateStudent,
  uploadStudentPhoto,
  type StudentFormOptions,
  type StudentInput,
  type StudentListFilters,
} from "./api";

export const studentKeys = {
  all: ["students"] as const,
  list: (filters: StudentListFilters) => ["students", "list", filters] as const,
  detail: (studentId: string) => ["students", "detail", studentId] as const,
  options: ["students", "options"] as const,
  guardians: (studentId: string) => ["students", "guardians", studentId] as const,
};

/** Paginated student list. Previous page data is kept to avoid a table flash. */
export function useStudents(filters: StudentListFilters) {
  return useQuery({
    queryKey: studentKeys.list(filters),
    queryFn: () => listStudents(filters),
    placeholderData: keepPreviousData,
  });
}

/** Units, classes, halaqah and academic years for the form's selects. */
export function useStudentFormOptions() {
  return useQuery({
    queryKey: studentKeys.options,
    queryFn: () => fetchStudentFormOptions(),
    // These rarely change; staleTime avoids refetching on every mount.
    staleTime: 5 * 60_000,
  });
}

/**
 * A single student, fetched directly by id.
 *
 * The detail dialog cannot reuse the list query: it needs a record that may sit
 * on any page, or be excluded entirely by the list's active filters.
 */
export function useStudent(studentId: string | null) {
  return useQuery({
    queryKey: studentKeys.detail(studentId ?? ""),
    queryFn: () => fetchStudent(studentId as string),
    enabled: Boolean(studentId),
  });
}

export function useStudentGuardians(studentId: string | null) {
  return useQuery({
    queryKey: studentKeys.guardians(studentId ?? ""),
    queryFn: () => fetchStudentGuardians(studentId as string),
    enabled: Boolean(studentId),
  });
}

function useInvalidateStudents() {
  const client = useQueryClient();
  return () => {
    client.invalidateQueries({ queryKey: studentKeys.all });
    // Santri count feeds the public Beranda statistics (content-api
    // useSiteStats); mark them stale so the landing page never shows an old
    // number within the same session.
    client.invalidateQueries({ queryKey: ["content"] });
  };
}

export function useCreateStudent() {
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: (input: StudentInput) => createStudent(input),
    onSuccess: invalidate,
  });
}

export function useUpdateStudent() {
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: StudentInput }) => updateStudent(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteStudent() {
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: (id: string) => deleteStudent(id),
    onSuccess: invalidate,
  });
}

/**
 * Upload a photo and patch `students.photo_url`.
 *
 * Runs after the record is saved, because the object path is namespaced by the
 * student id.
 */
export function useUploadStudentPhoto() {
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: async ({
      studentId,
      file,
      currentUrl,
    }: {
      studentId: string;
      file: File;
      currentUrl?: string | null;
    }) => {
      const url = await uploadStudentPhoto(studentId, file);
      await setStudentPhoto(studentId, url);
      // Best-effort cleanup of the replaced object; never fail the upload for it.
      if (currentUrl) await removeStudentPhoto(currentUrl).catch(() => undefined);
      return url;
    },
    onSuccess: invalidate,
  });
}

export type { StudentFormOptions };
