import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { changedFields, formatFieldValue, listAuditLogs } from "@/features/log-aktivitas/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the filters `listAuditLogs` builds and the pure diff that
 * powers the detail dialog.
 */
interface Captured {
  filters: Record<string, unknown>;
  bounds: Array<[string, unknown]>;
  range: { from: number; to: number } | null;
  order: { column: string; ascending: boolean } | null;
}

function stubQuery() {
  const captured: Captured = { filters: {}, bounds: [], range: null, order: null };
  const record = (column: string, value: unknown) => {
    captured.filters[column] = value;
    return builder;
  };
  const bound = (operator: string, value: unknown) => {
    captured.bounds.push([operator, value]);
    return builder;
  };

  const builder = {
    select: () => builder,
    order: (column: string, options: { ascending?: boolean }) => {
      captured.order = { column, ascending: options.ascending !== false };
      return builder;
    },
    range: (from: number, to: number) => {
      captured.range = { from, to };
      return builder;
    },
    ilike: record,
    eq: record,
    gte: (_column: string, value: unknown) => bound("gte", value),
    lte: (_column: string, value: unknown) => bound("lte", value),
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: [], count: 0, error: null })),
  };

  vi.spyOn(supabase, "from").mockReturnValue(builder as never);
  return captured;
}

describe("listAuditLogs query building", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("walks the log newest-first without a client-side sort", async () => {
    const captured = stubQuery();

    await listAuditLogs({});

    expect(captured.order).toEqual({ column: "created_at", ascending: false });
  });

  it("matches the actor email with ilike and blanks logic-tree characters", async () => {
    const captured = stubQuery();

    await listAuditLogs({ search: "admin, (salsabil)" });

    expect(captured.filters.actor_email).toBe("%admin salsabil%");
  });

  it("filters action and module", async () => {
    const captured = stubQuery();

    await listAuditLogs({ action: "update", table: "students" });

    expect(captured.filters.action).toBe("update");
    expect(captured.filters.table_name).toBe("students");
  });

  it("turns date bounds into inclusive day ranges", async () => {
    const captured = stubQuery();

    await listAuditLogs({ from: "2026-10-01", to: "2026-10-17" });

    expect(captured.bounds).toEqual([
      ["gte", "2026-10-01T00:00:00"],
      ["lte", "2026-10-17T23:59:59.999"],
    ]);
  });
});

describe("changedFields", () => {
  it("lists every field of an insert", () => {
    const changes = changedFields(null, { id: "1", title: "Baru" });

    expect(changes).toEqual([
      { key: "id", before: undefined, after: "1" },
      { key: "title", before: undefined, after: "Baru" },
    ]);
  });

  it("lists only the fields an update actually changed", () => {
    const changes = changedFields(
      { id: "1", title: "Lama", is_published: true },
      { id: "1", title: "Baru", is_published: true },
    );

    expect(changes).toEqual([{ key: "title", before: "Lama", after: "Baru" }]);
  });

  it("treats arrays by value, not by reference", () => {
    expect(changedFields({ tags: ["a", "b"] }, { tags: ["a", "b"] })).toEqual([]);
    expect(changedFields({ tags: ["a", "b"] }, { tags: ["b", "a"] })).toHaveLength(1);
  });

  it("lists every field of a delete", () => {
    const changes = changedFields({ id: "9", name: "Hapus" }, null);

    expect(changes.map((change) => change.key)).toEqual(["id", "name"]);
    expect(changes[0]?.after).toBeUndefined();
  });
});

describe("formatFieldValue", () => {
  it("renders scalars, dashes and arrays readably", () => {
    expect(formatFieldValue(null)).toBe("—");
    expect(formatFieldValue(true)).toBe("true");
    expect(formatFieldValue(12)).toBe("12");
    expect(formatFieldValue(["a", "b"])).toBe("a, b");
    expect(formatFieldValue({ a: 1 })).toBe('{"a":1}');
  });
});
