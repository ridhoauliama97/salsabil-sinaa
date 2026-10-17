import { describe, expect, it } from "vitest";

import {
  createSetoranSchema,
  toSetoranFormValues,
  toSetoranInput,
} from "@/features/hafalan/schema";
import { TARGET_FORM_DEFAULTS, targetSchema, toTargetInput } from "@/features/hafalan/schema";

const validSetoran = {
  student_id: "student-uuid-1",
  halaqah_id: "halaqah-uuid-1",
  surah_id: "1",
  type: "ziyadah" as const,
  quality: "lancar" as const,
  from_ayah: "1",
  to_ayah: "7",
  juz: "1",
  record_date: "2026-10-11",
  recorded_by: "teacher-uuid-1",
  notes: "",
};

describe("createSetoranSchema", () => {
  it("accepts a minimal valid entry", () => {
    const result = createSetoranSchema(7).safeParse(validSetoran);
    expect(result.success).toBe(true);
  });

  it("rejects an unknown Santri", () => {
    const result = createSetoranSchema(7).safeParse({ ...validSetoran, student_id: "" });
    expect(result.success).toBe(false);
  });

  it("rejects a reversed ayah range", () => {
    const result = createSetoranSchema(7).safeParse({
      ...validSetoran,
      from_ayah: "5",
      to_ayah: "3",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("Ayat akhir");
  });

  it("rejects a non-numeric ayah", () => {
    const result = createSetoranSchema(7).safeParse({ ...validSetoran, to_ayah: "tujuh" });
    expect(result.success).toBe(false);
  });

  it("rejects a range beyond the surah's ayah count", () => {
    const result = createSetoranSchema(7).safeParse({ ...validSetoran, to_ayah: "8" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("hanya memiliki 7 ayat");
  });

  it("accepts a range within the surah's ayah count", () => {
    const result = createSetoranSchema(7).safeParse({ ...validSetoran, to_ayah: "7" });
    expect(result.success).toBe(true);
  });

  it("does not clamp against the surah length when the count is unknown", () => {
    // Options not loaded yet: only the range order is validated.
    const result = createSetoranSchema(null).safeParse({ ...validSetoran, to_ayah: "9999" });
    expect(result.success).toBe(true);
  });

  it("rejects a surah outside 1–114", () => {
    const result = createSetoranSchema(7).safeParse({ ...validSetoran, surah_id: "115" });
    expect(result.success).toBe(false);
  });

  it("rejects a juz outside 1–30", () => {
    const result = createSetoranSchema(7).safeParse({ ...validSetoran, juz: "31" });
    expect(result.success).toBe(false);
  });
});

describe("toSetoranInput", () => {
  it("converts blank optional strings to null", () => {
    const input = toSetoranInput({ ...validSetoran, halaqah_id: "", recorded_by: "", notes: "" });

    expect(input.halaqah_id).toBeNull();
    expect(input.recorded_by).toBeNull();
    expect(input.notes).toBeNull();
  });

  it("converts numeric strings to numbers", () => {
    const input = toSetoranInput(validSetoran);

    expect(input.surah_id).toBe(1);
    expect(input.from_ayah).toBe(1);
    expect(input.to_ayah).toBe(7);
    expect(input.juz).toBe(1);
  });

  it("keeps a provided halaqah and trims notes", () => {
    const input = toSetoranInput({ ...validSetoran, notes: "  Lancar sekali  " });

    expect(input.halaqah_id).toBe("halaqah-uuid-1");
    expect(input.notes).toBe("Lancar sekali");
  });

  it("drops an unset juz", () => {
    const input = toSetoranInput({ ...validSetoran, juz: undefined });
    expect(input.juz).toBeNull();
  });
});

describe("toSetoranFormValues", () => {
  it("round-trips through toSetoranInput", () => {
    const values = toSetoranFormValues(toSetoranInput(validSetoran));

    expect(values.student_id).toBe(validSetoran.student_id);
    expect(values.surah_id).toBe(validSetoran.surah_id);
    expect(values.juz).toBe(validSetoran.juz);
    expect(values.record_date).toBe(validSetoran.record_date);
  });

  it("maps null optionals back to empty strings", () => {
    const values = toSetoranFormValues({
      ...toSetoranInput(validSetoran),
      halaqah_id: null,
      recorded_by: null,
      notes: null,
      juz: null,
    });

    expect(values.halaqah_id).toBe("");
    expect(values.recorded_by).toBe("");
    expect(values.notes).toBe("");
    expect(values.juz).toBeUndefined();
  });
});

describe("targetSchema", () => {
  it("accepts a valid target", () => {
    const result = targetSchema.safeParse({
      ...TARGET_FORM_DEFAULTS,
      target_juz: "5",
      start_date: "2026-10-01",
      due_date: "2026-12-31",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a due_date before start_date", () => {
    const result = targetSchema.safeParse({
      target_juz: "5",
      start_date: "2026-12-31",
      due_date: "2026-12-01",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("setelah tanggal mulai");
  });

  it("rejects a target_juz outside 1–30", () => {
    const result = targetSchema.safeParse({ target_juz: "0" });
    expect(result.success).toBe(false);
  });

  it("rejects a non-numeric target_juz", () => {
    const result = targetSchema.safeParse({ target_juz: "lima" });
    expect(result.success).toBe(false);
  });
});

describe("toTargetInput", () => {
  it("converts blank strings to null", () => {
    const input = toTargetInput({ ...TARGET_FORM_DEFAULTS, target_juz: "3", notes: "" });

    expect(input.target_juz).toBe(3);
    expect(input.start_date).toBeNull();
    expect(input.due_date).toBeNull();
    expect(input.notes).toBeNull();
  });

  it("keeps a provided due_date", () => {
    const input = toTargetInput({
      target_juz: "3",
      start_date: "2026-10-01",
      due_date: "2026-12-31",
    });

    expect(input.target_juz).toBe(3);
    expect(input.start_date).toBe("2026-10-01");
    expect(input.due_date).toBe("2026-12-31");
  });
});
