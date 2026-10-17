import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

// Unit tests cover the offline fallback only: mocking supabase-env forces the
// content-api seam onto the `src/content/*` seed data. Networked DB reads are
// the cloud check's job (AGENTS.md §0.1 db:cloud:check).
vi.mock("@/lib/supabase-env", () => ({
  supabaseReady: false,
}));
vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: () => {
      throw new Error("unit tests must not touch Supabase");
    },
  },
}));

import {
  contentKeys,
  useAbout,
  useProgram,
  usePrograms,
  useTestimonials,
  useUnitPrograms,
  useVision,
} from "@/lib/content-api";
import { PROGRAMS } from "@/content/programs";
import { TESTIMONIALS } from "@/content/vision";

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("content api", () => {
  // Hoisted mock is global; reset between cases so spies never accumulate.
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("exposes all programs", async () => {
    const { result } = renderHook(() => usePrograms(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(PROGRAMS.length);
    expect(result.current.data?.map((p) => p.code)).toContain("RA");
  });

  it("separates the three units from the tahfiz track", async () => {
    const { result } = renderHook(() => useUnitPrograms(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const codes = result.current.data?.map((p) => p.code) ?? [];
    expect(codes).toEqual(["RA", "TPA", "MDA"]);
    expect(codes).not.toContain("TAHFIZ");
  });

  it("finds a program by slug", async () => {
    const { result } = renderHook(() => useProgram("tahfiz"), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.name).toBe("Program Tahfiz");
  });

  it("returns null for an unknown slug", async () => {
    const { result } = renderHook(() => useProgram("tidak-ada"), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it("exposes about content with teachers and facilities", async () => {
    const { result } = renderHook(() => useAbout(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.teachers.length).toBeGreaterThan(0);
    expect(result.current.data?.facilities.length).toBeGreaterThan(0);
  });

  it("exposes vision with mission, objectives and values", async () => {
    const { result } = renderHook(() => useVision(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.mission.length).toBeGreaterThan(0);
    expect(result.current.data?.objectives.length).toBeGreaterThan(0);
    expect(result.current.data?.values.length).toBeGreaterThan(0);
  });

  it("exposes testimonials with a highlight for each", async () => {
    const { result } = renderHook(() => useTestimonials(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(TESTIMONIALS.length);
    for (const item of result.current.data ?? []) {
      expect(item.highlight.trim().length).toBeGreaterThan(0);
    }
  });

  it("namespaces query keys so content cannot collide with future data", () => {
    expect(contentKeys.programs[0]).toBe("content");
    expect(contentKeys.programs).not.toEqual(contentKeys.about);
  });
});
