import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { supabasePublishableKey, supabaseReady, supabaseUrl } from "@/lib/supabase-env";

export { supabaseReady };

/**
 * The Supabase client itself. Importing this module pulls in
 * `@supabase/supabase-js` (~55 kB gzipped), so anything on the critical path of
 * the public site loads it with a dynamic `import()` instead of a static one
 * (`content-api.ts`, `auth-provider.tsx`). Lazy pages may import it statically.
 *
 * `Database` is intentionally not wired up yet: it is generated from the
 * Supabase schema (SPEC §6) once the migrations land. Passing it through the
 * client generic makes every future table typed for free.
 */
export const supabase: SupabaseClient = createClient(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);
