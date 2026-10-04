import { createClient, type SupabaseClient } from "@supabase/supabase-js";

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

/**
 * `Database` is intentionally not wired up yet: it is generated from the
 * Supabase schema (SPEC §6) once the migrations land. Passing it through the
 * client generic makes every future table typed for free.
 */
export const supabase: SupabaseClient = createClient(
  url ?? "http://127.0.0.1:54321",
  publishableKey ?? "missing-anon-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);
