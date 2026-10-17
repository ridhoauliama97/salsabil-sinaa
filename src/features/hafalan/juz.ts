/**
 * Standard 30-juz boundaries of the Qur'an, keyed by juz number (1–30) with
 * the surah id where each juz starts.
 *
 * The mapping is static knowledge of the mushaf (like the 114-surah list in
 * the `surahs` seed), not school data, so it lives here rather than in a
 * table. `juzOfSurah` resolves the other direction for the progress checklist.
 */
export const JUZ_START_SURAH: readonly number[] = [
  1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 15, 17, 18, 21, 23, 25, 27, 29, 33, 36, 37, 38, 39, 40, 41,
  46, 51, 58,
];

export const JUZ_COUNT = 30;

/** The juz (1–30) a surah belongs to, resolved from the juz start list. */
export function juzOfSurah(surahId: number): number {
  let juz = 1;
  for (let index = 0; index < JUZ_START_SURAH.length; index += 1) {
    if (JUZ_START_SURAH[index] <= surahId) {
      juz = index + 1;
    } else {
      break;
    }
  }
  return juz;
}

/** Surah ids belonging to a juz (inclusive range between consecutive starts). */
export function surahsOfJuz(juz: number, surahIds: number[]): number[] {
  if (juz < 1 || juz > JUZ_COUNT) return [];
  const start = JUZ_START_SURAH[juz - 1];
  const end = juz === JUZ_COUNT ? 114 : JUZ_START_SURAH[juz] - 1;
  return surahIds.filter((id) => id >= start && id <= end);
}
