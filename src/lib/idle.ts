/**
 * Run `task` once the browser is idle, so chunks that are only needed after an
 * interaction (menus, drawers) warm up behind the first paint instead of
 * competing with it (SPEC §7). Falls back to a short timeout where
 * `requestIdleCallback` is unavailable.
 */
export function onIdle(task: () => void): void {
  if (typeof window === "undefined") return;

  if (window.requestIdleCallback) {
    window.requestIdleCallback(() => task(), { timeout: 2000 });
    return;
  }

  window.setTimeout(task, 1000);
}
