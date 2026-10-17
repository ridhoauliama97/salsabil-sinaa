import { describe, expect, it } from "vitest";

import {
  CONVERSION_FORM_DEFAULTS,
  conversionSchema,
  toConvertAdmissionInput,
} from "@/features/ppdb/schema";

describe("conversionSchema", () => {
  it("accepts a complete valid entry", () => {
    const result = conversionSchema.safeParse({
      nis: "022",
      classId: "class-uuid-1",
      academicYearId: "year-uuid-1",
      relation: "Ayah",
    });
    expect(result.success).toBe(true);
  });

  it("requires NIS, kelas and tahun ajaran", () => {
    const result = conversionSchema.safeParse(CONVERSION_FORM_DEFAULTS);
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((issue) => issue.path[0]);
    expect(paths).toContain("nis");
    expect(paths).toContain("classId");
    expect(paths).toContain("academicYearId");
  });

  it("rejects an unknown guardian relation", () => {
    const result = conversionSchema.safeParse({
      nis: "022",
      classId: "class-uuid-1",
      academicYearId: "year-uuid-1",
      relation: "Kakek",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a NIS with spaces or symbols", () => {
    const result = conversionSchema.safeParse({
      nis: "02 2/1",
      classId: "class-uuid-1",
      academicYearId: "year-uuid-1",
      relation: "Ibu",
    });
    expect(result.success).toBe(false);
  });
});

describe("toConvertAdmissionInput", () => {
  it("trims the NIS and carries the admission id", () => {
    const input = toConvertAdmissionInput(
      { nis: " 022 ", classId: "class-uuid-1", academicYearId: "year-uuid-1", relation: "Wali" },
      "admission-uuid-1",
    );

    expect(input).toEqual({
      admissionId: "admission-uuid-1",
      nis: "022",
      classId: "class-uuid-1",
      academicYearId: "year-uuid-1",
      relation: "Wali",
    });
  });
});
