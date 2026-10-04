import { describe, expect, it } from "vitest";

import { STUDENT_FORM_DEFAULTS, studentSchema, toStudentInput } from "@/features/santri/schema";

describe("studentSchema", () => {
  it("accepts a minimal valid entry", () => {
    const result = studentSchema.safeParse({
      ...STUDENT_FORM_DEFAULTS,
      nis: "NIS001",
      full_name: "Ahmad Fauzan",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a short NIS", () => {
    const result = studentSchema.safeParse({ ...STUDENT_FORM_DEFAULTS, nis: "AB" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("minimal 3 karakter");
  });

  it("rejects NIS with illegal characters", () => {
    const result = studentSchema.safeParse({
      ...STUDENT_FORM_DEFAULTS,
      nis: "NIS/01",
      full_name: "Ahmad Fauzan",
    });
    expect(result.success).toBe(false);
  });

  it("requires a full name of at least three characters", () => {
    const result = studentSchema.safeParse({ ...STUDENT_FORM_DEFAULTS, nis: "NIS001" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("Nama minimal");
  });

  it("rejects a malformed birth date", () => {
    const result = studentSchema.safeParse({
      ...STUDENT_FORM_DEFAULTS,
      nis: "NIS001",
      full_name: "Ahmad Fauzan",
      birth_date: "01-02-2020",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown status", () => {
    const result = studentSchema.safeParse({
      ...STUDENT_FORM_DEFAULTS,
      nis: "NIS001",
      full_name: "Ahmad Fauzan",
      status: "pindah",
    });
    expect(result.success).toBe(false);
  });
});

describe("toStudentInput", () => {
  it("converts blank optional strings to null", () => {
    const input = toStudentInput({
      ...STUDENT_FORM_DEFAULTS,
      nis: "NIS001",
      full_name: "Ahmad Fauzan",
    });

    expect(input.nis).toBe("NIS001");
    expect(input.nickname).toBeNull();
    expect(input.class_id).toBeNull();
    expect(input.academic_year_id).toBeNull();
    expect(input.address).toBeNull();
  });

  it("trims whitespace around real values", () => {
    const input = toStudentInput({
      ...STUDENT_FORM_DEFAULTS,
      nis: "  NIS002 ",
      full_name: "  Siti Nur Halimah  ",
      nickname: "  Siti  ",
    });

    expect(input.nis).toBe("NIS002");
    expect(input.full_name).toBe("Siti Nur Halimah");
    expect(input.nickname).toBe("Siti");
  });

  it("keeps an explicitly provided class", () => {
    const input = toStudentInput({
      ...STUDENT_FORM_DEFAULTS,
      nis: "NIS003",
      full_name: "Abdullah Faqih",
      class_id: "class-uuid-1",
    });

    expect(input.class_id).toBe("class-uuid-1");
  });
});
