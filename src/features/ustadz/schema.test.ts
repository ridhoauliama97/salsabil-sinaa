import { describe, expect, it } from "vitest";

import { TEACHER_FORM_DEFAULTS, teacherSchema, toTeacherInput } from "@/features/ustadz/schema";

describe("teacherSchema", () => {
  it("accepts a minimal valid entry", () => {
    const result = teacherSchema.safeParse({
      ...TEACHER_FORM_DEFAULTS,
      full_name: "Ust. Ahmad Dahlan",
    });
    expect(result.success).toBe(true);
  });

  it("requires a full name of at least three characters", () => {
    const result = teacherSchema.safeParse(TEACHER_FORM_DEFAULTS);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("Nama minimal");
  });

  it("rejects an unknown gender", () => {
    const result = teacherSchema.safeParse({
      ...TEACHER_FORM_DEFAULTS,
      full_name: "Ust. Ahmad Dahlan",
      gender: "X",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a phone number with letters", () => {
    const result = teacherSchema.safeParse({
      ...TEACHER_FORM_DEFAULTS,
      full_name: "Ust. Ahmad Dahlan",
      phone: "0812abc3456",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("Nomor telepon");
  });

  it("accepts a phone number with allowed separators", () => {
    const result = teacherSchema.safeParse({
      ...TEACHER_FORM_DEFAULTS,
      full_name: "Ust. Ahmad Dahlan",
      phone: "+62 812 3456 7890",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an overlong expertise list", () => {
    const result = teacherSchema.safeParse({
      ...TEACHER_FORM_DEFAULTS,
      full_name: "Ust. Ahmad Dahlan",
      expertise: "x".repeat(201),
    });
    expect(result.success).toBe(false);
  });
});

describe("toTeacherInput", () => {
  it("converts blank optional strings to null", () => {
    const input = toTeacherInput({
      ...TEACHER_FORM_DEFAULTS,
      full_name: "Ust. Ahmad Dahlan",
    });

    expect(input.full_name).toBe("Ust. Ahmad Dahlan");
    expect(input.phone).toBeNull();
    expect(input.title).toBeNull();
    expect(input.bio).toBeNull();
  });

  it("splits expertise into a trimmed array and drops empties", () => {
    const input = toTeacherInput({
      ...TEACHER_FORM_DEFAULTS,
      full_name: "Ust. Ahmad Dahlan",
      expertise: " Tahfiz , Iqra ,  , Fiqih ",
    });

    expect(input.expertise).toEqual(["Tahfiz", "Iqra", "Fiqih"]);
  });

  it("stores an empty expertise list when the field is blank", () => {
    const input = toTeacherInput({
      ...TEACHER_FORM_DEFAULTS,
      full_name: "Ust. Ahmad Dahlan",
      expertise: "",
    });

    expect(input.expertise).toEqual([]);
  });

  it("keeps the active flag as given", () => {
    const input = toTeacherInput({
      ...TEACHER_FORM_DEFAULTS,
      full_name: "Ust. Ahmad Dahlan",
      is_active: false,
    });

    expect(input.is_active).toBe(false);
  });
});
