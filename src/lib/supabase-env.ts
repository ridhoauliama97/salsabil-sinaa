/**
 * Supabase credentials from the build-time environment, kept in their own
 * module so entry chunks can branch on `supabaseReady` without pulling
 * `@supabase/supabase-js` into the initial download (SPEC §7). Consumers on
 * the critical path load the client itself on demand — see `content-api.ts`
 * and `auth-provider.tsx`.
 */

const url = import.meta.env.VITE_SUPABASE_URL;

/**
 * Supabase renamed the "anon key" to "publishable key", and the dashboard now
 * tells you to set `VITE_SUPABASE_PUBLISHABLE_KEY`. Both names are accepted so
 * following current Supabase docs does not leave the client keyless; the new name
 * wins if both are set.
 */
const publishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * False when `.env` has not been filled in yet. Feature code must branch on this
 * so the app still boots (and layouts can be reviewed) without credentials.
 */
export const supabaseReady = Boolean(url && publishableKey);

/** Coordinates for the lazily-created client; placeholders when not configured. */
export const supabaseUrl = url ?? "http://127.0.0.1:54321";

export const supabasePublishableKey = publishableKey ?? "missing-anon-key";
