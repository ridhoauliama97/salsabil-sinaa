import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createLesson,
  deleteLesson,
  fetchLessonFormOptions,
  fetchStudentLessonProgress,
  listLessons,
  updateLesson,
  type LessonInput,
  type LessonListFilters,
} from "./api";

export const materiKeys = {
  all: ["materi"] as const,
  list: (filters: LessonListFilters) => ["materi", "list", filters] as const,
  options: ["materi", "options"] as const,
  progress: (studentId: string) => ["materi", "progress", studentId] as const,
};

/** Paginated lesson list; previous page data avoids a table flash. */
export function useLessons(filters: LessonListFilters) {
  return useQuery({
    queryKey: materiKeys.list(filters),
    queryFn: () => listLessons(filters),
    placeholderData: keepPreviousData,
  });
}

/** Units, classes, active students and teachers for the form's selects. */
export function useLessonFormOptions() {
  return useQuery({
    queryKey: materiKeys.options,
    queryFn: fetchLessonFormOptions,
    staleTime: 5 * 60_000,
  });
}

/** Lesson history + level recap for one Santri (detail dialog). */
export function useStudentLessonProgress(studentId: string | null) {
  return useQuery({
    queryKey: materiKeys.progress(studentId ?? ""),
    queryFn: () => fetchStudentLessonProgress(studentId as string),
    enabled: Boolean(studentId),
  });
}

function useInvalidateMateri() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: materiKeys.all });
}

export function useCreateLesson() {
  const invalidate = useInvalidateMateri();
  return useMutation({
    mutationFn: (input: LessonInput) => createLesson(input),
    onSuccess: invalidate,
  });
}

export function useUpdateLesson() {
  const invalidate = useInvalidateMateri();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: LessonInput }) => updateLesson(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteLesson() {
  const invalidate = useInvalidateMateri();
  return useMutation({
    mutationFn: (id: string) => deleteLesson(id),
    onSuccess: invalidate,
  });
}
