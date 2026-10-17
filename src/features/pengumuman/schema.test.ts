import { describe, expect, it } from "vitest";

import { toAnnouncementInput } from "@/features/pengumuman/schema";

describe("announcement form conversion", () => {
  it("publishes without a date using the provided clock", () => {
    const now = new Date("2026-10-17T02:00:00.000Z");

    const input = toAnnouncementInput(
      {
        title: " Pengumuman ",
        body: "  Isi singkat.  ",
        target_roles: ["wali_santri"],
        target_units: [],
        is_published: true,
        published_at: "",
      },
      now,
    );

    expect(input).toEqual({
      title: "Pengumuman",
      body: "Isi singkat.",
      target_roles: ["wali_santri"],
      target_units: [],
      is_published: true,
      published_at: "2026-10-17T02:00:00.000Z",
    });
  });

  it("clears the timestamp and blank body for drafts", () => {
    const input = toAnnouncementInput({
      title: "Draf",
      body: "   ",
      target_roles: [],
      target_units: [],
      is_published: false,
      published_at: "2026-10-17T09:00",
    });

    expect(input.body).toBeNull();
    expect(input.published_at).toBeNull();
  });

  it("converts a datetime-local value through the viewer's timezone", () => {
    const local = "2026-10-17T09:30";
    const expected = new Date(local).toISOString();

    const input = toAnnouncementInput({
      title: "Terbit terjadwal",
      target_roles: [],
      target_units: [],
      is_published: true,
      published_at: local,
    });

    expect(input.published_at).toBe(expected);
  });
});
