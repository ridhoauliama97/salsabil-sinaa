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

/** Indonesian date + time from an ISO string, e.g. "12 Okt 2026, 09.30". */
export function formatWaktu(input: string): string {
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return input;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/** Month label from a "YYYY-MM" month or an ISO date, e.g. "Oktober 2026". */
export function formatBulan(input: string): string {
  const [year, month] = input.slice(0, 7).split("-").map(Number);
  if (!year || !month || month < 1 || month > 12) return input;
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(
    new Date(year, month - 1, 1),
  );
}
