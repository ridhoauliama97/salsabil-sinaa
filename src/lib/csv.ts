/**
 * CSV export for admin tables (SPEC §5.2 "export CSV").
 *
 * Two things are easy to get wrong and are handled here:
 * 1. Separators, quotes and newlines inside values must be escaped, otherwise
 *    the file shifts columns.
 * 2. A cell starting with =, +, - or @ is executed as a formula by Excel and
 *    Sheets. Since the values come from user-editable fields, they are prefixed
 *    with an apostrophe to neutralise that (CSV injection).
 */

const RISKY_PREFIX = /^[=+\-@\t\r]/;

function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return "";

  let text = String(value);
  if (RISKY_PREFIX.test(text)) text = `'${text}`;

  // Quote when the value could otherwise break the row structure.
  if (/[",\n\r;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** Build a CSV string from a header row and body rows. */
export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(escapeCell).join(",")];
  for (const row of rows) {
    lines.push(row.map(escapeCell).join(","));
  }
  // BOM so Excel reads UTF-8 (Indonesian names) correctly. Written as an escape
  // rather than a literal character, which ESLint flags as irregular whitespace.
  return "﻿" + lines.join("\r\n");
}

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => unknown;
}

/** Serialise rows using column definitions. */
export function toCsvWith<T>(columns: CsvColumn<T>[], rows: T[]): string {
  return toCsv(
    columns.map((column) => column.header),
    rows.map((row) => columns.map((column) => column.value(row))),
  );
}

/** Trigger a browser download. No-op outside the browser. */
export function downloadCsv(filename: string, csv: string): void {
  if (typeof document === "undefined") return;

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.append(link);
  link.click();
  link.remove();

  // Revoke on the next tick; revoking synchronously can cancel the download.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Convenience: build and download in one call. */
export function exportCsv<T>(filename: string, columns: CsvColumn<T>[], rows: T[]): void {
  downloadCsv(filename, toCsvWith(columns, rows));
}
