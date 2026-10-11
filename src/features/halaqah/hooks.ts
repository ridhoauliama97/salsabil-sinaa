import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addHalaqahMember,
  createHalaqah,
  deleteHalaqah,
  fetchHalaqah,
  fetchHalaqahCandidates,
  fetchHalaqahFormOptions,
  fetchHalaqahMembers,
  listHalaqah,
  removeHalaqahMember,
  updateHalaqah,
  type HalaqahInput,
  type HalaqahListFilters,
} from "./api";

export const halaqahKeys = {
  all: ["halaqah"] as const,
  list: (filters: HalaqahListFilters) => ["halaqah", "list", filters] as const,
  detail: (halaqahId: string) => ["halaqah", "detail", halaqahId] as const,
  members: (halaqahId: string) => ["halaqah", "members", halaqahId] as const,
  options: ["halaqah", "options"] as const,
  candidates: ["halaqah", "candidates"] as const,
};

/** Paginated halaqah list. Previous page data is kept to avoid a table flash. */
export function useHalaqah(filters: HalaqahListFilters) {
  return useQuery({
    queryKey: halaqahKeys.list(filters),
    queryFn: () => listHalaqah(filters),
    placeholderData: keepPreviousData,
  });
}

/**
 * A single halaqah, fetched directly by id.
 *
 * The detail dialog cannot reuse the list query: it needs a record that may sit
 * on any page, or be excluded entirely by the list's active filters.
 */
export function useHalaqahDetail(halaqahId: string | null) {
  return useQuery({
    queryKey: halaqahKeys.detail(halaqahId ?? ""),
    queryFn: () => fetchHalaqah(halaqahId as string),
    enabled: Boolean(halaqahId),
  });
}

/** Members of one halaqah. */
export function useHalaqahMembers(halaqahId: string | null) {
  return useQuery({
    queryKey: halaqahKeys.members(halaqahId ?? ""),
    queryFn: () => fetchHalaqahMembers(halaqahId as string),
    enabled: Boolean(halaqahId),
  });
}

/** Units, academic years and active teachers for the form's selects. */
export function useHalaqahFormOptions() {
  return useQuery({
    queryKey: halaqahKeys.options,
    queryFn: () => fetchHalaqahFormOptions(),
    // These rarely change; staleTime avoids refetching on every mount.
    staleTime: 5 * 60_000,
  });
}

/** Santri roster for the add-member select; the dialog filters out members. */
export function useHalaqahCandidates() {
  return useQuery({
    queryKey: halaqahKeys.candidates,
    queryFn: () => fetchHalaqahCandidates(),
    staleTime: 5 * 60_000,
  });
}

function useInvalidateHalaqah() {
  const client = useQueryClient();
  return () => {
    client.invalidateQueries({ queryKey: halaqahKeys.all });
    // Santri list filters can join on halaqah_members (see the Santri module);
    // membership assignments change those rows, so refresh them too.
    client.invalidateQueries({ queryKey: ["students"] });
    // Halaqah is_active feeds the public site statistics (content-api
    // useSiteStats); invalidate so Beranda never serves a stale count.
    client.invalidateQueries({ queryKey: ["content"] });
  };
}

export function useCreateHalaqah() {
  const invalidate = useInvalidateHalaqah();
  return useMutation({
    mutationFn: (input: HalaqahInput) => createHalaqah(input),
    onSuccess: invalidate,
  });
}

export function useUpdateHalaqah() {
  const invalidate = useInvalidateHalaqah();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<HalaqahInput> }) =>
      updateHalaqah(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteHalaqah() {
  const invalidate = useInvalidateHalaqah();
  return useMutation({
    mutationFn: (id: string) => deleteHalaqah(id),
    onSuccess: invalidate,
  });
}

export function useAddHalaqahMember() {
  const invalidate = useInvalidateHalaqah();
  return useMutation({
    mutationFn: ({ halaqahId, studentId }: { halaqahId: string; studentId: string }) =>
      addHalaqahMember(halaqahId, studentId),
    onSuccess: invalidate,
  });
}

export function useRemoveHalaqahMember() {
  const invalidate = useInvalidateHalaqah();
  return useMutation({
    mutationFn: (memberId: string) => removeHalaqahMember(memberId),
    onSuccess: invalidate,
  });
}
