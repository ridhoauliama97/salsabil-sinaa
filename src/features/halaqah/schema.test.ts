import { describe, expect, it } from "vitest";

import { HALAQAH_FORM_DEFAULTS, halaqahSchema, toHalaqahInput } from "@/features/halaqah/schema";

describe("halaqahSchema", () => {
  it("accepts a minimal valid entry", () => {
    const result = halaqahSchema.safeParse({
      ...HALAQAH_FORM_DEFAULTS,
      name: "Halaqah Al-Fath",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a blank name", () => {
    const result = halaqahSchema.safeParse({ ...HALAQAH_FORM_DEFAULTS, name: "   " });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("wajib diisi");
  });

  it("rejects an overlong name", () => {
    const result = halaqahSchema.safeParse({
      ...HALAQAH_FORM_DEFAULTS,
      name: "x".repeat(81),
    });
    expect(result.success).toBe(false);
  });

  it("rejects a non-numeric capacity", () => {
    const result = halaqahSchema.safeParse({
      ...HALAQAH_FORM_DEFAULTS,
      name: "Halaqah Al-Fath",
      capacity: "lima belas",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("1–200");
  });

  it("rejects a capacity outside 1–200", () => {
    const result = halaqahSchema.safeParse({
      ...HALAQAH_FORM_DEFAULTS,
      name: "Halaqah Al-Fath",
      capacity: "0",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an overlong room name", () => {
    const result = halaqahSchema.safeParse({
      ...HALAQAH_FORM_DEFAULTS,
      name: "Halaqah Al-Fath",
      room: "x".repeat(41),
    });
    expect(result.success).toBe(false);
  });
});

describe("toHalaqahInput", () => {
  it("converts blank optional strings to null", () => {
    const input = toHalaqahInput({
      ...HALAQAH_FORM_DEFAULTS,
      name: "Halaqah Al-Fath",
    });

    expect(input.name).toBe("Halaqah Al-Fath");
    expect(input.unit_id).toBeNull();
    expect(input.academic_year_id).toBeNull();
    expect(input.musyrif_id).toBeNull();
    expect(input.capacity).toBeNull();
    expect(input.room).toBeNull();
  });

  it("converts a capacity string to a number", () => {
    const input = toHalaqahInput({
      ...HALAQAH_FORM_DEFAULTS,
      name: "Halaqah An-Nur",
      capacity: "18",
    });

    expect(input.capacity).toBe(18);
  });

  it("keeps an explicitly provided musyrif", () => {
    const input = toHalaqahInput({
      ...HALAQAH_FORM_DEFAULTS,
      name: "Halaqah Al-Huda",
      musyrif_id: "teacher-uuid-1",
      unit_id: "unit-uuid-1",
      room: "Ruang 3",
    });

    expect(input.musyrif_id).toBe("teacher-uuid-1");
    expect(input.unit_id).toBe("unit-uuid-1");
    expect(input.room).toBe("Ruang 3");
  });
});
