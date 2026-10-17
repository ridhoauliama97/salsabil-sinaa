import { describe, expect, it } from "vitest";

import type { NewsRow } from "@/features/konten/api";
import {
  NEWS_CATEGORY_OPTIONS,
  categoryLabel,
  newsSchema,
  programSchema,
  toAboutInput,
  toActivityInput,
  toAdmissionContentInput,
  toGalleryInput,
  toNewsFormValues,
  toNewsInput,
  toProgramInput,
  toSchoolContactInput,
} from "@/features/konten/schema";

describe("toNewsInput", () => {
  it("keeps a draft unpublished, clearing blank optional fields to NULL", () => {
    const input = toNewsInput({
      title: "  Info Baru  ",
      slug: " info-baru ",
      excerpt: "   ",
      body: ["", "  "],
      category: "info",
      cover_url: "",
      author: "  ",
      is_published: false,
      published_at: "2026-10-17T09:00",
    });

    expect(input).toEqual({
      slug: "info-baru",
      title: "Info Baru",
      excerpt: null,
      body: null,
      category: "info",
      cover_url: null,
      author: null,
      is_published: false,
      published_at: null,
    });
  });

  it("publishes without a date using the provided clock and keeps real paragraphs", () => {
    const now = new Date("2026-10-17T02:00:00.000Z");

    const input = toNewsInput(
      {
        title: "Terbit",
        slug: "terbit",
        excerpt: "",
        body: ["Paragraf pertama.", "  ", "Paragraf kedua."],
        category: "prestasi",
        cover_url: "",
        author: "",
        is_published: true,
        published_at: "",
      },
      now,
    );

    expect(input.published_at).toBe("2026-10-17T02:00:00.000Z");
    expect(input.body).toEqual(["Paragraf pertama.", "Paragraf kedua."]);
  });
});

describe("toActivityInput", () => {
  it("clears blank optional fields and trims the rest", () => {
    const input = toActivityInput({
      title: "Kegiatan",
      slug: "kegiatan",
      excerpt: "",
      body: [],
      category: "tahfiz",
      schedule: "  ",
      location: " Aula ",
      audience: "",
      cover_url: "",
      is_published: false,
      published_at: "",
    });

    expect(input.schedule).toBeNull();
    expect(input.location).toBe("Aula");
    expect(input.audience).toBeNull();
    expect(input.cover_url).toBeNull();
  });
});

describe("toGalleryInput", () => {
  it("converts tone and sort_order from edited strings to numbers", () => {
    const input = toGalleryInput(
      {
        title: " Foto ",
        caption: " Keterangan ",
        category: "kegiatan",
        tone: "2",
        sort_order: "4",
        is_published: true,
      },
      "website-images/foto.jpg",
    );

    expect(input).toEqual({
      title: "Foto",
      caption: "Keterangan",
      category: "kegiatan",
      image_url: "website-images/foto.jpg",
      tone: 2,
      sort_order: 4,
      is_published: true,
    });
  });
});

describe("toProgramInput", () => {
  it("uppercases the code and converts tuition and lists", () => {
    const input = toProgramInput({
      name: " Program Baru ",
      code: " prog-01 ",
      slug: "program-baru",
      summary: "",
      description: "",
      age_range: "",
      schedule: "",
      target_hafalan: "",
      method: "",
      tuition: "750000",
      tuition_note: "",
      highlights: [" Poin ", "  "],
      features: [],
      sort_order: "2",
      is_active: true,
    });

    expect(input.code).toBe("PROG-01");
    expect(input.name).toBe("Program Baru");
    expect(input.tuition).toBe(750000);
    expect(input.sort_order).toBe(2);
    expect(input.highlights).toEqual(["Poin"]);
    expect(input.features).toBeNull();
    expect(input.summary).toBeNull();
  });
});

describe("toAboutInput", () => {
  it("slugifies facility ids and falls back when nothing survives", () => {
    const input = toAboutInput({
      tagline: "  ",
      profile: ["Baris", "  "],
      history: [
        { year: " 2019 ", title: " Berdiri ", description: " Awal " },
        { year: "", title: "  ", description: "tanpa judul" },
      ],
      leadership: { name: "", role: "  ", message: "" },
      facilities: [
        { name: "Perpustakaan Al-Qur'an", description: "" },
        { name: "!!!", description: "" },
      ],
    });

    expect(input.tagline).toBeNull();
    expect(input.profile).toEqual(["Baris"]);
    expect(input.history).toEqual([{ year: "2019", title: "Berdiri", description: "Awal" }]);
    expect(input.leadership).toBeNull();
    expect(input.facilities).toEqual([
      { id: "perpustakaan-al-quran", name: "Perpustakaan Al-Qur'an", description: "" },
      { id: "fasilitas-2", name: "!!!", description: "" },
    ]);
  });

  it("writes NULL for every emptied section", () => {
    const input = toAboutInput({
      tagline: "",
      profile: [],
      history: [],
      leadership: { name: "", role: "", message: "" },
      facilities: [],
    });

    expect(input).toEqual({
      tagline: null,
      profile: null,
      history: null,
      leadership: null,
      facilities: null,
    });
  });
});

describe("toAdmissionContentInput", () => {
  it("numbers kept flow steps from 1 and drops blank rows", () => {
    const input = toAdmissionContentInput({
      academic_year: "2026/2027",
      open_until: "",
      intro: "",
      requirements: [" Foto ", ""],
      documents: [],
      flow: [
        { title: "  ", description: "dilewati" },
        { title: " Daftar ", description: " Isi formulir " },
        { title: " Tes ", description: "" },
      ],
      faq: [
        { question: " ", answer: "dilewati" },
        { question: " Berapa biayanya? ", answer: " Lihat program. " },
      ],
    });

    expect(input.flow).toEqual([
      { step: 1, title: "Daftar", description: "Isi formulir" },
      { step: 2, title: "Tes", description: "" },
    ]);
    expect(input.faq).toEqual([{ question: "Berapa biayanya?", answer: "Lihat program." }]);
    expect(input.requirements).toEqual(["Foto"]);
    expect(input.documents).toBeNull();
    expect(input.open_until).toBeNull();
  });
});

describe("toSchoolContactInput", () => {
  it("trims the filled columns and NULLs the untouched ones", () => {
    const input = toSchoolContactInput({
      address: " Jl. Contoh ",
      phone: "  ",
      email: "",
      website: " https://contoh.sch.id ",
      whatsapp_url: "",
      map_embed_url: "",
    });

    expect(input).toEqual({
      address: "Jl. Contoh",
      phone: null,
      email: null,
      website: "https://contoh.sch.id",
      whatsapp_url: null,
      map_embed_url: null,
    });
  });
});

describe("row to form values", () => {
  it("falls back to info for an unknown news category and keeps the timestamp", () => {
    const row: NewsRow = {
      id: "n1",
      slug: "berita",
      title: "Berita",
      excerpt: null,
      body: null,
      category: "aneh",
      cover_url: null,
      author: null,
      is_published: true,
      published_at: "2026-10-17T02:30:00.000Z",
      created_at: "2026-10-17T01:00:00.000Z",
    };

    const values = toNewsFormValues(row);

    expect(values.category).toBe("info");
    expect(values.excerpt).toBe("");
    expect(values.published_at).toBeTruthy();
    expect(new Date(values.published_at ?? "").getTime()).toBe(
      Date.parse("2026-10-17T02:30:00.000Z"),
    );
  });
});

describe("categoryLabel", () => {
  it("renders a dash for an empty value and the raw value when unknown", () => {
    expect(categoryLabel(NEWS_CATEGORY_OPTIONS, null)).toBe("—");
    expect(categoryLabel(NEWS_CATEGORY_OPTIONS, "prestasi")).toBe("Prestasi");
    expect(categoryLabel(NEWS_CATEGORY_OPTIONS, "lain")).toBe("lain");
  });
});

describe("schema validation", () => {
  const baseNews = { title: "Judul Berita", body: [], category: "info", is_published: false };

  it("accepts a minimal news form", () => {
    expect(newsSchema.safeParse({ ...baseNews, slug: "judul-berita" }).success).toBe(true);
  });

  it("rejects slugs with uppercase or underscores", () => {
    expect(newsSchema.safeParse({ ...baseNews, slug: "Judul Berita" }).success).toBe(false);
    expect(newsSchema.safeParse({ ...baseNews, slug: "judul_berita" }).success).toBe(false);
  });

  it("rejects an unknown news category", () => {
    expect(
      newsSchema.safeParse({ ...baseNews, slug: "judul-berita", category: "lain" }).success,
    ).toBe(false);
  });

  const baseProgram = {
    name: "Program Baru",
    code: "PROG-01",
    slug: "program-baru",
    tuition: "750000",
    highlights: [],
    features: [],
    sort_order: "2",
    is_active: true,
  };

  it("accepts a minimal program form but rejects a spaced code or non-numeric tuition", () => {
    expect(programSchema.safeParse(baseProgram).success).toBe(true);
    expect(programSchema.safeParse({ ...baseProgram, code: "PROG 01" }).success).toBe(false);
    expect(programSchema.safeParse({ ...baseProgram, tuition: "750rb" }).success).toBe(false);
  });
});
