import { escapeLogicTreeTerm } from "@/lib/postgrest";
import { supabase } from "@/lib/supabase";
import type { ActivityCategory } from "@/types/common";

/**
 * Data access for the Konten Website modules (SPEC §5.14).
 *
 * One admin module per public tab. List screens (berita, kegiatan, galeri,
 * testimoni, program) page on the server; the single-row editors (tentang,
 * visi-misi, ppdb, kontak) read and upsert one row each. Every mutation
 * invalidates the public `["content"]` queries so the website reflects an edit
 * immediately (see hooks.ts).
 */

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function windowOf(filters: { page?: number; pageSize?: number }) {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 100);
  return { from: (page - 1) * pageSize, pageSize };
}

function likeTerm(value: string): string {
  return `%${escapeLogicTreeTerm(value.trim())}%`;
}

function toRecord(raw: unknown): Record<string, unknown> {
  return raw as unknown as Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Berita (news)
// ---------------------------------------------------------------------------

export interface NewsRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string[] | null;
  category: string | null;
  cover_url: string | null;
  author: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
}

export interface NewsListFilters {
  search?: string;
  category?: string;
  status?: "all" | "published" | "draft";
  page?: number;
  pageSize?: number;
  sortColumn?: "title" | "published_at" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface NewsInput {
  slug: string;
  title: string;
  excerpt: string | null;
  body: string[] | null;
  category: string | null;
  cover_url: string | null;
  author: string | null;
  is_published: boolean;
  published_at: string | null;
}

const NEWS_SELECT =
  "id, slug, title, excerpt, body, category, cover_url, author, is_published, published_at, created_at";

function mapNews(raw: unknown): NewsRow {
  const row = toRecord(raw);
  return {
    id: row.id as string,
    slug: row.slug as string,
    title: row.title as string,
    excerpt: (row.excerpt ?? null) as string | null,
    body: (row.body ?? null) as string[] | null,
    category: (row.category ?? null) as string | null,
    cover_url: (row.cover_url ?? null) as string | null,
    author: (row.author ?? null) as string | null,
    is_published: Boolean(row.is_published),
    published_at: (row.published_at ?? null) as string | null,
    created_at: row.created_at as string,
  };
}

export async function listNews(
  filters: NewsListFilters,
): Promise<{ rows: NewsRow[]; total: number }> {
  const { from, pageSize } = windowOf(filters);

  let query = supabase
    .from("news")
    .select(NEWS_SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "created_at", {
      ascending: filters.sortDirection === "asc",
      nullsFirst: false,
    })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = likeTerm(filters.search);
    query = query.or(`title.ilike.${term},excerpt.ilike.${term},category.ilike.${term}`);
  }
  if (filters.category && filters.category !== "all") {
    query = query.eq("category", filters.category);
  }
  if (filters.status === "published") query = query.eq("is_published", true);
  if (filters.status === "draft") query = query.eq("is_published", false);

  const { data, count, error } = await query;
  if (error) throw error;
  return { rows: (data ?? []).map(mapNews), total: count ?? 0 };
}

export async function createNews(input: NewsInput): Promise<void> {
  const { error } = await supabase.from("news").insert(input);
  if (error) throw error;
}

export async function updateNews(id: string, input: NewsInput): Promise<void> {
  const { error } = await supabase.from("news").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteNews(id: string): Promise<void> {
  const { error } = await supabase.from("news").delete().eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Kegiatan (activities)
// ---------------------------------------------------------------------------

export interface ActivityRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string[] | null;
  category: ActivityCategory;
  schedule: string | null;
  location: string | null;
  audience: string | null;
  cover_url: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
}

export interface ActivityListFilters {
  search?: string;
  category?: ActivityCategory | "all";
  status?: "all" | "published" | "draft";
  page?: number;
  pageSize?: number;
  sortColumn?: "title" | "published_at" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface ActivityInput {
  slug: string;
  title: string;
  excerpt: string | null;
  body: string[] | null;
  category: ActivityCategory;
  schedule: string | null;
  location: string | null;
  audience: string | null;
  cover_url: string | null;
  is_published: boolean;
  published_at: string | null;
}

const ACTIVITY_SELECT =
  "id, slug, title, excerpt, body, category, schedule, location, audience, cover_url, is_published, published_at, created_at";

function mapActivity(raw: unknown): ActivityRow {
  const row = toRecord(raw);
  return {
    id: row.id as string,
    slug: row.slug as string,
    title: row.title as string,
    excerpt: (row.excerpt ?? null) as string | null,
    body: (row.body ?? null) as string[] | null,
    category: row.category as ActivityCategory,
    schedule: (row.schedule ?? null) as string | null,
    location: (row.location ?? null) as string | null,
    audience: (row.audience ?? null) as string | null,
    cover_url: (row.cover_url ?? null) as string | null,
    is_published: Boolean(row.is_published),
    published_at: (row.published_at ?? null) as string | null,
    created_at: row.created_at as string,
  };
}

export async function listActivities(
  filters: ActivityListFilters,
): Promise<{ rows: ActivityRow[]; total: number }> {
  const { from, pageSize } = windowOf(filters);

  let query = supabase
    .from("activities")
    .select(ACTIVITY_SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "created_at", {
      ascending: filters.sortDirection === "asc",
      nullsFirst: false,
    })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = likeTerm(filters.search);
    query = query.or(`title.ilike.${term},excerpt.ilike.${term}`);
  }
  if (filters.category && filters.category !== "all") {
    query = query.eq("category", filters.category);
  }
  if (filters.status === "published") query = query.eq("is_published", true);
  if (filters.status === "draft") query = query.eq("is_published", false);

  const { data, count, error } = await query;
  if (error) throw error;
  return { rows: (data ?? []).map(mapActivity), total: count ?? 0 };
}

export async function createActivity(input: ActivityInput): Promise<void> {
  const { error } = await supabase.from("activities").insert(input);
  if (error) throw error;
}

export async function updateActivity(id: string, input: ActivityInput): Promise<void> {
  const { error } = await supabase.from("activities").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteActivity(id: string): Promise<void> {
  const { error } = await supabase.from("activities").delete().eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Galeri (gallery)
// ---------------------------------------------------------------------------

export interface GalleryRow {
  id: string;
  title: string;
  caption: string | null;
  category: string | null;
  image_url: string;
  tone: number;
  sort_order: number;
  is_published: boolean;
  created_at: string;
}

export interface GalleryListFilters {
  search?: string;
  category?: string;
  status?: "all" | "published" | "draft";
  page?: number;
  pageSize?: number;
  sortColumn?: "title" | "sort_order" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface GalleryInput {
  title: string;
  caption: string | null;
  category: string | null;
  image_url: string;
  tone: number;
  sort_order: number;
  is_published: boolean;
}

const GALLERY_SELECT =
  "id, title, caption, category, image_url, tone, sort_order, is_published, created_at";

function mapGallery(raw: unknown): GalleryRow {
  const row = toRecord(raw);
  return {
    id: row.id as string,
    title: row.title as string,
    caption: (row.caption ?? null) as string | null,
    category: (row.category ?? null) as string | null,
    image_url: row.image_url as string,
    tone: Number(row.tone ?? 0),
    sort_order: Number(row.sort_order ?? 0),
    is_published: Boolean(row.is_published),
    created_at: row.created_at as string,
  };
}

export async function listGallery(
  filters: GalleryListFilters,
): Promise<{ rows: GalleryRow[]; total: number }> {
  const { from, pageSize } = windowOf(filters);

  let query = supabase
    .from("gallery")
    .select(GALLERY_SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "created_at", {
      ascending: filters.sortDirection !== "desc",
      nullsFirst: false,
    })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = likeTerm(filters.search);
    query = query.or(`title.ilike.${term},caption.ilike.${term}`);
  }
  if (filters.category && filters.category !== "all") {
    query = query.eq("category", filters.category);
  }
  if (filters.status === "published") query = query.eq("is_published", true);
  if (filters.status === "draft") query = query.eq("is_published", false);

  const { data, count, error } = await query;
  if (error) throw error;
  return { rows: (data ?? []).map(mapGallery), total: count ?? 0 };
}

export async function createGalleryItem(input: GalleryInput): Promise<void> {
  const { error } = await supabase.from("gallery").insert(input);
  if (error) throw error;
}

export async function updateGalleryItem(id: string, input: GalleryInput): Promise<void> {
  const { error } = await supabase.from("gallery").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteGalleryItem(id: string): Promise<void> {
  const { error } = await supabase.from("gallery").delete().eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Testimoni (testimonials)
// ---------------------------------------------------------------------------

export interface TestimonialRow {
  id: string;
  highlight: string;
  name: string;
  relation: string | null;
  child_name: string | null;
  program: string | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
}

export interface TestimonialListFilters {
  search?: string;
  status?: "all" | "published" | "draft";
  page?: number;
  pageSize?: number;
  sortColumn?: "name" | "sort_order" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface TestimonialInput {
  highlight: string;
  name: string;
  relation: string | null;
  child_name: string | null;
  program: string | null;
  is_published: boolean;
  sort_order: number;
}

const TESTIMONIAL_SELECT =
  "id, highlight, name, relation, child_name, program, is_published, sort_order, created_at";

function mapTestimonial(raw: unknown): TestimonialRow {
  const row = toRecord(raw);
  return {
    id: row.id as string,
    highlight: row.highlight as string,
    name: row.name as string,
    relation: (row.relation ?? null) as string | null,
    child_name: (row.child_name ?? null) as string | null,
    program: (row.program ?? null) as string | null,
    is_published: Boolean(row.is_published),
    sort_order: Number(row.sort_order ?? 0),
    created_at: row.created_at as string,
  };
}

export async function listTestimonials(
  filters: TestimonialListFilters,
): Promise<{ rows: TestimonialRow[]; total: number }> {
  const { from, pageSize } = windowOf(filters);

  let query = supabase
    .from("testimonials")
    .select(TESTIMONIAL_SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "sort_order", {
      ascending: filters.sortDirection !== "desc",
      nullsFirst: false,
    })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = likeTerm(filters.search);
    query = query.or(`name.ilike.${term},child_name.ilike.${term},highlight.ilike.${term}`);
  }
  if (filters.status === "published") query = query.eq("is_published", true);
  if (filters.status === "draft") query = query.eq("is_published", false);

  const { data, count, error } = await query;
  if (error) throw error;
  return { rows: (data ?? []).map(mapTestimonial), total: count ?? 0 };
}

export async function createTestimonial(input: TestimonialInput): Promise<void> {
  const { error } = await supabase.from("testimonials").insert(input);
  if (error) throw error;
}

export async function updateTestimonial(id: string, input: TestimonialInput): Promise<void> {
  const { error } = await supabase.from("testimonials").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteTestimonial(id: string): Promise<void> {
  const { error } = await supabase.from("testimonials").delete().eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Program (programs)
// ---------------------------------------------------------------------------

export interface ProgramRow {
  id: string;
  slug: string;
  code: string;
  name: string;
  summary: string | null;
  description: string | null;
  age_range: string | null;
  schedule: string | null;
  target_hafalan: string | null;
  method: string | null;
  tuition: number;
  tuition_note: string | null;
  highlights: string[] | null;
  features: string[] | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface ProgramListFilters {
  search?: string;
  status?: "all" | "active" | "inactive";
  page?: number;
  pageSize?: number;
  sortColumn?: "name" | "code" | "sort_order" | "created_at";
  sortDirection?: "asc" | "desc";
}

export interface ProgramInput {
  slug: string;
  code: string;
  name: string;
  summary: string | null;
  description: string | null;
  age_range: string | null;
  schedule: string | null;
  target_hafalan: string | null;
  method: string | null;
  tuition: number;
  tuition_note: string | null;
  highlights: string[] | null;
  features: string[] | null;
  sort_order: number;
  is_active: boolean;
}

const PROGRAM_SELECT =
  "id, slug, code, name, summary, description, age_range, schedule, target_hafalan, method, tuition, tuition_note, highlights, features, sort_order, is_active, created_at";

function mapProgram(raw: unknown): ProgramRow {
  const row = toRecord(raw);
  return {
    id: row.id as string,
    slug: row.slug as string,
    code: row.code as string,
    name: row.name as string,
    summary: (row.summary ?? null) as string | null,
    description: (row.description ?? null) as string | null,
    age_range: (row.age_range ?? null) as string | null,
    schedule: (row.schedule ?? null) as string | null,
    target_hafalan: (row.target_hafalan ?? null) as string | null,
    method: (row.method ?? null) as string | null,
    tuition: Number(row.tuition ?? 0),
    tuition_note: (row.tuition_note ?? null) as string | null,
    highlights: (row.highlights ?? null) as string[] | null,
    features: (row.features ?? null) as string[] | null,
    sort_order: Number(row.sort_order ?? 0),
    is_active: row.is_active !== false,
    created_at: row.created_at as string,
  };
}

export async function listPrograms(
  filters: ProgramListFilters,
): Promise<{ rows: ProgramRow[]; total: number }> {
  const { from, pageSize } = windowOf(filters);

  let query = supabase
    .from("programs")
    .select(PROGRAM_SELECT, { count: "exact" })
    .order(filters.sortColumn ?? "sort_order", {
      ascending: filters.sortDirection !== "desc",
      nullsFirst: false,
    })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = likeTerm(filters.search);
    query = query.or(`name.ilike.${term},code.ilike.${term},summary.ilike.${term}`);
  }
  if (filters.status === "active") query = query.eq("is_active", true);
  if (filters.status === "inactive") query = query.eq("is_active", false);

  const { data, count, error } = await query;
  if (error) throw error;
  return { rows: (data ?? []).map(mapProgram), total: count ?? 0 };
}

export async function createProgram(input: ProgramInput): Promise<void> {
  const { error } = await supabase.from("programs").insert(input);
  if (error) throw error;
}

export async function updateProgram(id: string, input: ProgramInput): Promise<void> {
  const { error } = await supabase.from("programs").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteProgram(id: string): Promise<void> {
  const { error } = await supabase.from("programs").delete().eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Single-row editors: tentang, visi-misi, ppdb
// ---------------------------------------------------------------------------

export interface HistoryItem {
  year: string;
  title: string;
  description: string;
}

export interface LeadershipInfo {
  name: string;
  role: string;
  message: string;
}

export interface FacilityItem {
  id: string;
  name: string;
  description: string;
}

export interface AboutContentRow {
  tagline: string | null;
  profile: string[] | null;
  history: HistoryItem[] | null;
  leadership: LeadershipInfo | null;
  facilities: FacilityItem[] | null;
}

export interface AboutContentInput {
  tagline: string | null;
  profile: string[] | null;
  history: HistoryItem[] | null;
  leadership: LeadershipInfo | null;
  facilities: FacilityItem[] | null;
}

export async function fetchAboutContent(): Promise<AboutContentRow | null> {
  const { data, error } = await supabase
    .from("about_content")
    .select("tagline, profile, history, leadership, facilities")
    .eq("id", 1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = toRecord(data);
  return {
    tagline: (row.tagline ?? null) as string | null,
    profile: (row.profile ?? null) as string[] | null,
    history: (row.history ?? null) as HistoryItem[] | null,
    leadership: (row.leadership ?? null) as LeadershipInfo | null,
    facilities: (row.facilities ?? null) as FacilityItem[] | null,
  };
}

export async function upsertAboutContent(input: AboutContentInput): Promise<void> {
  const { error } = await supabase.from("about_content").upsert({ id: 1, ...input });
  if (error) throw error;
}

export interface ValueItem {
  title: string;
  description: string;
}

export interface VisionContentRow {
  vision: string | null;
  mission: string[] | null;
  objectives: string[] | null;
  values: ValueItem[] | null;
}

export interface VisionContentInput {
  vision: string | null;
  mission: string[] | null;
  objectives: string[] | null;
  values: ValueItem[] | null;
}

export async function fetchVisionContent(): Promise<VisionContentRow | null> {
  const { data, error } = await supabase
    .from("vision_content")
    .select("vision, mission, objectives, values")
    .eq("id", 1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = toRecord(data);
  return {
    vision: (row.vision ?? null) as string | null,
    mission: (row.mission ?? null) as string[] | null,
    objectives: (row.objectives ?? null) as string[] | null,
    values: (row.values ?? null) as ValueItem[] | null,
  };
}

export async function upsertVisionContent(input: VisionContentInput): Promise<void> {
  const { error } = await supabase.from("vision_content").upsert({ id: 1, ...input });
  if (error) throw error;
}

export interface AdmissionFlowItem {
  step: number;
  title: string;
  description: string;
}

export interface AdmissionFaqItem {
  question: string;
  answer: string;
}

export interface AdmissionContentRow {
  academic_year: string | null;
  open_until: string | null;
  intro: string | null;
  requirements: string[] | null;
  documents: string[] | null;
  flow: AdmissionFlowItem[] | null;
  faq: AdmissionFaqItem[] | null;
}

export interface AdmissionContentInput {
  academic_year: string | null;
  open_until: string | null;
  intro: string | null;
  requirements: string[] | null;
  documents: string[] | null;
  flow: AdmissionFlowItem[] | null;
  faq: AdmissionFaqItem[] | null;
}

export async function fetchAdmissionContent(): Promise<AdmissionContentRow | null> {
  const { data, error } = await supabase
    .from("admission_content")
    .select("academic_year, open_until, intro, requirements, documents, flow, faq")
    .eq("id", 1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = toRecord(data);
  return {
    academic_year: (row.academic_year ?? null) as string | null,
    open_until: (row.open_until ?? null) as string | null,
    intro: (row.intro ?? null) as string | null,
    requirements: (row.requirements ?? null) as string[] | null,
    documents: (row.documents ?? null) as string[] | null,
    flow: (row.flow ?? null) as AdmissionFlowItem[] | null,
    faq: (row.faq ?? null) as AdmissionFaqItem[] | null,
  };
}

export async function upsertAdmissionContent(input: AdmissionContentInput): Promise<void> {
  const { error } = await supabase.from("admission_content").upsert({ id: 1, ...input });
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Kontak: school_settings contact columns + inbox
// ---------------------------------------------------------------------------

export interface SchoolContactRow {
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  whatsapp_url: string | null;
  map_embed_url: string | null;
}

export interface SchoolContactInput {
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  whatsapp_url: string | null;
  map_embed_url: string | null;
}

export async function fetchSchoolContact(): Promise<SchoolContactRow | null> {
  const { data, error } = await supabase
    .from("school_settings")
    .select("address, phone, email, website, whatsapp_url, map_embed_url")
    .eq("id", 1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = toRecord(data);
  return {
    address: (row.address ?? null) as string | null,
    phone: (row.phone ?? null) as string | null,
    email: (row.email ?? null) as string | null,
    website: (row.website ?? null) as string | null,
    whatsapp_url: (row.whatsapp_url ?? null) as string | null,
    map_embed_url: (row.map_embed_url ?? null) as string | null,
  };
}

export async function updateSchoolContact(input: SchoolContactInput): Promise<void> {
  const { error } = await supabase.from("school_settings").update(input).eq("id", 1);
  if (error) throw error;
}

export interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface ContactMessageListFilters {
  search?: string;
  unreadOnly?: boolean;
  page?: number;
  pageSize?: number;
}

const CONTACT_MESSAGE_SELECT = "id, name, email, phone, subject, message, is_read, created_at";

function mapContactMessage(raw: unknown): ContactMessageRow {
  const row = toRecord(raw);
  return {
    id: row.id as string,
    name: row.name as string,
    email: row.email as string,
    phone: (row.phone ?? null) as string | null,
    subject: (row.subject ?? null) as string | null,
    message: row.message as string,
    is_read: Boolean(row.is_read),
    created_at: row.created_at as string,
  };
}

export async function listContactMessages(
  filters: ContactMessageListFilters,
): Promise<{ rows: ContactMessageRow[]; total: number }> {
  const { from, pageSize } = windowOf(filters);

  let query = supabase
    .from("contact_messages")
    .select(CONTACT_MESSAGE_SELECT, { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (filters.search?.trim()) {
    const term = likeTerm(filters.search);
    query = query.or(
      `name.ilike.${term},email.ilike.${term},subject.ilike.${term},message.ilike.${term}`,
    );
  }
  if (filters.unreadOnly) query = query.eq("is_read", false);

  const { data, count, error } = await query;
  if (error) throw error;
  return { rows: (data ?? []).map(mapContactMessage), total: count ?? 0 };
}

export async function setContactMessageRead(id: string, isRead: boolean): Promise<void> {
  const { error } = await supabase
    .from("contact_messages")
    .update({ is_read: isRead })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteContactMessage(id: string): Promise<void> {
  const { error } = await supabase.from("contact_messages").delete().eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Website image uploads (covers, gallery photos)
// ---------------------------------------------------------------------------

export const WEBSITE_IMAGE_BUCKET = "website-images";

export type WebsiteImageFolder = "berita" | "kegiatan" | "galeri";

/** Upload a picture into the public `website-images` bucket; returns its URL. */
export async function uploadWebsiteImage(file: File, folder: WebsiteImageFolder): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${folder}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from(WEBSITE_IMAGE_BUCKET)
    .upload(path, file, { cacheControl: "3600", upsert: true });

  if (error) throw error;

  const { data } = supabase.storage.from(WEBSITE_IMAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
