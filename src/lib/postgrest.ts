/**
 * Helpers for PostgREST searches that span embedded tables.
 *
 * Two behaviours of the cloud PostgREST version shape every search in this app.
 * Both were found by replaying the real request shapes through supabase-js
 * against the cloud project (see the SQL/PostgREST gotchas in AGENTS.md):
 *
 * 1. `or=(relation.column.ilike.…)` is rejected with PGRST100 — the logic tree
 *    only understands columns of the queried table. The Santri list, Absensi,
 *    Hafalan, Materi and Tagihan searches all used to build exactly that shape,
 *    so each one threw a 400 the moment a term was typed. A search across an
 *    embed has to resolve the embedded rows first and then filter a real column
 *    (`student_id.in.(…)`).
 * 2. Values inside `or=(…)` are split on commas and parentheses, so a term that
 *    carries either character breaks the request. `escapeLogicTreeTerm` keeps a
 *    pasted "Rizky, S.Pd." from 400ing the list.
 *
 * Note that the embed itself is free to keep any spacing: supabase-js strips
 * every whitespace character out of the `select` string before sending it.
 */

/**
 * Cap for resolved id lists, so a broad term ("a") cannot push the query string
 * past the ~8 kB where proxies start refusing URLs. A 36-character id costs 37
 * bytes plus a separator, so 200 ids land around 7.6 kB. Schools in this system
 * hold fewer Santri than this.
 */
export const SEARCH_ID_LIMIT = 200;

/**
 * Blanks the characters that would break a PostgREST logic tree. `%` and `_`
 * are deliberately preserved: they are the SQL LIKE wildcards admins expect.
 */
export function escapeLogicTreeTerm(value: string): string {
  return value.replace(/[,()]/g, " ").replace(/\s+/g, " ").trim();
}
