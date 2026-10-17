import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { fetchAuditLog, listAuditLogs, type AuditLogListFilters } from "./api";

export const auditLogKeys = {
  all: ["audit-logs"] as const,
  list: (filters: AuditLogListFilters) => ["audit-logs", "list", filters] as const,
  detail: (id: number) => ["audit-logs", "detail", id] as const,
};

/** Paginated log list; previous page data is kept while refetching. */
export function useAuditLogs(filters: AuditLogListFilters) {
  return useQuery({
    queryKey: auditLogKeys.list(filters),
    queryFn: () => listAuditLogs(filters),
    placeholderData: keepPreviousData,
  });
}

/** One row's before/after snapshots, fetched only when a detail is open. */
export function useAuditLogDetail(id: number | null) {
  return useQuery({
    queryKey: auditLogKeys.detail(id ?? 0),
    queryFn: () => fetchAuditLog(id as number),
    enabled: id !== null,
  });
}
