import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { generateInvoices, listFeeTypes, listInvoices } from "@/features/keuangan/api";
import { supabase } from "@/lib/supabase";

/**
 * These tests pin the queries the Keuangan/Tagihan module builds, not any
 * result.
 *
 * Two traps are covered on purpose:
 * - searching santri data cannot use a dotted path inside `or=()` (PGRST100 on
 *   the cloud PostgREST), so the search resolves santri ids first and filters
 *   the real `student_id` column;
 * - invoice generation resolves unit → class ids first and then filters
 *   `students.class_id` (see the doubly-nested-embed note in AGENTS.md).
 */
interface Captured {
  select: string;
  filters: Record<string, unknown>;
  /** Every eq/neq call, so eq and neq can be told apart. */
  ops: { op: "eq" | "neq"; column: string; value: unknown }[];
  range: { from: number; to: number } | null;
  order: { column: string; ascending: boolean } | null;
}

function stubQuery(
  result: { data?: unknown; count?: number | null } = {},
  options: { studentIds?: string[] } = {},
) {
  const captured: Captured = { select: "", filters: {}, ops: [], range: null, order: null };
  const record = (op: "eq" | "neq") => (column: string, value: unknown) => {
    captured.filters[column] = value;
    captured.ops.push({ op, column, value });
    return builder;
  };

  const builder = {
    select: (value: string) => {
      captured.select = value;
      return builder;
    },
    order: (column: string, options?: { ascending?: boolean }) => {
      captured.order = { column, ascending: options?.ascending !== false };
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
    eq: record("eq"),
    neq: record("neq"),
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(resolve({ data: result.data ?? [], count: result.count ?? 0, error: null })),
  };

  // The santri half of the invoice search resolves ids first: PostgREST rejects
  // dotted paths inside `or=()` (PGRST100), so `students.full_name` never
  // reaches it.
  const students = {
    select: () => students,
    or: () => students,
    limit: () => students,
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve(
        resolve({ data: (options.studentIds ?? []).map((id) => ({ id })), error: null }),
      ),
  };

  vi.spyOn(supabase, "from").mockImplementation(((table: string) =>
    table === "students" ? students : builder) as never);
  return captured;
}

describe("listFeeTypes query building", () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it("searches name, code and description", async () => {
    const captured = stubQuery();

    await listFeeTypes({ search: " spp " });

    expect(captured.filters.or).toBe("name.ilike.%spp%,code.ilike.%spp%,description.ilike.%spp%");
  });

  it("filters by is_active for both statuses", async () => {
    const active = stubQuery();
    await listFeeTypes({ status: "aktif" });
    expect(active.filters.is_active).toBe(true);

    const inactive = stubQuery();
    await listFeeTypes({ status: "nonaktif" });
    expect(inactive.filters.is_active).toBe(false);
  });

  it("applies no status filter when 'all' is selected", async () => {
    const captured = stubQuery();

    await listFeeTypes({ status: "all" });

    expect(captured.filters.is_active).toBeUndefined();
  });

  it("requests only the requested page window", async () => {
    const captured = stubQuery();

    await listFeeTypes({ page: 3, pageSize: 10 });

    expect(captured.range).toEqual({ from: 20, to: 29 });
  });

  it("selects the embedded unit the row mapping depends on", async () => {
    const captured = stubQuery();

    await listFeeTypes({});

    expect(captured.select).toContain("units ( id, code, name )");
  });
});

describe("listInvoices query building", () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it("filters by the first day of the billing month", async () => {
    const captured = stubQuery();

    await listInvoices({ month: "2026-10" });

    expect(captured.filters.period).toBe("2026-10-01");
  });

  it("treats 'tunggakan' as status <> lunas", async () => {
    const captured = stubQuery();

    await listInvoices({ status: "tunggakan" });

    expect(captured.ops).toEqual([{ op: "neq", column: "status", value: "lunas" }]);
  });

  it("filters an exact status otherwise", async () => {
    const captured = stubQuery();

    await listInvoices({ status: "sebagian" });

    expect(captured.ops).toEqual([{ op: "eq", column: "status", value: "sebagian" }]);
  });

  it("resolves santri hits to ids, then ORs the invoice number with student_id", async () => {
    const captured = stubQuery({}, { studentIds: ["santri-uuid-1", "santri-uuid-2"] });

    await listInvoices({ search: " fauzan " });

    expect(captured.filters.or).toBe(
      "invoice_number.ilike.%fauzan%,student_id.in.(santri-uuid-1,santri-uuid-2)",
    );
  });

  it("searches the invoice number alone when no santri matches", async () => {
    const captured = stubQuery({}, { studentIds: [] });

    await listInvoices({ search: "fauzan" });

    expect(captured.filters.or).toBe("invoice_number.ilike.%fauzan%");
  });

  it("blanks characters that would break the logic tree", async () => {
    const captured = stubQuery({}, { studentIds: [] });

    await listInvoices({ search: "Rizky, S.Pd." });

    expect(captured.filters.or).toBe("invoice_number.ilike.%Rizky S.Pd.%");
  });

  it("selects the inner santri embed and the fee type", async () => {
    const captured = stubQuery();

    await listInvoices({});

    expect(captured.select).toContain("students!inner ( id, nis, full_name");
    expect(captured.select).toContain("fee_types ( id, code, name )");
  });

  it("orders by period descending by default", async () => {
    const captured = stubQuery();

    await listInvoices({});

    expect(captured.order).toEqual({ column: "period", ascending: false });
  });

  it("requests only the requested page window", async () => {
    const captured = stubQuery();

    await listInvoices({ page: 2, pageSize: 25 });

    expect(captured.range).toEqual({ from: 25, to: 49 });
  });
});

interface GenerateCaptured {
  upsertRows: unknown[] | null;
  upsertOptions: unknown;
  studentFilters: Record<string, unknown>;
  classFilters: Record<string, unknown>;
}

function stubGenerateInvoices(options: {
  feeType?: Record<string, unknown> | null;
  classes?: Record<string, unknown>[];
  students?: Record<string, unknown>[];
  inserted?: Record<string, unknown>[];
}) {
  const captured: GenerateCaptured = {
    upsertRows: null,
    upsertOptions: null,
    studentFilters: {},
    classFilters: {},
  };

  const builder = (result: { data: unknown; error: null }, filters: Record<string, unknown>) => {
    const chain = {
      select: () => chain,
      order: () => chain,
      eq: (column: string, value: unknown) => {
        filters[column] = value;
        return chain;
      },
      neq: (column: string, value: unknown) => {
        filters[column] = value;
        return chain;
      },
      in: (column: string, values: unknown[]) => {
        filters[`in:${column}`] = values;
        return chain;
      },
      not: (column: string, operator: string, value: unknown) => {
        filters[`not:${column}:${operator}`] = value;
        return chain;
      },
      single: () => Promise.resolve(result),
      maybeSingle: () => Promise.resolve(result),
      upsert: (rows: unknown[], upsertOptions: unknown) => {
        captured.upsertRows = rows;
        captured.upsertOptions = upsertOptions;
        return chain;
      },
      then: (resolve: (value: unknown) => unknown) => Promise.resolve(resolve(result)),
    };
    return chain;
  };

  vi.spyOn(supabase, "from").mockImplementation(((table: string) => {
    if (table === "fee_types") {
      return builder({ data: options.feeType ?? null, error: null }, {});
    }
    if (table === "classes") {
      return builder({ data: options.classes ?? [], error: null }, captured.classFilters);
    }
    if (table === "students") {
      return builder({ data: options.students ?? [], error: null }, captured.studentFilters);
    }
    if (table === "invoices") {
      return builder({ data: options.inserted ?? [], error: null }, {});
    }
    throw new Error(`Unexpected table in generateInvoices: ${table}`);
  }) as never);

  return captured;
}

describe("generateInvoices", () => {
  const feeType = {
    id: "fee-uuid-1",
    code: "SPP-MDA",
    amount: 225000,
    unit_id: "unit-mda",
  };
  const classes = [{ id: "class-uuid-1", unit_id: "unit-mda" }];
  const students = [
    { id: "student-uuid-1", nis: "014", academic_year_id: "year-uuid-1", class_id: "class-uuid-1" },
    { id: "student-uuid-2", nis: "015", academic_year_id: "year-uuid-1", class_id: "class-uuid-1" },
  ];

  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.restoreAllMocks());

  it("resolves the fee type's unit into class ids before filtering students", async () => {
    const captured = stubGenerateInvoices({
      feeType,
      classes,
      students,
      inserted: [{ id: "invoice-1" }, { id: "invoice-2" }],
    });

    await generateInvoices({ feeTypeId: "fee-uuid-1", month: "2026-10" });

    expect(captured.classFilters.unit_id).toBe("unit-mda");
    expect(captured.studentFilters["in:class_id"]).toEqual(["class-uuid-1"]);
    expect(captured.studentFilters.status).toBe("aktif");
    expect(captured.studentFilters["not:class_id:is"]).toBeNull();
  });

  it("upserts with the unique billing key and ignores duplicates", async () => {
    const captured = stubGenerateInvoices({
      feeType,
      classes,
      students,
      inserted: [{ id: "invoice-1" }],
    });

    const result = await generateInvoices({ feeTypeId: "fee-uuid-1", month: "2026-10" });

    expect(captured.upsertOptions).toEqual({
      onConflict: "student_id,fee_type_id,period",
      ignoreDuplicates: true,
    });
    expect(result).toEqual({ created: 1, skipped: 1 });
  });

  it("builds invoice numbers and amounts from the fee type and students", async () => {
    const captured = stubGenerateInvoices({ feeType, classes, students, inserted: [] });

    await generateInvoices({ feeTypeId: "fee-uuid-1", month: "2026-10" });

    expect(captured.upsertRows).toEqual([
      expect.objectContaining({
        invoice_number: "INV-202610-014-SPP-MDA",
        student_id: "student-uuid-1",
        amount: 225000,
        period: "2026-10-01",
        due_date: "2026-10-10",
      }),
      expect.objectContaining({
        invoice_number: "INV-202610-015-SPP-MDA",
        student_id: "student-uuid-2",
      }),
    ]);
  });

  it("returns 0/0 — without writing — when the unit has no classes", async () => {
    const captured = stubGenerateInvoices({ feeType, classes: [], students });

    const result = await generateInvoices({ feeTypeId: "fee-uuid-1", month: "2026-10" });

    expect(result).toEqual({ created: 0, skipped: 0 });
    expect(captured.upsertRows).toBeNull();
  });

  it("returns 0/0 — without writing — when no active santri match", async () => {
    const captured = stubGenerateInvoices({ feeType, classes, students: [] });

    const result = await generateInvoices({ feeTypeId: "fee-uuid-1", month: "2026-10" });

    expect(result).toEqual({ created: 0, skipped: 0 });
    expect(captured.upsertRows).toBeNull();
  });

  it("honours an explicit unit filter for shared (unit-less) fee types", async () => {
    const captured = stubGenerateInvoices({
      feeType: { ...feeType, unit_id: null },
      classes: [{ id: "class-uuid-9", unit_id: "unit-ra" }],
      students,
      inserted: [],
    });

    await generateInvoices({ feeTypeId: "fee-uuid-1", month: "2026-10", unitId: "unit-ra" });

    expect(captured.classFilters.unit_id).toBe("unit-ra");
  });
});
