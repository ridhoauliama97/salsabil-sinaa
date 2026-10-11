import { describe, expect, it } from "vitest";

import { CLASS_FORM_DEFAULTS, classSchema, toClassInput } from "@/features/kelas/schema";

describe("classSchema", () => {
  it("accepts a minimal valid entry", () => {
    const result = classSchema.safeParse({
      ...CLASS_FORM_DEFAULTS,
      name: "Kelas A",
      unit_id: "unit-uuid-1",
      academic_year_id: "year-uuid-1",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a blank name", () => {
    const result = classSchema.safeParse({
      ...CLASS_FORM_DEFAULTS,
      name: "   ",
      unit_id: "unit-uuid-1",
      academic_year_id: "year-uuid-1",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("wajib diisi");
  });

  it("requires a unit", () => {
    const result = classSchema.safeParse({
      ...CLASS_FORM_DEFAULTS,
      name: "Kelas A",
      academic_year_id: "year-uuid-1",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("Pilih unit");
  });

  it("requires an academic year", () => {
    const result = classSchema.safeParse({
      ...CLASS_FORM_DEFAULTS,
      name: "Kelas A",
      unit_id: "unit-uuid-1",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("Pilih tahun ajaran");
  });

  it("rejects a non-numeric capacity", () => {
    const result = classSchema.safeParse({
      ...CLASS_FORM_DEFAULTS,
      name: "Kelas A",
      unit_id: "unit-uuid-1",
      academic_year_id: "year-uuid-1",
      capacity: "dua puluh",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("1–200");
  });

  it("rejects a capacity outside 1–200", () => {
    const result = classSchema.safeParse({
      ...CLASS_FORM_DEFAULTS,
      name: "Kelas A",
      unit_id: "unit-uuid-1",
      academic_year_id: "year-uuid-1",
      capacity: "500",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a capacity at the boundary", () => {
    const result = classSchema.safeParse({
      ...CLASS_FORM_DEFAULTS,
      name: "Kelas A",
      unit_id: "unit-uuid-1",
      academic_year_id: "year-uuid-1",
      capacity: "200",
    });
    expect(result.success).toBe(true);
  });
});

describe("toClassInput", () => {
  it("converts blank optional strings to null", () => {
    const input = toClassInput({
      ...CLASS_FORM_DEFAULTS,
      name: "Kelas C",
      unit_id: "unit-uuid-1",
      academic_year_id: "year-uuid-1",
    });

    expect(input.capacity).toBeNull();
    expect(input.wali_kelas_id).toBeNull();
  });

  it("converts a capacity string to a number", () => {
    const input = toClassInput({
      ...CLASS_FORM_DEFAULTS,
      name: "Kelas C",
      unit_id: "unit-uuid-1",
      academic_year_id: "year-uuid-1",
      capacity: "24",
    });

    expect(input.capacity).toBe(24);
  });

  it("keeps an explicitly provided wali kelas", () => {
    const input = toClassInput({
      ...CLASS_FORM_DEFAULTS,
      name: "Kelas C",
      unit_id: "unit-uuid-1",
      academic_year_id: "year-uuid-1",
      wali_kelas_id: "teacher-uuid-1",
    });

    expect(input.wali_kelas_id).toBe("teacher-uuid-1");
  });
});
