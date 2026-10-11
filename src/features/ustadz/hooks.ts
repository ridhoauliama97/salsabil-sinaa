import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createTeacher,
  deleteTeacher,
  fetchTeacher,
  listTeachers,
  removeTeacherPhoto,
  setTeacherPhoto,
  updateTeacher,
  uploadTeacherPhoto,
  type TeacherInput,
  type TeacherListFilters,
} from "./api";

export const teacherKeys = {
  all: ["teachers"] as const,
  list: (filters: TeacherListFilters) => ["teachers", "list", filters] as const,
  detail: (teacherId: string) => ["teachers", "detail", teacherId] as const,
};

/** Paginated teacher list. Previous page data is kept to avoid a table flash. */
export function useTeachers(filters: TeacherListFilters) {
  return useQuery({
    queryKey: teacherKeys.list(filters),
    queryFn: () => listTeachers(filters),
    placeholderData: keepPreviousData,
  });
}

/**
 * A single teacher, fetched directly by id.
 *
 * The detail dialog cannot reuse the list query: it needs a record that may sit
 * on any page, or be excluded entirely by the list's active filters.
 */
export function useTeacher(teacherId: string | null) {
  return useQuery({
    queryKey: teacherKeys.detail(teacherId ?? ""),
    queryFn: () => fetchTeacher(teacherId as string),
    enabled: Boolean(teacherId),
  });
}

function useInvalidateTeachers() {
  const client = useQueryClient();
  return () => {
    client.invalidateQueries({ queryKey: teacherKeys.all });
    // Teacher is_active feeds the public site statistics (see content-api
    // useSiteStats); drop the cached aggregates on any staff change.
    client.invalidateQueries({ queryKey: ["content"] });
  };
}

export function useCreateTeacher() {
  const invalidate = useInvalidateTeachers();
  return useMutation({
    mutationFn: (input: TeacherInput) => createTeacher(input),
    onSuccess: invalidate,
  });
}

export function useUpdateTeacher() {
  const invalidate = useInvalidateTeachers();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<TeacherInput> }) =>
      updateTeacher(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteTeacher() {
  const invalidate = useInvalidateTeachers();
  return useMutation({
    mutationFn: (id: string) => deleteTeacher(id),
    onSuccess: invalidate,
  });
}

/**
 * Upload a photo and patch `teachers.photo_url`.
 *
 * Runs after the record is saved, because the object path is namespaced by the
 * teacher id.
 */
export function useUploadTeacherPhoto() {
  const invalidate = useInvalidateTeachers();
  return useMutation({
    mutationFn: async ({
      teacherId,
      file,
      currentUrl,
    }: {
      teacherId: string;
      file: File;
      currentUrl?: string | null;
    }) => {
      const url = await uploadTeacherPhoto(teacherId, file);
      await setTeacherPhoto(teacherId, url);
      // Best-effort cleanup of the replaced object; never fail the upload for it.
      if (currentUrl) await removeTeacherPhoto(currentUrl).catch(() => undefined);
      return url;
    },
    onSuccess: invalidate,
  });
}
