import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createActivity,
  createGalleryItem,
  createNews,
  createProgram,
  createTestimonial,
  deleteActivity,
  deleteContactMessage,
  deleteGalleryItem,
  deleteNews,
  deleteProgram,
  deleteTestimonial,
  fetchAboutContent,
  fetchAdmissionContent,
  fetchSchoolContact,
  fetchVisionContent,
  listActivities,
  listContactMessages,
  listGallery,
  listNews,
  listPrograms,
  listTestimonials,
  setContactMessageRead,
  updateActivity,
  updateGalleryItem,
  updateNews,
  updateProgram,
  updateSchoolContact,
  updateTestimonial,
  uploadWebsiteImage,
  upsertAboutContent,
  upsertAdmissionContent,
  upsertVisionContent,
  type AboutContentInput,
  type ActivityInput,
  type ActivityListFilters,
  type AdmissionContentInput,
  type ContactMessageListFilters,
  type GalleryInput,
  type GalleryListFilters,
  type NewsInput,
  type NewsListFilters,
  type ProgramInput,
  type ProgramListFilters,
  type SchoolContactInput,
  type TestimonialInput,
  type TestimonialListFilters,
  type VisionContentInput,
  type WebsiteImageFolder,
} from "./api";

export const kontenKeys = {
  all: ["konten"] as const,
  news: (filters: NewsListFilters) => ["konten", "news", filters] as const,
  activities: (filters: ActivityListFilters) => ["konten", "activities", filters] as const,
  gallery: (filters: GalleryListFilters) => ["konten", "gallery", filters] as const,
  testimonials: (filters: TestimonialListFilters) => ["konten", "testimonials", filters] as const,
  programs: (filters: ProgramListFilters) => ["konten", "programs", filters] as const,
  about: ["konten", "about"] as const,
  vision: ["konten", "vision"] as const,
  admission: ["konten", "admission"] as const,
  contact: ["konten", "contact"] as const,
  messages: (filters: ContactMessageListFilters) => ["konten", "messages", filters] as const,
};

/**
 * Every content mutation invalidates the admin lists and the public `content`
 * queries, so an edit shows up on the website without a reload.
 */
function useInvalidateKonten() {
  const client = useQueryClient();
  return () => {
    client.invalidateQueries({ queryKey: kontenKeys.all });
    client.invalidateQueries({ queryKey: ["content"] });
  };
}

// ---------------------------------------------------------------------------
// Berita
// ---------------------------------------------------------------------------

export function useNewsList(filters: NewsListFilters) {
  return useQuery({
    queryKey: kontenKeys.news(filters),
    queryFn: () => listNews(filters),
    placeholderData: keepPreviousData,
  });
}

export function useCreateNews() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (input: NewsInput) => createNews(input),
    onSuccess: invalidate,
  });
}

export function useUpdateNews() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: NewsInput }) => updateNews(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteNews() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (id: string) => deleteNews(id),
    onSuccess: invalidate,
  });
}

// ---------------------------------------------------------------------------
// Kegiatan
// ---------------------------------------------------------------------------

export function useActivitiesList(filters: ActivityListFilters) {
  return useQuery({
    queryKey: kontenKeys.activities(filters),
    queryFn: () => listActivities(filters),
    placeholderData: keepPreviousData,
  });
}

export function useCreateActivity() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (input: ActivityInput) => createActivity(input),
    onSuccess: invalidate,
  });
}

export function useUpdateActivity() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ActivityInput }) => updateActivity(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteActivity() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (id: string) => deleteActivity(id),
    onSuccess: invalidate,
  });
}

// ---------------------------------------------------------------------------
// Galeri
// ---------------------------------------------------------------------------

export function useGalleryList(filters: GalleryListFilters) {
  return useQuery({
    queryKey: kontenKeys.gallery(filters),
    queryFn: () => listGallery(filters),
    placeholderData: keepPreviousData,
  });
}

export function useCreateGalleryItem() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (input: GalleryInput) => createGalleryItem(input),
    onSuccess: invalidate,
  });
}

export function useUpdateGalleryItem() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: GalleryInput }) =>
      updateGalleryItem(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteGalleryItem() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (id: string) => deleteGalleryItem(id),
    onSuccess: invalidate,
  });
}

// ---------------------------------------------------------------------------
// Testimoni
// ---------------------------------------------------------------------------

export function useTestimonialsList(filters: TestimonialListFilters) {
  return useQuery({
    queryKey: kontenKeys.testimonials(filters),
    queryFn: () => listTestimonials(filters),
    placeholderData: keepPreviousData,
  });
}

export function useCreateTestimonial() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (input: TestimonialInput) => createTestimonial(input),
    onSuccess: invalidate,
  });
}

export function useUpdateTestimonial() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TestimonialInput }) =>
      updateTestimonial(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteTestimonial() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (id: string) => deleteTestimonial(id),
    onSuccess: invalidate,
  });
}

// ---------------------------------------------------------------------------
// Program
// ---------------------------------------------------------------------------

export function useProgramsList(filters: ProgramListFilters) {
  return useQuery({
    queryKey: kontenKeys.programs(filters),
    queryFn: () => listPrograms(filters),
    placeholderData: keepPreviousData,
  });
}

export function useCreateProgram() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (input: ProgramInput) => createProgram(input),
    onSuccess: invalidate,
  });
}

export function useUpdateProgram() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ProgramInput }) => updateProgram(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteProgram() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (id: string) => deleteProgram(id),
    onSuccess: invalidate,
  });
}

// ---------------------------------------------------------------------------
// Single-row editors
// ---------------------------------------------------------------------------

/** The tentang row; `null` means the row does not exist yet. */
export function useAboutContent() {
  return useQuery({ queryKey: kontenKeys.about, queryFn: fetchAboutContent });
}

export function useSaveAboutContent() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (input: AboutContentInput) => upsertAboutContent(input),
    onSuccess: invalidate,
  });
}

export function useVisionContent() {
  return useQuery({ queryKey: kontenKeys.vision, queryFn: fetchVisionContent });
}

export function useSaveVisionContent() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (input: VisionContentInput) => upsertVisionContent(input),
    onSuccess: invalidate,
  });
}

export function useAdmissionContent() {
  return useQuery({ queryKey: kontenKeys.admission, queryFn: fetchAdmissionContent });
}

export function useSaveAdmissionContent() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (input: AdmissionContentInput) => upsertAdmissionContent(input),
    onSuccess: invalidate,
  });
}

export function useSchoolContact() {
  return useQuery({ queryKey: kontenKeys.contact, queryFn: fetchSchoolContact });
}

export function useSaveSchoolContact() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (input: SchoolContactInput) => updateSchoolContact(input),
    onSuccess: invalidate,
  });
}

// ---------------------------------------------------------------------------
// Inbox (contact_messages)
// ---------------------------------------------------------------------------

export function useContactMessages(filters: ContactMessageListFilters) {
  return useQuery({
    queryKey: kontenKeys.messages(filters),
    queryFn: () => listContactMessages(filters),
    placeholderData: keepPreviousData,
  });
}

export function useSetContactMessageRead() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: ({ id, isRead }: { id: string; isRead: boolean }) =>
      setContactMessageRead(id, isRead),
    onSuccess: invalidate,
  });
}

export function useDeleteContactMessage() {
  const invalidate = useInvalidateKonten();
  return useMutation({
    mutationFn: (id: string) => deleteContactMessage(id),
    onSuccess: invalidate,
  });
}

// ---------------------------------------------------------------------------
// Uploads
// ---------------------------------------------------------------------------

/** Uploads a cover/photo and returns its public URL. */
export function useUploadWebsiteImage() {
  return useMutation({
    mutationFn: ({ file, folder }: { file: File; folder: WebsiteImageFolder }) =>
      uploadWebsiteImage(file, folder),
  });
}
