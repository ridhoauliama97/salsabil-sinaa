import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createSchedule,
  deleteSchedule,
  fetchScheduleFormOptions,
  listSchedules,
  updateSchedule,
  type ScheduleFilters,
  type ScheduleInput,
} from "./api";

export const jadwalKeys = {
  all: ["jadwal"] as const,
  list: (filters: ScheduleFilters) => ["jadwal", "list", filters] as const,
  options: ["jadwal", "options"] as const,
};

/** Weekly grid rows, filtered. */
export function useSchedules(filters: ScheduleFilters = {}) {
  return useQuery({
    queryKey: jadwalKeys.list(filters),
    queryFn: () => listSchedules(filters),
  });
}

/** Units, classes, halaqah, teachers and academic years for the form selects. */
export function useScheduleFormOptions() {
  return useQuery({
    queryKey: jadwalKeys.options,
    queryFn: fetchScheduleFormOptions,
    staleTime: 5 * 60_000,
  });
}

function useInvalidateJadwal() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: jadwalKeys.all });
}

export function useCreateSchedule() {
  const invalidate = useInvalidateJadwal();
  return useMutation({
    mutationFn: (input: ScheduleInput) => createSchedule(input),
    onSuccess: invalidate,
  });
}

export function useUpdateSchedule() {
  const invalidate = useInvalidateJadwal();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ScheduleInput }) => updateSchedule(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteSchedule() {
  const invalidate = useInvalidateJadwal();
  return useMutation({
    mutationFn: (id: string) => deleteSchedule(id),
    onSuccess: invalidate,
  });
}
