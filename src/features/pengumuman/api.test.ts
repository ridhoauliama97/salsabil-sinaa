import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listAnnouncements } from "@/features/pengumuman/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the query `listAnnouncements` builds, not its result.
 *
 * The shapes that matter here are the ones PostgREST rejects or mishandles at
 * runtime: a term with a comma or parenthesis inside `or=()` breaks the logic
 * tree (PGRST100 — see src/lib/postgrest.ts), and a `published_at desc` sort
 * must keep drafts (NULL) at the end instead of on top.
 */
interface Captured {
  select: string;
  filters: Record<string, unknown>;
  range: { from: number; to: number } | null;
  order: { column: string; options: unknown } | null;
}

function stubQuery() {
  const captured: Captured = { select: "", filters: {}, range: null, order: null };
  const record = (column: string, value: unknown) => {
    captured.filters[column] = value;
    return builder;
  };

  const builder = {
    select: (value: string) => {
      captured.select = value;
      return builder;
    },
    order: (column: string, options: unknown) => {
      captured.order = { column, options };
      return builder;
    },
    range: (from: number, to: number) => {
      captured.range = { from, to };
      return builder;
    },
    or: (value: string) => {
      captured.filters.or = value;
      return builder;
    },
    eq: record,
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: [], count: 0, error: null })),
  };

  vi.spyOn(supabase, "from").mockReturnValue(builder as never);
  return captured;
}

describe("listAnnouncements query building", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("searches title and body with ilike", async () => {
    const captured = stubQuery();

    await listAnnouncements({ search: "libur" });

    expect(captured.filters.or).toBe("title.ilike.%libur%,body.ilike.%libur%");
  });

  it("blanks commas and parentheses inside the search term", async () => {
    const captured = stubQuery();

    await listAnnouncements({ search: "buku, baru (2026)" });

    expect(captured.filters.or).toBe("title.ilike.%buku baru 2026%,body.ilike.%buku baru 2026%");
  });

  it("filters the draft and published states", async () => {
    const published = stubQuery();
    await listAnnouncements({ status: "published" });
    expect(published.filters.is_published).toBe(true);

    vi.restoreAllMocks();
    const draft = stubQuery();
    await listAnnouncements({ status: "draft" });
    expect(draft.filters.is_published).toBe(false);

    vi.restoreAllMocks();
    const all = stubQuery();
    await listAnnouncements({ status: "all" });
    expect(all.filters.is_published).toBeUndefined();
  });

  it("defaults to newest-first by created_at", async () => {
    const captured = stubQuery();

    await listAnnouncements({});

    expect(captured.order).toEqual({
      column: "created_at",
      options: { ascending: false, nullsFirst: false },
    });
  });

  it("keeps drafts (NULL published_at) at the end of a date sort", async () => {
    const captured = stubQuery();

    await listAnnouncements({ sortColumn: "published_at", sortDirection: "desc" });

    expect(captured.order).toEqual({
      column: "published_at",
      options: { ascending: false, nullsFirst: false },
    });
  });

  it("requests only the requested page window and clamps it", async () => {
    const captured = stubQuery();

    await listAnnouncements({ page: 3, pageSize: 10 });
    expect(captured.range).toEqual({ from: 20, to: 29 });

    vi.restoreAllMocks();
    const clamped = stubQuery();
    await listAnnouncements({ page: 1, pageSize: 5000 });
    expect(clamped.range).toEqual({ from: 0, to: 99 });
  });

  it("normalises NULL target arrays to empty lists", async () => {
    const builder = {
      select: () => builder,
      order: () => builder,
      range: () => builder,
      or: () => builder,
      eq: () => builder,
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve(
          resolve({
            data: [
              {
                id: "a1",
                title: "Libur",
                body: null,
                target_roles: null,
                target_units: null,
                is_published: true,
                published_at: null,
                created_at: "2026-10-01T00:00:00Z",
              },
            ],
            count: 1,
            error: null,
          }),
        ),
    };

    vi.spyOn(supabase, "from").mockReturnValue(builder as never);

    const result = await listAnnouncements({});

    expect(result.rows[0]).toMatchObject({ target_roles: [], target_units: [] });
  });
});
