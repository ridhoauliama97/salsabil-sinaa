import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { supabaseReady } from "@/lib/supabase-env";
import { ABOUT } from "@/content/about";
import { PROGRAMS } from "@/content/programs";
import { TESTIMONIALS, VISION } from "@/content/vision";
import type {
  AboutContent,
  GalleryItem,
  NewsItem,
  ActivityItem,
  Program,
  Testimonial,
  VisionContent,
} from "@/content/types";

/**
 * Public content data access (SPEC §3: content comes from the database).
 *
 * Every `queryFn` reads the live Supabase tables seeded by migration 0016.
 * Without credentials (`supabaseReady === false`) the seeded modules in
 * `src/content/*` stand in so layouts keep rendering during local review —
 * the fallback lives here and nowhere else. No other file may import from
 * `@/content/*` directly.
 *
 * Content is edited rarely: `staleTime: 5 * 60_000` avoids refetch storms
 * without freezing an admin edit from showing on a revisit.
 */

/**
 * `@supabase/supabase-js` is a large chunk (~55 kB gzipped); loading it only
 * when a query actually runs keeps it off the initial download of the public
 * site (SPEC §7). The module cache makes every repeat call free.
 */
async function loadSupabase() {
  const { supabase } = await import("@/lib/supabase");
  return supabase;
}

export const contentKeys = {
  programs: ["content", "programs"] as const,
  about: ["content", "about"] as const,
  vision: ["content", "vision"] as const,
  testimonials: ["content", "testimonials"] as const,
  activities: ["content", "activities"] as const,
  news: ["content", "news"] as const,
  gallery: ["content", "gallery"] as const,
  admission: ["content", "admission"] as const,
  settings: ["content", "settings"] as const,
  stats: ["content", "stats"] as const,
};

export interface SiteStats {
  santriCount: number;
  teacherCount: number;
  halaqahCount: number;
  foundedYear: number;
  /** Current date − founded year, i.e. years the school has been teaching. */
  teachingYears: number;
}

/**
 * Offline-fallback figures (earlier: the hero constants). They match the
 * production seed so the landing page keeps a plausible order of magnitude
 * while credentials are missing or the RPC is unreachable.
 */
export const FALLBACK_STATS: Omit<SiteStats, "teachingYears"> = {
  santriCount: 21,
  teacherCount: 8,
  halaqahCount: 3,
  foundedYear: 2009,
};

// ---------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------

/** Timeline / leadership / option objects arrive as parsed JSONB. */
interface HistoryEntry {
  year: string;
  title: string;
  description: string;
}

interface FacilityEntry {
  id: string;
  name: string;
  description: string;
}

export interface AdmissionStep {
  step: number;
  title: string;
  description: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface AdmissionContentShape {
  academicYear: string | null;
  openUntil: string | null;
  intro: string | null;
  requirements: string[];
  documents: string[];
  flow: AdmissionStep[];
  faq: FaqEntry[];
}

export interface SchoolInfo {
  name: string;
  shortName: string | null;
  tagline: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logoUrl: string | null;
  whatsappUrl: string | null;
  mapEmbedUrl: string | null;
}

export interface AdmissionFormInput {
  fullName: string;
  nickname: string | null;
  gender: "L" | "P";
  birthPlace: string | null;
  birthDate: string | null;
  previousSchool: string | null;
  unitId: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string | null;
  address: string | null;
  notes: string | null;
}

export interface ContactFormInput {
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Accent token per unit code, so cards stay on-brand without DB styling. */
function accentFor(code: string): Program["accent"] {
  if (code === "RA") return "info";
  if (code === "MDA") return "accent";
  return "primary";
}

/** PostgREST wraps every embedded relation in an array, possibly nested. */
type Relation<T> = T | T[] | null | undefined;

function one<T>(value: Relation<T>): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/** A row as the untyped Supabase client hands it over: every column is `any`. */
type RawRow = Record<string, unknown>;

function mapProgram(row: RawRow): Program {
  const code = row.code as string;
  return {
    id: row.id as string,
    slug: row.slug as string,
    code,
    name: row.name as string,
    summary: (row.summary ?? "") as string,
    description: (row.description ?? "") as string,
    ageRange: (row.age_range ?? "") as string,
    schedule: (row.schedule ?? "") as string,
    targetHafalan: (row.target_hafalan ?? "") as string,
    method: (row.method ?? "") as string,
    tuition: (row.tuition ?? 0) as number,
    tuitionNote: (row.tuition_note ?? "") as string,
    highlights: (row.highlights ?? []) as string[],
    features: (row.features ?? []) as string[],
    accent: accentFor(code),
  };
}

// ---------------------------------------------------------------------------
// Queries — programs
// ---------------------------------------------------------------------------

const PROGRAM_SELECT = `id, slug, code, name, summary, description, age_range, schedule,
  target_hafalan, method, tuition, tuition_note, highlights, features, sort_order`;

export function usePrograms() {
  return useQuery({
    queryKey: contentKeys.programs,
    queryFn: async (): Promise<Program[]> => {
      if (!supabaseReady) return PROGRAMS;
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("programs")
        .select(PROGRAM_SELECT)
        .eq("is_active", true)
        .order("sort_order");
      if (error) throw error;
      return (data ?? []).map((row) => mapProgram(row as unknown as RawRow));
    },
    staleTime: 5 * 60_000,
  });
}

export function useProgram(slug: string) {
  return useQuery({
    queryKey: [...contentKeys.programs, slug],
    queryFn: async (): Promise<Program | null> => {
      const fromStatic = PROGRAMS.find((program) => program.slug === slug) ?? null;
      if (!supabaseReady) return fromStatic;
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("programs")
        .select(PROGRAM_SELECT)
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data ? mapProgram(data as unknown as RawRow) : fromStatic;
    },
    staleTime: 5 * 60_000,
  });
}

/** The three main units (RA, TPA, MDA) for landing-page cards. */
export function useUnitPrograms() {
  const { data, ...rest } = usePrograms();
  const units = data?.filter((program) => program.code !== "TAHFIZ") ?? [];
  return { ...rest, data: units };
}

// ---------------------------------------------------------------------------
// Queries — about / vision / testimonials
// ---------------------------------------------------------------------------

export function useAbout() {
  return useQuery({
    queryKey: contentKeys.about,
    queryFn: async (): Promise<AboutContent | null> => {
      if (!supabaseReady) return ABOUT;
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("about_content")
        .select("tagline, profile, history, leadership, facilities")
        .maybeSingle();
      if (error) throw error;
      if (!data) return ABOUT;

      const row = data as unknown as RawRow;
      const leadership =
        one<{ name: string; role: string; message: string }>(row.leadership as never) ??
        ABOUT.leadership;
      return {
        tagline: (row.tagline ?? "") as string,
        profile: (row.profile ?? []) as string[],
        history: (row.history ?? []) as HistoryEntry[],
        leadership,
        facilities: (row.facilities ?? []) as FacilityEntry[],
        teachers: ABOUT.teachers, // rendered from the public `teachers` table below
      };
    },
    staleTime: 5 * 60_000,
  });
}

export function useVision() {
  return useQuery({
    queryKey: contentKeys.vision,
    queryFn: async (): Promise<VisionContent | null> => {
      if (!supabaseReady) return VISION;
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("vision_content")
        .select("vision, mission, objectives, values")
        .maybeSingle();
      if (error) throw error;
      if (!data) return VISION;

      const row = data as unknown as RawRow;
      return {
        vision: (row.vision ?? "") as string,
        mission: (row.mission ?? []) as string[],
        objectives: (row.objectives ?? []) as string[],
        values: (row.values ?? []) as VisionContent["values"],
      };
    },
    staleTime: 5 * 60_000,
  });
}

export function useTestimonials() {
  return useQuery({
    queryKey: contentKeys.testimonials,
    queryFn: async (): Promise<Testimonial[]> => {
      if (!supabaseReady) return TESTIMONIALS;
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("testimonials")
        .select("id, highlight, name, relation, child_name, program")
        .eq("is_published", true)
        .order("sort_order");
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id as string,
        highlight: row.highlight as string,
        name: row.name as string,
        relation: (row.relation ?? "") as string,
        childName: (row.child_name ?? "") as string,
        program: (row.program ?? "") as string,
      }));
    },
    staleTime: 5 * 60_000,
  });
}

// ---------------------------------------------------------------------------
// Queries — activities / news / gallery (published only, anon-readable)
// ---------------------------------------------------------------------------

export function useActivities() {
  return useQuery({
    queryKey: contentKeys.activities,
    queryFn: async (): Promise<ActivityItem[]> => {
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("activities")
        .select("id, slug, title, excerpt, body, category, schedule, location, audience, cover_url")
        .eq("is_published", true)
        .order("published_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id as string,
        slug: row.slug as string,
        title: row.title as string,
        excerpt: (row.excerpt ?? "") as string,
        body: (row.body ?? []) as string[],
        category: row.category as ActivityItem["category"],
        schedule: (row.schedule ?? "") as string,
        location: (row.location ?? "") as string,
        audience: (row.audience ?? "") as string,
        cover: (row.cover_url ?? null) as string | null,
      }));
    },
    staleTime: 5 * 60_000,
  });
}

export function useActivity(slug: string) {
  return useQuery({
    queryKey: [...contentKeys.activities, slug],
    queryFn: async (): Promise<ActivityItem | null> => {
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("activities")
        .select("id, slug, title, excerpt, body, category, schedule, location, audience, cover_url")
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const row = data as unknown as RawRow;
      return {
        id: row.id as string,
        slug: row.slug as string,
        title: row.title as string,
        excerpt: (row.excerpt ?? "") as string,
        body: (row.body ?? []) as string[],
        category: row.category as ActivityItem["category"],
        schedule: (row.schedule ?? "") as string,
        location: (row.location ?? "") as string,
        audience: (row.audience ?? "") as string,
        cover: (row.cover_url ?? null) as string | null,
      };
    },
    staleTime: 5 * 60_000,
  });
}

export function useNews() {
  return useQuery({
    queryKey: contentKeys.news,
    queryFn: async (): Promise<NewsItem[]> => {
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("news")
        .select("id, slug, title, excerpt, body, category, cover_url, author, published_at")
        .eq("is_published", true)
        .order("published_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id as string,
        slug: row.slug as string,
        title: row.title as string,
        excerpt: (row.excerpt ?? "") as string,
        body: (row.body ?? []) as string[],
        category: (row.category ?? "info") as NewsItem["category"],
        cover: (row.cover_url ?? null) as string | null,
        publishedAt: (row.published_at ?? "") as string,
        author: (row.author ?? "Admin Sekolah") as string,
      }));
    },
    staleTime: 5 * 60_000,
  });
}

export function useNewsItem(slug: string) {
  return useQuery({
    queryKey: [...contentKeys.news, slug],
    queryFn: async (): Promise<NewsItem | null> => {
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("news")
        .select("id, slug, title, excerpt, body, category, cover_url, author, published_at")
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const row = data as unknown as RawRow;
      return {
        id: row.id as string,
        slug: row.slug as string,
        title: row.title as string,
        excerpt: (row.excerpt ?? "") as string,
        body: (row.body ?? []) as string[],
        category: (row.category ?? "info") as NewsItem["category"],
        cover: (row.cover_url ?? null) as string | null,
        publishedAt: (row.published_at ?? "") as string,
        author: (row.author ?? "Admin Sekolah") as string,
      };
    },
    staleTime: 5 * 60_000,
  });
}

export function useGallery() {
  return useQuery({
    queryKey: contentKeys.gallery,
    queryFn: async (): Promise<GalleryItem[]> => {
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("gallery")
        .select("id, title, caption, category, image_url, tone")
        .eq("is_published", true)
        .order("sort_order");
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id as string,
        title: row.title as string,
        caption: (row.caption ?? "") as string,
        category: row.category as GalleryItem["category"],
        image: (row.image_url ?? null) as string | null,
        tone: row.tone as number,
      }));
    },
    staleTime: 5 * 60_000,
  });
}

/**
 * Landing statistics via the `public_site_stats()` security-definer RPC
 * (migration 0017): the visitor never reads student rows, only aggregates.
 * `teachingYears` is now − founded year, computed here so it always reflects
 * "today" without a database round-trip.
 */
export function useSiteStats() {
  return useQuery({
    queryKey: contentKeys.stats,
    queryFn: async (): Promise<SiteStats> => {
      if (!supabaseReady) {
        return {
          ...FALLBACK_STATS,
          teachingYears: new Date().getFullYear() - FALLBACK_STATS.foundedYear,
        };
      }
      const supabase = await loadSupabase();
      const { data, error } = await supabase.rpc("public_site_stats");
      if (error) throw error;
      // (administrators' create/update/delete invalidate ["content"], so this
      // refetches fresh aggregates right after a change; the always-on-mount
      // refetch below covers direct re-entries to the landing page)
      const row = (data?.[0] ?? {}) as unknown as RawRow;
      const santriCount = (row.santri_count ?? 0) as number;
      const teacherCount = (row.teacher_count ?? 0) as number;
      const halaqahCount = (row.halaqah_count ?? 0) as number;
      const foundedYear = (row.founded_year ?? 2009) as number;
      return {
        santriCount,
        teacherCount,
        halaqahCount,
        foundedYear,
        teachingYears: new Date().getFullYear() - foundedYear,
      };
    },
    // Every landing-page mount refetches: one aggregate RPC is cheap, and a
    // realtime number is what the owner asked for. Admin mutations also
    // invalidate ["content"] so in-session changes never look delayed.
    staleTime: 30_000,
    refetchOnMount: "always",
  });
}

// ---------------------------------------------------------------------------
// Queries — PPDB content / school settings (Kontak)
// ---------------------------------------------------------------------------

export function useAdmission() {
  return useQuery({
    queryKey: contentKeys.admission,
    queryFn: async (): Promise<AdmissionContentShape | null> => {
      if (!supabaseReady) return null;
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("admission_content")
        .select("academic_year, open_until, intro, requirements, documents, flow, faq")
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const row = data as unknown as RawRow;
      return {
        academicYear: (row.academic_year ?? null) as string | null,
        openUntil: (row.open_until ?? null) as string | null,
        intro: (row.intro ?? null) as string | null,
        requirements: (row.requirements ?? []) as string[],
        documents: (row.documents ?? []) as string[],
        flow: (row.flow ?? []) as AdmissionStep[],
        faq: (row.faq ?? []) as FaqEntry[],
      };
    },
    staleTime: 5 * 60_000,
  });
}

export function useSchoolSettings() {
  return useQuery({
    queryKey: contentKeys.settings,
    queryFn: async (): Promise<SchoolInfo | null> => {
      if (!supabaseReady) return null;
      const supabase = await loadSupabase();
      const { data, error } = await supabase
        .from("school_settings")
        .select(
          "name, short_name, tagline, address, phone, email, website, logo_url, whatsapp_url, map_embed_url",
        )
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const row = data as unknown as RawRow;
      return {
        name: (row.name ?? "") as string,
        shortName: (row.short_name ?? null) as string | null,
        tagline: (row.tagline ?? null) as string | null,
        address: (row.address ?? null) as string | null,
        phone: (row.phone ?? null) as string | null,
        email: (row.email ?? null) as string | null,
        website: (row.website ?? null) as string | null,
        logoUrl: (row.logo_url ?? null) as string | null,
        whatsappUrl: (row.whatsapp_url ?? null) as string | null,
        mapEmbedUrl: (row.map_embed_url ?? null) as string | null,
      };
    },
    staleTime: 5 * 60_000,
  });
}

// ---------------------------------------------------------------------------
// Form submissions (public inserts; RLS owns the guards)
// ---------------------------------------------------------------------------

function registrationNumber(): string {
  const now = new Date();
  const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PPDB-${stamp}-${suffix}`;
}

/** Insert one PPDB applicant; resolves with the generated registration number. */
export async function submitAdmission(input: AdmissionFormInput): Promise<string> {
  const row = {
    registration_number: registrationNumber(),
    full_name: input.fullName,
    nickname: input.nickname,
    gender: input.gender,
    birth_place: input.birthPlace,
    birth_date: input.birthDate,
    previous_school: input.previousSchool,
    unit_id: input.unitId,
    guardian_name: input.guardianName,
    guardian_phone: input.guardianPhone,
    guardian_email: input.guardianEmail,
    address: input.address,
    notes: input.notes,
    status: "baru" as const,
  };
  const supabase = await loadSupabase();
  const { data, error } = await supabase
    .from("admissions")
    .insert(row)
    .select("registration_number");
  if (error) throw error;
  return ((data?.[0] as unknown as RawRow)?.registration_number ?? "") as string;
}

export async function submitContactMessage(input: ContactFormInput): Promise<void> {
  const row = {
    name: input.name,
    email: input.email,
    phone: input.phone,
    subject: input.subject,
    message: input.message,
  };
  const supabase = await loadSupabase();
  const { error } = await supabase.from("contact_messages").insert(row);
  if (error) throw error;
}

export interface AdmissionSubmissionResult {
  registrationNumber: string;
}

/** Mutation hook for the PPDB form; the page owns toasts and success state. */
export function useSubmitAdmission() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: submitAdmission,
    onSuccess: () => client.invalidateQueries({ queryKey: contentKeys.admission }),
  });
}

export function useSubmitContactMessage() {
  return useMutation({ mutationFn: submitContactMessage });
}

// Re-export GalleryItem so pages keep importing the gallery shape from here.
export type {
  GalleryItem,
  NewsItem,
  ActivityItem,
  Program,
  Testimonial,
  AboutContent,
  VisionContent,
};
