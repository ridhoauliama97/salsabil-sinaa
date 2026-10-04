import { useQuery } from "@tanstack/react-query";

import { ABOUT } from "@/content/about";
import { PROGRAMS } from "@/content/programs";
import { TESTIMONIALS, VISION } from "@/content/vision";
import type { Program } from "@/content/types";

/**
 * Public content data access (SPEC §3: content comes from the database).
 *
 * Right now every query resolves from the typed seed modules in `src/content/`.
 * When the Supabase tables land (SPEC §6), only the `queryFn` bodies change —
 * the hooks, keys, and consuming components stay as they are. Keep that seam
 * intact: no component may import from `@/content/*` directly.
 *
 * Seed content never changes within a session, hence `staleTime: Infinity`.
 * Replace it with a finite value when these become real network calls.
 */

export const contentKeys = {
  programs: ["content", "programs"] as const,
  about: ["content", "about"] as const,
  vision: ["content", "vision"] as const,
  testimonials: ["content", "testimonials"] as const,
};

export function usePrograms() {
  return useQuery({
    queryKey: contentKeys.programs,
    queryFn: async () => PROGRAMS,
    staleTime: Infinity,
  });
}

/**
 * Single program by slug, or `null` when unknown.
 *
 * Returning `null` rather than `undefined` is deliberate: TanStack Query v5
 * treats an `undefined` result as an error ("Query data cannot be undefined").
 */
export function useProgram(slug: string) {
  return useQuery({
    queryKey: [...contentKeys.programs, slug],
    queryFn: async (): Promise<Program | null> =>
      PROGRAMS.find((program) => program.slug === slug) ?? null,
    staleTime: Infinity,
  });
}

/** The three main units (RA, TPA, MDA) for landing-page cards. */
export function useUnitPrograms() {
  const { data, ...rest } = usePrograms();
  const units = data?.filter((program) => program.code !== "TAHFIZ") ?? [];
  return { ...rest, data: units };
}

export function useAbout() {
  return useQuery({
    queryKey: contentKeys.about,
    queryFn: async () => ABOUT,
    staleTime: Infinity,
  });
}

export function useVision() {
  return useQuery({
    queryKey: contentKeys.vision,
    queryFn: async () => VISION,
    staleTime: Infinity,
  });
}

export function useTestimonials() {
  return useQuery({
    queryKey: contentKeys.testimonials,
    queryFn: async () => TESTIMONIALS,
    staleTime: Infinity,
  });
}
