import { describe, expect, it } from "vitest";

import { toUserProfileInput } from "@/features/pengguna/schema";

describe("user profile input", () => {
  it("trims the name and turns a blank phone into NULL", () => {
    expect(
      toUserProfileInput({
        full_name: "  Ustadz Ahmad  ",
        phone: "   ",
        roles: [],
        is_active: true,
      }),
    ).toEqual({ full_name: "Ustadz Ahmad", phone: null });
  });

  it("keeps a filled phone", () => {
    expect(
      toUserProfileInput({ full_name: "Ustadzah", phone: "0812-345", roles: [], is_active: true }),
    ).toEqual({ full_name: "Ustadzah", phone: "0812-345" });
  });
});
