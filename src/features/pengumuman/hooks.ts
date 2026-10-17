import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAnnouncementFormOptions,
  listAnnouncements,
  updateAnnouncement,
  type AnnouncementInput,
  type AnnouncementListFilters,
} from "./api";

export const announcementKeys = {
  all: ["announcements"] as const,
  list: (filters: AnnouncementListFilters) => ["announcements", "list", filters] as const,
  options: ["announcements", "options"] as const,
};

/** Paginated announcement list; previous page data is kept while refetching. */
export function useAnnouncements(filters: AnnouncementListFilters) {
  return useQuery({
    queryKey: announcementKeys.list(filters),
    queryFn: () => listAnnouncements(filters),
    placeholderData: keepPreviousData,
  });
}

/** Unit list for the audience picker. */
export function useAnnouncementFormOptions() {
  return useQuery({
    queryKey: announcementKeys.options,
    queryFn: fetchAnnouncementFormOptions,
    staleTime: 5 * 60_000,
  });
}

function useInvalidateAnnouncements() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: announcementKeys.all });
}

export function useCreateAnnouncement() {
  const invalidate = useInvalidateAnnouncements();
  return useMutation({
    mutationFn: ({ input, createdBy }: { input: AnnouncementInput; createdBy: string | null }) =>
      createAnnouncement(input, createdBy),
    onSuccess: invalidate,
  });
}

export function useUpdateAnnouncement() {
  const invalidate = useInvalidateAnnouncements();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: AnnouncementInput }) =>
      updateAnnouncement(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteAnnouncement() {
  const invalidate = useInvalidateAnnouncements();
  return useMutation({
    mutationFn: (id: string) => deleteAnnouncement(id),
    onSuccess: invalidate,
  });
}
