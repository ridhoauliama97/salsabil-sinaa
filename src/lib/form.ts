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
