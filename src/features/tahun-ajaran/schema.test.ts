import { describe, expect, it } from "vitest";

import {
  academicYearSchema,
  toAcademicYearInput,
  type AcademicYearFormValues,
} from "@/features/tahun-ajaran/schema";

describe("academicYearSchema", () => {
  it("accepts a year whose end date is after its start", () => {
    const result = academicYearSchema.safeParse({
      name: "2026/2027",
      start_date: "2026-07-01",
      end_date: "2027-06-30",
    });

    expect(result.success).toBe(true);
  });

  it("rejects an end date on or before the start date, pointing at end_date", () => {
    const result = academicYearSchema.safeParse({
      name: "2026/2027",
      start_date: "2026-07-01",
      end_date: "2026-07-01",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["end_date"]);
      expect(result.error.issues[0]?.message).toBe("Tanggal selesai harus setelah tanggal mulai.");
    }
  });

  it("rejects a malformed date", () => {
    expect(
      academicYearSchema.safeParse({
        name: "2026/2027",
        start_date: "1 Juli 2026",
        end_date: "2027-06-30",
      }).success,
    ).toBe(false);
  });
});

describe("toAcademicYearInput", () => {
  it("trims the name and passes the dates through", () => {
    const values: AcademicYearFormValues = {
      name: "  2026/2027  ",
      start_date: "2026-07-01",
      end_date: "2027-06-30",
    };

    expect(toAcademicYearInput(values)).toEqual({
      name: "2026/2027",
      start_date: "2026-07-01",
      end_date: "2027-06-30",
    });
  });
});
