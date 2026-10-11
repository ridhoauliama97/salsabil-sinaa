/**
 * Content shapes for the public site (SPEC §3).
 *
 * These mirror the planned Supabase tables (§6) one-to-one so that when the
 * database arrives, `src/lib/content-api.ts` is the only file that changes —
 * the components and pages consume these types unchanged.
 */

export interface Program {
  id: string;
  slug: string;
  /** RA / TPA / MDA / TAHFIZ */
  code: string;
  name: string;
  summary: string;
  description: string;
  /** Inclusive age range, e.g. "4–6 tahun". */
  ageRange: string;
  /** Weekly meeting schedule in plain Indonesian. */
  schedule: string;
  /** Target memorisation for this program. */
  targetHafalan: string;
  /** Teaching method, e.g. "Murajaah Bertahap". */
  method: string;
  /** Monthly tuition in IDR, 0 means "consult the school". */
  tuition: number;
  tuitionNote: string;
  highlights: string[];
  features: string[];
  /** Accent token name so cards stay on-brand without hardcoding colours. */
  accent: "primary" | "accent" | "info";
}

export interface NewsItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  publishedAt: string;
  author: string;
  category: "pengumuman" | "kegiatan" | "prestasi" | "info";
  /** Optional DB cover image; a placeholder renders when absent. */
  cover?: string | null;
}

export interface ActivityItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  category: "tahfiz" | "ibadah" | "pembelajaran" | "event";
  /** Plain Indonesian schedule, e.g. "Setiap hari, 04.30–06.00 WIB". */
  schedule: string;
  location: string;
  /** Optional target audience, e.g. "Kelas RA". */
  audience: string;
  cover?: string | null;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  category: "kegiatan" | "fasilitas" | "program" | "prestasi";
  /** Optional real image path; a themed placeholder renders when absent. */
  image?: string | null;
  /** Drives the placeholder hue, indexed into a token-safe palette. */
  tone: number;
}

export interface Testimonial {
  id: string;
  /** Short noun phrase, not a full quote — see the note in vision.ts. */
  highlight: string;
  /** Wali of the child's. */
  name: string;
  relation: string;
  childName: string;
  program: string;
}

export interface Teacher {
  id: string;
  name: string;
  title: string;
  /** e.g. "Hafalan 30 Juz", "Tajwid", "Imla'i". */
  expertise: string[];
  bio: string;
}

export interface Facility {
  id: string;
  name: string;
  description: string;
}

export interface VisionContent {
  vision: string;
  mission: string[];
  objectives: string[];
  values: { title: string; description: string }[];
}

export interface AboutContent {
  tagline: string;
  history: { year: string; title: string; description: string }[];
  profile: string[];
  leadership: { name: string; role: string; message: string };
  facilities: Facility[];
  teachers: Teacher[];
}

export interface AdmissionInfo {
  academicYear: string;
  openUntil: string;
  intro: string;
  requirements: string[];
  documents: string[];
  flow: { step: number; title: string; description: string }[];
  faq: { question: string; answer: string }[];
}
