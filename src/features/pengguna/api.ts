import { escapeLogicTreeTerm } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";
import type { Role } from "@/types/common";

/**
 * Data access for the Pengguna module (SPEC §5.15).
 *
 * Accounts are created with `npm run user:create` (auth.users needs the
 * service-side API); the admin UI manages what lives in `profiles` and
 * `user_roles`: name/phone, roles and the is_active switch — which removes
 * every role-based privilege through `has_role()` (migration 0020).
 */

export interface UserRow {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  roles: Role[];
}

export interface UserListFilters {
  search?: string;
  role?: Role | "all";
  status?: "all" | "active" | "inactive";
  page?: number;
  pageSize?: number;
  sortColumn?: "full_name" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface UserListResult {
  rows: UserRow[];
  /** Total matching the filters, ignoring pagination. */
  total: number;
}

const BASE_SELECT = "id, full_name, email, phone, is_active, created_at, user_roles ( role )";

/**
 * A filter on a to-many embed only restricts parent rows with `!inner`
 * (AGENTS.md: PostgREST gotchas). The embed itself needs no annotation when it
 * is only read.
 */
const ROLE_FILTER_SELECT =
  "id, full_name, email, phone, is_active, created_at, user_roles!inner ( role )";

export async function listUsers(filters: UserListFilters): Promise<UserListResult> {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  const from = (page - 1) * pageSize;
  const roleFilter = filters.role && filters.role !== "all" ? filters.role : null;

  let query = supabase
    .from("profiles")
    .select(roleFilter ? ROLE_FILTER_SELECT : BASE_SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "full_name", {
      ascending: filters.sortDirection !== "desc",
    })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = `%${escapeLogicTreeTerm(filters.search.trim())}%`;
    query = query.or(`full_name.ilike.${term},email.ilike.${term},phone.ilike.${term}`);
  }

  if (roleFilter) query = query.eq("user_roles.role", roleFilter);
  if (filters.status === "active") query = query.eq("is_active", true);
  if (filters.status === "inactive") query = query.eq("is_active", false);

  const { data, count, error } = await query;
  if (error) throw error;

  const rows = (data ?? []).map((raw) => {
    const row = raw as unknown as Record<string, unknown>;
    const roleRows = (row.user_roles ?? []) as { role: Role }[];
    return {
      id: row.id as string,
      full_name: (row.full_name ?? null) as string | null,
      email: (row.email ?? null) as string | null,
      phone: (row.phone ?? null) as string | null,
      is_active: row.is_active !== false,
      created_at: row.created_at as string,
      roles: roleRows.map((entry) => entry.role),
    };
  });

  return { rows, total: count ?? 0 };
}

/** Roles to insert and to delete when moving from `current` to `next`. */
export function diffRoles(current: Role[], next: Role[]): { add: Role[]; remove: Role[] } {
  return {
    add: next.filter((role) => !current.includes(role)),
    remove: current.filter((role) => !next.includes(role)),
  };
}

export async function updateUserProfile(
  id: string,
  input: { full_name: string; phone: string | null },
): Promise<void> {
  const { error } = await supabase.from("profiles").update(input).eq("id", id);
  if (error) throw error;
}

export async function setUserActive(id: string, isActive: boolean): Promise<void> {
  const { error } = await supabase.from("profiles").update({ is_active: isActive }).eq("id", id);
  if (error) throw error;
}

/** Applies the role diff in two statements (delete removed, insert added). */
export async function setUserRoles(id: string, current: Role[], next: Role[]): Promise<void> {
  const { add, remove } = diffRoles(current, next);

  if (remove.length > 0) {
    const { error } = await supabase
      .from("user_roles")
      .delete()
      .eq("user_id", id)
      .in("role", remove);
    if (error) throw error;
  }

  if (add.length > 0) {
    const { error } = await supabase
      .from("user_roles")
      .insert(add.map((role) => ({ user_id: id, role })));
    if (error) throw error;
  }
}
