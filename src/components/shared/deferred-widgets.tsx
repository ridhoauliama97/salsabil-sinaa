import { lazy, Suspense } from "react";

/**
 * Widgets no visitor needs before the first paint, each behind its own Suspense
 * boundary: they sweeten the page later instead of lengthening the entry chunk
 * on the critical path (SPEC §7). Sonner queues toasts raised before it mounts,
 * so behaviour is unchanged.
 */
const Toaster = lazy(() =>
  import("@/components/ui/sonner").then((module) => ({ default: module.Toaster })),
);

const Analytics = lazy(() =>
  import("@vercel/analytics/react").then((module) => ({ default: module.Analytics })),
);

/** Toast host (sonner), loaded after the first paint. */
export function DeferredToaster() {
  return (
    <Suspense fallback={null}>
      <Toaster />
    </Suspense>
  );
}

/** Vercel Web Analytics, loaded after the first paint. */
export function DeferredAnalytics() {
  return (
    <Suspense fallback={null}>
      {/* Data flows once Web Analytics is enabled on the project (dashboard
          toggle — see AGENTS.md deployment notes). */}
      <Analytics debug={import.meta.env.DEV} />
    </Suspense>
  );
}
