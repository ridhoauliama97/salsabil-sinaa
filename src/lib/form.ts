/**
 * ARIA helpers for form controls, kept out of the component file so
 * `react-refresh/only-export-components` stays clean.
 */

/**
 * Wires a control to its FormField label, hint and error message.
 *
 * Passing the same `htmlFor` used by `<FormField>` gives you
 * `aria-describedby`/`aria-invalid` for free, so every form announces its
 * inline errors consistently.
 */
export function fieldA11y(htmlFor: string, hint?: string, error?: string) {
  const described = [error ? `${htmlFor}-error` : null, hint ? `${htmlFor}-hint` : null].filter(
    Boolean,
  );

  return {
    id: htmlFor,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": described.length > 0 ? described.join(" ") : undefined,
  };
}

/**
 * ISO timestamp → value for `<input type="datetime-local">` (local time).
 * Anything unparsable becomes an empty input, never "Invalid Date".
 */
export function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (value: number) => String(value).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

/**
 * Resolves a datetime-local value to an ISO timestamp for a published row;
 * publishing without a date stamps "now", a draft keeps NULL.
 */
export function publishStamp(
  isPublished: boolean,
  value: string | null | undefined,
  now: Date = new Date(),
): string | null {
  if (!isPublished) return null;
  const parsed = value ? new Date(value) : null;
  const stamp = parsed && !Number.isNaN(parsed.getTime()) ? parsed : now;
  return stamp.toISOString();
}
