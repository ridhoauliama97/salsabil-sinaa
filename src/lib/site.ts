/**
 * Placeholder school identity.
 *
 * SPEC §6 ships this data in the `school_settings` table so admins can edit it.
 * Until that module (Step 7) exists these constants keep layout and copy
 * consistent — replace with a TanStack Query hook against `school_settings`.
 */
export const SITE = {
  name: "Rumah Tahfiz Qur'an Salsabil Sinaa",
  shortName: "Salsabil Sinaa",
  tagline: "Mendidik Generasi Muda Islam yang Bertaqwa, Berilmu dan Beramal Sholeh",
  /** Arabic Bismillah, rendered RTL via the `arabic` component class. */
  bismillah: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
  address: "Jl. Salsabil No. 1, Indonesia",
  phone: "+62 812-3456-7890",
  email: "info@salsabilsinaa.id",
} as const;

/** Public site navigation (SPEC §3), shown in the navbar and footer. */
export const PUBLIC_NAV_LINKS = [
  { to: "/", label: "Beranda" },
  { to: "/tentang", label: "Tentang" },
  { to: "/visi-misi", label: "Visi & Misi" },
  { to: "/program", label: "Program" },
  { to: "/kegiatan", label: "Kegiatan" },
  { to: "/berita", label: "Berita" },
  { to: "/galeri", label: "Galeri" },
  { to: "/ppdb", label: "PPDB" },
  { to: "/kontak", label: "Kontak" },
] as const;
