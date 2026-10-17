import { describe, expect, it } from "vitest";

import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it("lowercases and dashes a plain title", () => {
    expect(slugify("Info Seragam Baru")).toBe("info-seragam-baru");
  });

  it("drops apostrophes instead of dashing them", () => {
    expect(slugify("Rumah Tahfiz Qur'an")).toBe("rumah-tahfiz-quran");
    expect(slugify("Qur\u2019an")).toBe("quran");
  });

  it("strips diacritics", () => {
    expect(slugify("Santri Tashīh")).toBe("santri-tashih");
  });

  it("collapses runs of separators and trims the edges", () => {
    expect(slugify("  Juara -- Kota!! ")).toBe("juara-kota");
  });

  it("caps the length at 80 characters without a trailing dash", () => {
    const slug = slugify("a".repeat(60) + " " + "b".repeat(60));
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith("-")).toBe(false);
  });

  it("returns an empty string when nothing survives", () => {
    expect(slugify("!!!")).toBe("");
  });
});
