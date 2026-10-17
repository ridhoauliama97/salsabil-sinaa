/**
 * URL slugs for content rows (berita, kegiatan, program).
 *
 * Lowercase ASCII with dashes; apostrophes are dropped rather than turned into
 * separators ("Qur'an" → "quran"). Capped at 80 characters so a long title
 * cannot blow past the column expectations.
 */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}
