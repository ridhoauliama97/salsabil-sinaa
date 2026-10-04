/**
 * Self-hosted fonts (SPEC §7 — no third-party font CDN).
 *
 * Plus Jakarta Sans is imported eagerly from `main.tsx` because it is the UI
 * typeface. Amiri is only needed where Arabic script appears (surah names,
 * ayat, Bismillah), so it is imported dynamically and code-split away from the
 * initial bundle.
 */

let amiriPromise: Promise<unknown> | undefined;

/** Load the Amiri Arabic subset on demand. Idempotent. */
export function loadArabicFont(): Promise<unknown> {
  amiriPromise ??= Promise.all([
    import("@fontsource/amiri/arabic-400.css"),
    import("@fontsource/amiri/arabic-700.css"),
  ]);
  return amiriPromise;
}
