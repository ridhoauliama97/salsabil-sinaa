import { describe, expect, it } from "vitest";

import { escapeLogicTreeTerm, SEARCH_ID_LIMIT } from "@/lib/postgrest";

describe("escapeLogicTreeTerm", () => {
  it("blanks the commas and parentheses that would break or=()", () => {
    expect(escapeLogicTreeTerm("Rizky, S.Pd.")).toBe("Rizky S.Pd.");
    expect(escapeLogicTreeTerm("Ahmad (Fauzan)")).toBe("Ahmad Fauzan");
  });

  it("trims and collapses whitespace", () => {
    expect(escapeLogicTreeTerm("  Ummu   Aisyah  ")).toBe("Ummu Aisyah");
  });

  it("keeps the LIKE wildcards admins type", () => {
    expect(escapeLogicTreeTerm("%a_")).toBe("%a_");
  });
});

describe("SEARCH_ID_LIMIT", () => {
  it("keeps a full id list inside the ~8 kB query-string budget", () => {
    // 36 characters plus a separator per uuid, inside `in.(…)` inside `or=(…)`.
    expect(SEARCH_ID_LIMIT * 37).toBeLessThan(8 * 1024);
  });
});
