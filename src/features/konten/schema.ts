import { z } from "zod";

import type {
  AboutContentInput,
  AboutContentRow,
  ActivityInput,
  ActivityRow,
  AdmissionContentInput,
  AdmissionContentRow,
  GalleryInput,
  GalleryRow,
  NewsInput,
  NewsRow,
  ProgramInput,
  ProgramRow,
  SchoolContactInput,
  SchoolContactRow,
  TestimonialInput,
  TestimonialRow,
  VisionContentInput,
  VisionContentRow,
} from "@/features/konten/api";
import { publishStamp, toDateTimeLocal } from "@/lib/form";
import { slugify } from "@/lib/slug";
import { ACTIVITY_CATEGORY_LABELS, type ActivityCategory } from "@/types/common";

/**
 * Validation + conversion for every Konten Website form (SPEC §5.14).
 *
 * Two conventions run through the file:
 *
 * 1. `text[]` columns are edited as one item per line (`ListTextarea`) and
 *    jsonb lists as repeatable rows (`ObjectRows`). Blank items are dropped on
 *    save, so an emptied editor writes NULL instead of `{"", ""}`.
 * 2. `published_at` is a `datetime-local` string in the viewer's timezone and
 *    is converted once through `publishStamp` — publishing without a date
 *    stamps now, a draft keeps NULL.
 */

// ---------------------------------------------------------------------------
// Options shared by filter bars and forms
// ---------------------------------------------------------------------------

export const NEWS_CATEGORY_OPTIONS = [
  { value: "pengumuman", label: "Pengumuman" },
  { value: "kegiatan", label: "Kegiatan" },
  { value: "prestasi", label: "Prestasi" },
  { value: "info", label: "Info" },
] as const;

export const GALLERY_CATEGORY_OPTIONS = [
  { value: "kegiatan", label: "Kegiatan" },
  { value: "fasilitas", label: "Fasilitas" },
  { value: "prestasi", label: "Prestasi" },
  { value: "program", label: "Program" },
] as const;

export const ACTIVITY_CATEGORY_OPTIONS = (
  Object.keys(ACTIVITY_CATEGORY_LABELS) as ActivityCategory[]
).map((value) => ({ value, label: ACTIVITY_CATEGORY_LABELS[value] }));

/** `tone` shifts the photo's saturation in the public masonry (galeri.tsx). */
export const GALLERY_TONE_OPTIONS = [
  { value: "0", label: "Normal" },
  { value: "1", label: "Sedikit redup" },
  { value: "2", label: "Sedikit cerah" },
  { value: "3", label: "Cerah" },
] as const;

export function categoryLabel(
  options: ReadonlyArray<{ value: string; label: string }>,
  value: string | null | undefined,
): string {
  if (!value) return "—";
  return options.find((option) => option.value === value)?.label ?? value;
}

// ---------------------------------------------------------------------------
// Shared converters
// ---------------------------------------------------------------------------

/** Empty/whitespace text → NULL, otherwise trimmed. */
function nullable(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

/** A `text[]` column from one-item-per-line editing; an empty list → NULL. */
function cleanList(items: string[] | undefined): string[] | null {
  const cleaned = (items ?? []).map((item) => item.trim()).filter((item) => item !== "");
  return cleaned.length > 0 ? cleaned : null;
}

/** Digits-only field, edited as a string (see AGENTS.md on number inputs). */
const countField = z
  .string()
  .trim()
  .regex(/^\d+$/, "Isi dengan angka.")
  .max(4, "Maksimal 4 digit.");

const slugField = z
  .string()
  .trim()
  .min(3, "Slug minimal 3 karakter.")
  .max(80, "Slug maksimal 80 karakter.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan tanda hubung.");

const titleField = z
  .string()
  .trim()
  .min(3, "Judul minimal 3 karakter.")
  .max(150, "Judul maksimal 150 karakter.");

// ---------------------------------------------------------------------------
// Berita (news)
// ---------------------------------------------------------------------------

export const newsSchema = z.object({
  title: titleField,
  slug: slugField,
  excerpt: z.string().trim().max(300, "Ringkasan maksimal 300 karakter.").optional(),
  body: z.array(z.string()).max(40, "Maksimal 40 paragraf."),
  category: z.enum(["pengumuman", "kegiatan", "prestasi", "info"], {
    message: "Pilih kategori.",
  }),
  cover_url: z.string().trim().max(500, "Tautan gambar maksimal 500 karakter.").optional(),
  author: z.string().trim().max(80, "Penulis maksimal 80 karakter.").optional(),
  is_published: z.boolean(),
  published_at: z.string().optional(),
});

export type NewsFormValues = z.infer<typeof newsSchema>;

export const NEWS_DEFAULTS: NewsFormValues = {
  title: "",
  slug: "",
  excerpt: "",
  body: [],
  category: "info",
  cover_url: "",
  author: "",
  is_published: false,
  published_at: "",
};

function newsCategoryOf(value: string | null): NewsFormValues["category"] {
  const match = NEWS_CATEGORY_OPTIONS.find((option) => option.value === value);
  return match ? match.value : "info";
}

export function toNewsFormValues(row: NewsRow): NewsFormValues {
  return {
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt ?? "",
    body: row.body ?? [],
    category: newsCategoryOf(row.category),
    cover_url: row.cover_url ?? "",
    author: row.author ?? "",
    is_published: row.is_published,
    published_at: toDateTimeLocal(row.published_at),
  };
}

export function toNewsInput(values: NewsFormValues, now: Date = new Date()): NewsInput {
  return {
    slug: values.slug.trim(),
    title: values.title.trim(),
    excerpt: nullable(values.excerpt),
    body: cleanList(values.body),
    category: values.category,
    cover_url: nullable(values.cover_url),
    author: nullable(values.author),
    is_published: values.is_published,
    published_at: publishStamp(values.is_published, values.published_at, now),
  };
}

// ---------------------------------------------------------------------------
// Kegiatan (activities)
// ---------------------------------------------------------------------------

export const activitySchema = z.object({
  title: titleField,
  slug: slugField,
  excerpt: z.string().trim().max(300, "Ringkasan maksimal 300 karakter.").optional(),
  body: z.array(z.string()).max(40, "Maksimal 40 paragraf."),
  category: z.enum(["tahfiz", "ibadah", "pembelajaran", "event"], {
    message: "Pilih kategori.",
  }),
  schedule: z.string().trim().max(200, "Jadwal maksimal 200 karakter.").optional(),
  location: z.string().trim().max(150, "Lokasi maksimal 150 karakter.").optional(),
  audience: z.string().trim().max(100, "Peserta maksimal 100 karakter.").optional(),
  cover_url: z.string().trim().max(500, "Tautan gambar maksimal 500 karakter.").optional(),
  is_published: z.boolean(),
  published_at: z.string().optional(),
});

export type ActivityFormValues = z.infer<typeof activitySchema>;

export const ACTIVITY_DEFAULTS: ActivityFormValues = {
  title: "",
  slug: "",
  excerpt: "",
  body: [],
  category: "tahfiz",
  schedule: "",
  location: "",
  audience: "",
  cover_url: "",
  is_published: false,
  published_at: "",
};

function activityCategoryOf(value: string | null): ActivityCategory {
  const categories = Object.keys(ACTIVITY_CATEGORY_LABELS) as ActivityCategory[];
  return categories.includes(value as ActivityCategory) ? (value as ActivityCategory) : "tahfiz";
}

export function toActivityFormValues(row: ActivityRow): ActivityFormValues {
  return {
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt ?? "",
    body: row.body ?? [],
    category: activityCategoryOf(row.category),
    schedule: row.schedule ?? "",
    location: row.location ?? "",
    audience: row.audience ?? "",
    cover_url: row.cover_url ?? "",
    is_published: row.is_published,
    published_at: toDateTimeLocal(row.published_at),
  };
}

export function toActivityInput(values: ActivityFormValues, now: Date = new Date()): ActivityInput {
  return {
    slug: values.slug.trim(),
    title: values.title.trim(),
    excerpt: nullable(values.excerpt),
    body: cleanList(values.body),
    category: values.category,
    schedule: nullable(values.schedule),
    location: nullable(values.location),
    audience: nullable(values.audience),
    cover_url: nullable(values.cover_url),
    is_published: values.is_published,
    published_at: publishStamp(values.is_published, values.published_at, now),
  };
}

// ---------------------------------------------------------------------------
// Galeri (gallery)
// ---------------------------------------------------------------------------

export const gallerySchema = z.object({
  title: titleField,
  caption: z.string().trim().max(300, "Keterangan maksimal 300 karakter.").optional(),
  category: z.enum(["kegiatan", "fasilitas", "prestasi", "program"], {
    message: "Pilih kategori.",
  }),
  tone: z.enum(["0", "1", "2", "3"]),
  sort_order: countField,
  is_published: z.boolean(),
});

export type GalleryFormValues = z.infer<typeof gallerySchema>;

export const GALLERY_DEFAULTS: GalleryFormValues = {
  title: "",
  caption: "",
  category: "kegiatan",
  tone: "0",
  sort_order: "0",
  is_published: true,
};

function galleryCategoryOf(value: string | null): GalleryFormValues["category"] {
  const match = GALLERY_CATEGORY_OPTIONS.find((option) => option.value === value);
  return match ? match.value : "kegiatan";
}

function galleryToneOf(value: number): GalleryFormValues["tone"] {
  const asString = String(value);
  return (
    GALLERY_TONE_OPTIONS.some((option) => option.value === asString) ? asString : "0"
  ) as GalleryFormValues["tone"];
}

export function toGalleryFormValues(row: GalleryRow): GalleryFormValues {
  return {
    title: row.title,
    caption: row.caption ?? "",
    category: galleryCategoryOf(row.category),
    tone: galleryToneOf(row.tone),
    sort_order: String(row.sort_order),
    is_published: row.is_published,
  };
}

/** The picture itself is uploaded first; `image_url` arrives resolved. */
export function toGalleryInput(values: GalleryFormValues, imageUrl: string): GalleryInput {
  return {
    title: values.title.trim(),
    caption: nullable(values.caption),
    category: values.category,
    image_url: imageUrl,
    tone: Number(values.tone),
    sort_order: Number(values.sort_order),
    is_published: values.is_published,
  };
}

// ---------------------------------------------------------------------------
// Testimoni (testimonials)
// ---------------------------------------------------------------------------

export const testimonialSchema = z.object({
  highlight: z
    .string()
    .trim()
    .min(3, "Highlight minimal 3 karakter.")
    .max(240, "Highlight maksimal 240 karakter."),
  name: z
    .string()
    .trim()
    .min(3, "Nama minimal 3 karakter.")
    .max(120, "Nama maksimal 120 karakter."),
  relation: z.string().trim().max(60, "Hubungan maksimal 60 karakter.").optional(),
  child_name: z.string().trim().max(120, "Nama anak maksimal 120 karakter.").optional(),
  program: z.string().trim().max(60, "Program maksimal 60 karakter.").optional(),
  sort_order: countField,
  is_published: z.boolean(),
});

export type TestimonialFormValues = z.infer<typeof testimonialSchema>;

export const TESTIMONIAL_DEFAULTS: TestimonialFormValues = {
  highlight: "",
  name: "",
  relation: "Wali Santri",
  child_name: "",
  program: "",
  sort_order: "0",
  is_published: true,
};

export function toTestimonialFormValues(row: TestimonialRow): TestimonialFormValues {
  return {
    highlight: row.highlight,
    name: row.name,
    relation: row.relation ?? "",
    child_name: row.child_name ?? "",
    program: row.program ?? "",
    sort_order: String(row.sort_order),
    is_published: row.is_published,
  };
}

export function toTestimonialInput(values: TestimonialFormValues): TestimonialInput {
  return {
    highlight: values.highlight.trim(),
    name: values.name.trim(),
    relation: nullable(values.relation),
    child_name: nullable(values.child_name),
    program: nullable(values.program),
    sort_order: Number(values.sort_order),
    is_published: values.is_published,
  };
}

// ---------------------------------------------------------------------------
// Program (programs)
// ---------------------------------------------------------------------------

export const programSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama minimal 3 karakter.")
    .max(120, "Nama maksimal 120 karakter."),
  code: z
    .string()
    .trim()
    .min(2, "Kode minimal 2 karakter.")
    .max(20, "Kode maksimal 20 karakter.")
    .regex(/^[A-Za-z0-9-]+$/, "Kode hanya huruf, angka, dan tanda hubung."),
  slug: slugField,
  summary: z.string().trim().max(300, "Ringkasan maksimal 300 karakter.").optional(),
  description: z.string().trim().max(1200, "Deskripsi maksimal 1200 karakter.").optional(),
  age_range: z.string().trim().max(60, "Rentang usia maksimal 60 karakter.").optional(),
  schedule: z.string().trim().max(200, "Jadwal maksimal 200 karakter.").optional(),
  target_hafalan: z.string().trim().max(200, "Target hafalan maksimal 200 karakter.").optional(),
  method: z.string().trim().max(200, "Metode maksimal 200 karakter.").optional(),
  tuition: z.string().trim().regex(/^\d+$/, "Biaya hanya angka.").max(9, "Biaya maksimal 9 digit."),
  tuition_note: z.string().trim().max(200, "Catatan biaya maksimal 200 karakter.").optional(),
  highlights: z.array(z.string()).max(12, "Maksimal 12 poin."),
  features: z.array(z.string()).max(12, "Maksimal 12 poin."),
  sort_order: countField,
  is_active: z.boolean(),
});

export type ProgramFormValues = z.infer<typeof programSchema>;

export const PROGRAM_DEFAULTS: ProgramFormValues = {
  name: "",
  code: "",
  slug: "",
  summary: "",
  description: "",
  age_range: "",
  schedule: "",
  target_hafalan: "",
  method: "",
  tuition: "0",
  tuition_note: "",
  highlights: [],
  features: [],
  sort_order: "0",
  is_active: true,
};

export function toProgramFormValues(row: ProgramRow): ProgramFormValues {
  return {
    name: row.name,
    code: row.code,
    slug: row.slug,
    summary: row.summary ?? "",
    description: row.description ?? "",
    age_range: row.age_range ?? "",
    schedule: row.schedule ?? "",
    target_hafalan: row.target_hafalan ?? "",
    method: row.method ?? "",
    tuition: String(row.tuition),
    tuition_note: row.tuition_note ?? "",
    highlights: row.highlights ?? [],
    features: row.features ?? [],
    sort_order: String(row.sort_order),
    is_active: row.is_active,
  };
}

export function toProgramInput(values: ProgramFormValues): ProgramInput {
  return {
    slug: values.slug.trim(),
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    summary: nullable(values.summary),
    description: nullable(values.description),
    age_range: nullable(values.age_range),
    schedule: nullable(values.schedule),
    target_hafalan: nullable(values.target_hafalan),
    method: nullable(values.method),
    tuition: Number(values.tuition),
    tuition_note: nullable(values.tuition_note),
    highlights: cleanList(values.highlights),
    features: cleanList(values.features),
    sort_order: Number(values.sort_order),
    is_active: values.is_active,
  };
}

// ---------------------------------------------------------------------------
// Tentang (about_content)
// ---------------------------------------------------------------------------

const historyRowSchema = z.object({
  year: z.string().trim().max(10, "Tahun maksimal 10 karakter."),
  title: z.string().trim().max(150, "Judul maksimal 150 karakter."),
  description: z.string().trim().max(300, "Keterangan maksimal 300 karakter."),
});

const facilityRowSchema = z.object({
  name: z.string().trim().max(120, "Nama maksimal 120 karakter."),
  description: z.string().trim().max(300, "Keterangan maksimal 300 karakter."),
});

export const aboutSchema = z.object({
  tagline: z.string().trim().max(200, "Tagline maksimal 200 karakter.").optional(),
  profile: z.array(z.string()).max(20, "Maksimal 20 baris."),
  history: z.array(historyRowSchema).max(20, "Maksimal 20 baris."),
  leadership: z.object({
    name: z.string().trim().max(120, "Nama maksimal 120 karakter."),
    role: z.string().trim().max(100, "Jabatan maksimal 100 karakter."),
    message: z.string().trim().max(600, "Sambutan maksimal 600 karakter."),
  }),
  facilities: z.array(facilityRowSchema).max(24, "Maksimal 24 baris."),
});

export type AboutFormValues = z.infer<typeof aboutSchema>;

export const ABOUT_DEFAULTS: AboutFormValues = {
  tagline: "",
  profile: [],
  history: [],
  leadership: { name: "", role: "", message: "" },
  facilities: [],
};

export function toAboutFormValues(row: AboutContentRow | null): AboutFormValues {
  if (!row) return ABOUT_DEFAULTS;
  return {
    tagline: row.tagline ?? "",
    profile: row.profile ?? [],
    history: (row.history ?? []).map((item) => ({
      year: item.year ?? "",
      title: item.title ?? "",
      description: item.description ?? "",
    })),
    leadership: {
      name: row.leadership?.name ?? "",
      role: row.leadership?.role ?? "",
      message: row.leadership?.message ?? "",
    },
    facilities: (row.facilities ?? []).map((item) => ({
      name: item.name ?? "",
      description: item.description ?? "",
    })),
  };
}

export function toAboutInput(values: AboutFormValues): AboutContentInput {
  const history = values.history
    .filter((item) => item.title.trim() !== "")
    .map((item) => ({
      year: item.year.trim(),
      title: item.title.trim(),
      description: item.description.trim(),
    }));

  // `id` keys the public list; regenerating it from the name keeps ids unique
  // and stable across saves without asking the admin for one.
  const facilities = values.facilities
    .filter((item) => item.name.trim() !== "")
    .map((item, index) => ({
      id: slugify(item.name) || `fasilitas-${index + 1}`,
      name: item.name.trim(),
      description: item.description.trim(),
    }));

  const leadership = values.leadership;
  const hasLeadership =
    leadership.name.trim() !== "" ||
    leadership.role.trim() !== "" ||
    leadership.message.trim() !== "";

  return {
    tagline: nullable(values.tagline),
    profile: cleanList(values.profile),
    history: history.length > 0 ? history : null,
    leadership: hasLeadership
      ? {
          name: leadership.name.trim(),
          role: leadership.role.trim(),
          message: leadership.message.trim(),
        }
      : null,
    facilities: facilities.length > 0 ? facilities : null,
  };
}

// ---------------------------------------------------------------------------
// Visi & Misi (vision_content)
// ---------------------------------------------------------------------------

const valueRowSchema = z.object({
  title: z.string().trim().max(100, "Judul maksimal 100 karakter."),
  description: z.string().trim().max(300, "Keterangan maksimal 300 karakter."),
});

export const visionSchema = z.object({
  vision: z.string().trim().max(500, "Visi maksimal 500 karakter.").optional(),
  mission: z.array(z.string()).max(20, "Maksimal 20 baris."),
  objectives: z.array(z.string()).max(20, "Maksimal 20 baris."),
  values: z.array(valueRowSchema).max(20, "Maksimal 20 baris."),
});

export type VisionFormValues = z.infer<typeof visionSchema>;

export const VISION_DEFAULTS: VisionFormValues = {
  vision: "",
  mission: [],
  objectives: [],
  values: [],
};

export function toVisionFormValues(row: VisionContentRow | null): VisionFormValues {
  if (!row) return VISION_DEFAULTS;
  return {
    vision: row.vision ?? "",
    mission: row.mission ?? [],
    objectives: row.objectives ?? [],
    values: (row.values ?? []).map((item) => ({
      title: item.title ?? "",
      description: item.description ?? "",
    })),
  };
}

export function toVisionInput(values: VisionFormValues): VisionContentInput {
  const list = values.values
    .filter((item) => item.title.trim() !== "")
    .map((item) => ({ title: item.title.trim(), description: item.description.trim() }));

  return {
    vision: nullable(values.vision),
    mission: cleanList(values.mission),
    objectives: cleanList(values.objectives),
    values: list.length > 0 ? list : null,
  };
}

// ---------------------------------------------------------------------------
// PPDB (admission_content)
// ---------------------------------------------------------------------------

const flowRowSchema = z.object({
  title: z.string().trim().max(150, "Judul maksimal 150 karakter."),
  description: z.string().trim().max(300, "Keterangan maksimal 300 karakter."),
});

const faqRowSchema = z.object({
  question: z.string().trim().max(200, "Pertanyaan maksimal 200 karakter."),
  answer: z.string().trim().max(400, "Jawaban maksimal 400 karakter."),
});

export const admissionContentSchema = z.object({
  academic_year: z.string().trim().max(40, "Tahun ajaran maksimal 40 karakter.").optional(),
  open_until: z.string().trim().max(30, "Tanggal maksimal 30 karakter.").optional(),
  intro: z.string().trim().max(600, "Pembuka maksimal 600 karakter.").optional(),
  requirements: z.array(z.string()).max(20, "Maksimal 20 baris."),
  documents: z.array(z.string()).max(20, "Maksimal 20 baris."),
  flow: z.array(flowRowSchema).max(12, "Maksimal 12 langkah."),
  faq: z.array(faqRowSchema).max(20, "Maksimal 20 baris."),
});

export type AdmissionContentFormValues = z.infer<typeof admissionContentSchema>;

export const ADMISSION_CONTENT_DEFAULTS: AdmissionContentFormValues = {
  academic_year: "",
  open_until: "",
  intro: "",
  requirements: [],
  documents: [],
  flow: [],
  faq: [],
};

export function toAdmissionContentFormValues(
  row: AdmissionContentRow | null,
): AdmissionContentFormValues {
  if (!row) return ADMISSION_CONTENT_DEFAULTS;
  return {
    academic_year: row.academic_year ?? "",
    open_until: row.open_until ?? "",
    intro: row.intro ?? "",
    requirements: row.requirements ?? [],
    documents: row.documents ?? [],
    flow: (row.flow ?? []).map((item) => ({
      title: item.title ?? "",
      description: item.description ?? "",
    })),
    faq: (row.faq ?? []).map((item) => ({
      question: item.question ?? "",
      answer: item.answer ?? "",
    })),
  };
}

export function toAdmissionContentInput(values: AdmissionContentFormValues): AdmissionContentInput {
  const flow = values.flow
    .filter((item) => item.title.trim() !== "")
    .map((item, index) => ({
      step: index + 1,
      title: item.title.trim(),
      description: item.description.trim(),
    }));

  const faq = values.faq
    .filter((item) => item.question.trim() !== "")
    .map((item) => ({
      question: item.question.trim(),
      answer: item.answer.trim(),
    }));

  return {
    academic_year: nullable(values.academic_year),
    open_until: nullable(values.open_until),
    intro: nullable(values.intro),
    requirements: cleanList(values.requirements),
    documents: cleanList(values.documents),
    flow: flow.length > 0 ? flow : null,
    faq: faq.length > 0 ? faq : null,
  };
}

// ---------------------------------------------------------------------------
// Kontak (school_settings contact columns)
// ---------------------------------------------------------------------------

const optionalUrl = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter.`)
    .refine((value) => value === "" || /^https?:\/\/\S+$/i.test(value), { message })
    .optional();

export const schoolContactSchema = z.object({
  address: z.string().trim().max(200, "Alamat maksimal 200 karakter.").optional(),
  phone: z.string().trim().max(40, "Telepon maksimal 40 karakter.").optional(),
  email: z
    .string()
    .trim()
    .max(120, "Email maksimal 120 karakter.")
    .refine((value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), {
      message: "Email tidak valid.",
    })
    .optional(),
  website: optionalUrl(200, "Tautan situs tidak valid. Mulai dengan https://."),
  whatsapp_url: optionalUrl(200, "Tautan WhatsApp tidak valid. Mulai dengan https://."),
  map_embed_url: optionalUrl(500, "Tautan peta tidak valid. Mulai dengan https://."),
});

export type SchoolContactFormValues = z.infer<typeof schoolContactSchema>;

export const SCHOOL_CONTACT_DEFAULTS: SchoolContactFormValues = {
  address: "",
  phone: "",
  email: "",
  website: "",
  whatsapp_url: "",
  map_embed_url: "",
};

export function toSchoolContactFormValues(row: SchoolContactRow | null): SchoolContactFormValues {
  if (!row) return SCHOOL_CONTACT_DEFAULTS;
  return {
    address: row.address ?? "",
    phone: row.phone ?? "",
    email: row.email ?? "",
    website: row.website ?? "",
    whatsapp_url: row.whatsapp_url ?? "",
    map_embed_url: row.map_embed_url ?? "",
  };
}

export function toSchoolContactInput(values: SchoolContactFormValues): SchoolContactInput {
  return {
    address: nullable(values.address),
    phone: nullable(values.phone),
    email: nullable(values.email),
    website: nullable(values.website),
    whatsapp_url: nullable(values.whatsapp_url),
    map_embed_url: nullable(values.map_embed_url),
  };
}
