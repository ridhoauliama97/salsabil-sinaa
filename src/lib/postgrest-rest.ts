import { supabasePublishableKey, supabaseReady, supabaseUrl } from "@/lib/supabase-env";

/**
 * Minimal PostgREST client for the public read path (issue #16, lever 1).
 *
 * `content-api` used to reach these tables through supabase-js, whose ~54 kB
 * gzipped chunk sat on the critical path of *every* public page just to run
 * 15 read-only queries. Plain `fetch` with the publishable key serves the same
 * requests — the anon role is who answers them anyway (RLS) — so the library
 * now loads only where it is truly needed (auth + admin modules).
 *
 * URL encoding mirrors supabase-js so request shapes stay identical:
 * `select` values are whitespace-stripped (supabase-js does the same), and
 * everything else goes through `URLSearchParams` exactly like the client.
 */

/** supabase-js strips every whitespace character out of the select value. */
export function restSelect(select: string): string {
  return select.replace(/\s+/g, "");
}

/** Build a PostgREST URL: `<supabaseUrl>/rest/v1/<table|rpc/fn>?<params>`. */
export function buildRestUrl(path: string, params: Record<string, string> = {}): string {
  const url = new URL(`${supabaseUrl}/rest/v1/${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return url.toString();
}

/** Anon-role headers; callers add Prefer/Content-Type on top when writing. */
export function restHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: supabasePublishableKey,
    Authorization: `Bearer ${supabasePublishableKey}`,
    ...extra,
  };
}

async function parseRows<T>(response: Response): Promise<T[]> {
  if (!response.ok) {
    // PostgREST error bodies carry a JSON `message`; fall back to the status.
    let message = `PostgREST ${response.status}`;
    try {
      const body = (await response.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // not JSON — keep the status line
    }
    throw new Error(message);
  }
  return (await response.json()) as T[];
}

/** GET a table/view. Always resolves to the full row array ([] when empty). */
export async function restGet<T>(
  path: string,
  params: Record<string, string> = {},
): Promise<T[]> {
  if (!supabaseReady) throw new Error("Supabase belum dikonfigurasi.");
  const response = await fetch(buildRestUrl(path, params), {
    headers: restHeaders(),
  });
  return parseRows<T>(response);
}

/**
 * POST an insert or an RPC call.
 *
 * - Insert: pass `params.select` and the default `Prefer: return=representation`
 *   to get the inserted row(s) back (mirrors supabase-js `.insert().select()`).
 * - RPC: path is `rpc/<fn>`; the body is JSON-encoded as-is.
 */
export async function restPost<T>(
  path: string,
  body: unknown,
  params: Record<string, string> = {},
  prefer = "return=representation",
): Promise<T[]> {
  if (!supabaseReady) throw new Error("Supabase belum dikonfigurasi.");
  const response = await fetch(buildRestUrl(path, params), {
    method: "POST",
    headers: restHeaders({
      "Content-Type": "application/json",
      Accept: "application/json",
      Prefer: prefer,
    }),
    body: JSON.stringify(body),
  });
  return parseRows<T>(response);
}
