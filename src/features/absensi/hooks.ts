import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchAttendanceOptions,
  fetchAttendanceRecap,
  fetchAttendanceSubjects,
  fetchExistingAttendance,
  listAttendance,
  saveAttendanceBatch,
  type AttendanceListFilters,
} from "./api";

export const absensiKeys = {
  all: ["absensi"] as const,
  list: (filters: AttendanceListFilters) => ["absensi", "list", filters] as const,
  options: ["absensi", "options"] as const,
  subjects: (params: { kind: "santri" | "ustadz"; classId?: string; halaqahId?: string }) =>
    ["absensi", "subjects", params] as const,
  existing: (params: {
    date: string;
    kind: "santri" | "ustadz";
    classId?: string;
    halaqahId?: string;
  }) => ["absensi", "existing", params] as const,
  recap: (params: {
    month: string;
    kind: "santri" | "ustadz";
    classId?: string;
    halaqahId?: string;
  }) => ["absensi", "recap", params] as const,
};

/** Paginated attendance list for one day. Previous data avoids a table flash. */
export function useAttendance(filters: AttendanceListFilters) {
  return useQuery({
    queryKey: absensiKeys.list(filters),
    queryFn: () => listAttendance(filters),
    placeholderData: keepPreviousData,
  });
}

/** Units, classes and halaqah for the sheet's context selects. */
export function useAttendanceOptions() {
  return useQuery({
    queryKey: absensiKeys.options,
    queryFn: fetchAttendanceOptions,
    staleTime: 5 * 60_000,
  });
}

/** Subjects for one day's sheet. */
export function useAttendanceSubjects(params: {
  kind: "santri" | "ustadz";
  classId?: string;
  halaqahId?: string;
}) {
  return useQuery({
    queryKey: absensiKeys.subjects(params),
    queryFn: () => fetchAttendanceSubjects(params),
    enabled: params.kind === "ustadz" || Boolean(params.classId || params.halaqahId),
  });
}

/** Existing rows for the day, to pre-fill the sheet. */
export function useExistingAttendance(params: {
  date: string;
  kind: "santri" | "ustadz";
  classId?: string;
  halaqahId?: string;
}) {
  return useQuery({
    queryKey: absensiKeys.existing(params),
    queryFn: () => fetchExistingAttendance(params),
    enabled: Boolean(params.date),
  });
}

/** Per-subject recap for one month. */
export function useAttendanceRecap(params: {
  month: string;
  kind: "santri" | "ustadz";
  classId?: string;
  halaqahId?: string;
}) {
  return useQuery({
    queryKey: absensiKeys.recap(params),
    queryFn: () => fetchAttendanceRecap(params),
    enabled: Boolean(params.month),
  });
}

function useInvalidateAbsensi() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: absensiKeys.all });
}

export function useSaveAttendanceBatch() {
  const invalidate = useInvalidateAbsensi();
  return useMutation({
    mutationFn: (params: {
      date: string;
      kind: "santri" | "ustadz";
      classId?: string;
      halaqahId?: string;
      entries: {
        subjectId: string;
        status: "hadir" | "izin" | "sakit" | "alpha";
        notes?: string | null;
      }[];
    }) => saveAttendanceBatch(params),
    onSuccess: invalidate,
  });
}
