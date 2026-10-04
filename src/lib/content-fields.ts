/**
 * What each admin content module owns, keyed by the public tab path (SPEC §3).
 *
 * Values are short field labels, not prose. They document the module's scope so
 * the placeholder screen can state it, and so the eventual CRUD forms have a
 * single checklist to satisfy.
 */
export const CONTENT_FIELDS: Record<string, string[]> = {
  "/": ["Hero", "Statistik", "Program unggulan", "Testimoni", "CTA"],
  "/tentang": ["Profil", "Sejarah", "Fasilitas", "Sambutan", "Ustadz & Ustadzah"],
  "/visi-misi": ["Visi", "Misi", "Tujuan", "Nilai"],
  "/program": ["Program", "Metode", "Target hafalan", "Jadwal", "Biaya"],
  "/kegiatan": ["Kegiatan", "Kategori", "Jadwal", "Lokasi"],
  "/berita": ["Berita", "Kategori", "Tanggal publish"],
  "/galeri": ["Foto", "Kategori", "Keterangan"],
  "/ppdb": ["Informasi", "Syarat", "Alur", "FAQ"],
  "/kontak": ["Alamat", "Telepon", "Email", "Peta"],
};

/** Field list for a tab, or an empty array when the tab is unknown. */
export function contentFieldsFor(tabPath: string): string[] {
  return CONTENT_FIELDS[tabPath] ?? [];
}
