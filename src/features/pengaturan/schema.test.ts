import { describe, expect, it } from "vitest";

import {
  schoolIdentitySchema,
  toSchoolIdentityFormValues,
  toSchoolIdentityInput,
} from "@/features/pengaturan/schema";

describe("schoolIdentitySchema", () => {
  it("accepts a name-only form", () => {
    expect(
      schoolIdentitySchema.safeParse({ name: "Rumah Tahfiz Qur'an Salsabil Sinaa" }).success,
    ).toBe(true);
  });

  it("rejects a bank account number with letters", () => {
    expect(
      schoolIdentitySchema.safeParse({ name: "Rumah Tahfiz", bank_account_number: "12AB" }).success,
    ).toBe(false);
  });

  it("accepts a bank account number with spaces, dots and dashes", () => {
    expect(
      schoolIdentitySchema.safeParse({ name: "Rumah Tahfiz", bank_account_number: "123 456.789-0" })
        .success,
    ).toBe(true);
  });
});

describe("toSchoolIdentityInput", () => {
  it("trims filled values and NULLs the blank ones", () => {
    const input = toSchoolIdentityInput({
      name: " Rumah Tahfiz Qur'an Salsabil Sinaa ",
      short_name: "  ",
      tagline: " Mendidik Generasi Muda Islam ",
      bank_name: "",
      bank_account_number: " 1234567890 ",
      bank_account_name: undefined,
    });

    expect(input).toEqual({
      name: "Rumah Tahfiz Qur'an Salsabil Sinaa",
      short_name: null,
      tagline: "Mendidik Generasi Muda Islam",
      bank_name: null,
      bank_account_number: "1234567890",
      bank_account_name: null,
    });
  });
});

describe("toSchoolIdentityFormValues", () => {
  it("edits NULL columns as empty inputs", () => {
    expect(
      toSchoolIdentityFormValues({
        name: "Rumah Tahfiz Qur'an Salsabil Sinaa",
        short_name: null,
        tagline: null,
        bank_name: null,
        bank_account_number: null,
        bank_account_name: null,
      }),
    ).toEqual({
      name: "Rumah Tahfiz Qur'an Salsabil Sinaa",
      short_name: "",
      tagline: "",
      bank_name: "",
      bank_account_number: "",
      bank_account_name: "",
    });
  });
});
