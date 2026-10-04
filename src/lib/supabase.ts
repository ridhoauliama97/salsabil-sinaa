import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * False when `.env` has not been filled in yet. Feature code must branch on this
 * so the app still boots (and layouts can be reviewed) without credentials.
 */
export const supabaseReady = Boolean(url && anonKey);

/**
 * `Database` is intentionally not wired up yet: it is generated from the
 * Supabase schema (SPEC §6) once the migrations land. Passing it through the
 * client generic makes every future table typed for free.
 */
export const supabase: SupabaseClient = createClient(
  url ?? "http://127.0.0.1:54321",
  anonKey ?? "missing-anon-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);
