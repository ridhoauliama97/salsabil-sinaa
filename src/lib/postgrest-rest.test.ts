import { afterEach, describe, expect, it, vi } from "vitest";

import { buildRestUrl, restSelect } from "@/lib/postgrest-rest";

/**
 * These tests pin the URL shapes `content-api` now builds by hand (issue #16
 * lever 1). They cannot prove PostgREST accepts them — that is
 * `npm run db:cloud:rest` — but they pin the encodings so a refactor cannot
 * silently change what the public pages request.
 */
describe("postgrest-rest URL building", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("strips whitespace from select values like supabase-js does", () => {
    expect(restSelect("id, slug, code,\n  name, summary")).toBe("id,slug,code,name,summary");
  });

  it("builds a table URL with eq filters and an order", () => {
    const url = new URL(
      buildRestUrl("programs", {
        select: restSelect("id, name"),
        is_active: "eq.true",
        order: "sort_order.asc",
      }),
    );
    expect(url.pathname).toBe("/rest/v1/programs");
    expect(url.searchParams.get("select")).toBe("id,name");
    expect(url.searchParams.get("is_active")).toBe("eq.true");
    expect(url.searchParams.get("order")).toBe("sort_order.asc");
  });

  it("URL-encodes query values (slug with reserved characters)", () => {
    const url = new URL(
      buildRestUrl("news", {
        slug: "eq.program-tahun-2026",
      }),
    );
    expect(url.searchParams.get("slug")).toBe("eq.program-tahun-2026");
    // A slug with a literal & must not split the logic tree: URLSearchParams
    // encodes it once (%26) and PostgREST decodes it back to the value.
    const nasty = new URL(buildRestUrl("news", { slug: "eq.a&b" }));
    expect(nasty.toString()).toContain("slug=eq.a%26b");
    expect(nasty.searchParams.get("slug")).toBe("eq.a&b");
  });

  it("targets the rpc path for RPC calls", () => {
    const url = new URL(buildRestUrl("rpc/public_site_stats"));
    expect(url.pathname).toBe("/rest/v1/rpc/public_site_stats");
  });
});
