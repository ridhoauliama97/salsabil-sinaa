import { describe, expect, it } from "vitest";

import { publishStamp, toDateTimeLocal } from "@/lib/form";

describe("toDateTimeLocal", () => {
  it("round-trips an ISO timestamp into a datetime-local value", () => {
    const local = toDateTimeLocal("2026-10-17T02:30:00.000Z");

    expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  it("returns an empty string for missing or invalid dates", () => {
    expect(toDateTimeLocal(null)).toBe("");
    expect(toDateTimeLocal(undefined)).toBe("");
    expect(toDateTimeLocal("not-a-date")).toBe("");
  });
});

describe("publishStamp", () => {
  const now = new Date("2026-10-17T02:00:00.000Z");

  it("never stamps a draft", () => {
    expect(publishStamp(false, "2026-10-17T09:00", now)).toBeNull();
  });

  it("uses the provided local date when publishing", () => {
    const local = "2026-10-17T09:30";
    expect(publishStamp(true, local, now)).toBe(new Date(local).toISOString());
  });

  it("falls back to the provided clock when no date was chosen", () => {
    expect(publishStamp(true, "", now)).toBe("2026-10-17T02:00:00.000Z");
  });
});
