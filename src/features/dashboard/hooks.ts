import { useQuery } from "@tanstack/react-query";

import { fetchDashboardSnapshot } from "@/features/dashboard/api";

/** The admin dashboard's single aggregate read (issue #15). */
export function useDashboardSnapshot() {
  return useQuery({
    queryKey: ["dashboard", "snapshot"],
    queryFn: fetchDashboardSnapshot,
    // The dashboard is the first screen an admin opens; one cheap bundle of
    // aggregate queries refetches on every visit so the numbers stay honest.
    staleTime: 30_000,
    refetchOnMount: "always",
  });
}
