/**
 * Indonesian formatting shared by the public pages (SPEC §3, §8).
 * Live-formatted numbers were vetted only for the values handled here;
 * extend deliberately.
 */

/** Rp with no fractions, e.g. "Rp450.000". */
export function formatIdr(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

/** Long Indonesian date from an ISO string, e.g. "12 Oktober 2026". */
export function formatTanggal(input: string): string {
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return input;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}
