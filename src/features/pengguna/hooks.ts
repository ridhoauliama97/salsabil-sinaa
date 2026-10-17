import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Role } from "@/types/common";

import {
  listUsers,
  setUserActive,
  setUserRoles,
  updateUserProfile,
  type UserListFilters,
  type UserRow,
} from "./api";

export const userKeys = {
  all: ["users"] as const,
  list: (filters: UserListFilters) => ["users", "list", filters] as const,
};

/** Paginated user list; previous page data is kept while refetching. */
export function useUsers(filters: UserListFilters) {
  return useQuery({
    queryKey: userKeys.list(filters),
    queryFn: () => listUsers(filters),
    placeholderData: keepPreviousData,
  });
}

export interface SaveUserVariables {
  user: UserRow;
  input: { full_name: string; phone: string | null };
  roles: Role[];
  isActive: boolean;
}

/**
 * One mutation for the whole dialog: profile fields, then the role diff, then
 * the activation flip — so the save button carries a single loading state.
 */
export function useSaveUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ user, input, roles, isActive }: SaveUserVariables) => {
      await updateUserProfile(user.id, input);
      await setUserRoles(user.id, user.roles, roles);
      if (isActive !== user.is_active) await setUserActive(user.id, isActive);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: userKeys.all }),
  });
}
