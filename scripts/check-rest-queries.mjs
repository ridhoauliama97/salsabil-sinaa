/**
 * Replays the public REST request shapes against the linked cloud project.
 *
 * Why this exists: `content-api` now builds its PostgREST URLs by hand
 * (`src/lib/postgrest-rest.ts`, issue #16 lever 1) instead of through
 * supabase-js. `db:cloud:queries` still covers the admin modules' supabase-js
 * shapes, but it tests requests the public pages no longer make — this script
 * replays the exact hand-built URLs so a bad `select`, `order` or filter
 * encoding fails here instead of on the deployed site.
 *
 *   npm run db:cloud:rest
 */
import { readFileSync } from "node:fs";

/** Minimal .env parser: enough for the flat KEY=value lines we write. */
function readEnv(file) {
  const values = {};
  let text = "";
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return values;
  }
  for (const line of text.split("\n")) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!match) continue;
    values[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
  }
  return values;
}

// Vite precedence: `.env.local` overrides `.env`, matching the running app.
const env = { ...readEnv(".env"), ...readEnv(".env.local") };
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("VITE_SUPABASE_URL / publishable key tidak ditemukan di .env atau .env.local.");
  process.exit(1);
}
if (url.includes("127.0.0.1") || url.includes("localhost")) {
  console.error(
    `Env menunjuk ke stack lokal (${url}), bukan project cloud — skrip ini khusus cloud.`,
  );
  process.exit(1);
}

/** Mirrors restSelect from src/lib/postgrest-rest.ts. */
const select = (value) => value.replace(/\s+/g, "");

/** Mirrors buildRestUrl + restHeaders from src/lib/postgrest-rest.ts. */
function restUrl(path, params = {}) {
  const target = new URL(`${url}/rest/v1/${path}`);
  for (const [k, v] of Object.entries(params)) target.searchParams.set(k, v);
  return target.toString();
}

const GET_HEADERS = { apikey: key, Authorization: `Bearer ${key}` };

async function restGet(path, params = {}) {
  const response = await fetch(restUrl(path, params), { headers: GET_HEADERS });
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const body = await response.json();
      if (body.message) message = body.message;
    } catch {
      // non-JSON error — keep the status line
    }
    throw new Error(message);
  }
  return response.json();
}

async function restPost(path, body) {
  const response = await fetch(restUrl(path), {
    method: "POST",
    headers: { ...GET_HEADERS, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const errorBody = await response.json();
      if (errorBody.message) message = errorBody.message;
    } catch {
      // non-JSON error — keep the status line
    }
    throw new Error(message);
  }
  return response.json();
}

/* -------------------------------------------------------------------------- */
/* Request shapes, mirrored from src/lib/content-api.ts                       */
/* -------------------------------------------------------------------------- */

const PROGRAM_SELECT = `id, slug, code, name, summary, description, age_range, schedule,
  target_hafalan, method, tuition, tuition_note, highlights, features, sort_order`;

const LIST_SELECT = `id, slug, title, excerpt, body, category, cover_url, author, published_at`;

const ACTIVITY_SELECT = `id, slug, title, excerpt, body, category, schedule, location, audience, cover_url`;

const SHAPES = {
  "program: list (eq + order)": () =>
    restGet("programs", {
      select: select(PROGRAM_SELECT),
      is_active: "eq.true",
      order: "sort_order.asc",
    }),

  "program: detail by slug": () =>
    restGet("programs", { select: select(PROGRAM_SELECT), slug: "eq.tahfiz-hafalan" }),

  "tentang: about_content single row": () =>
    restGet("about_content", {
      select: select("tagline, profile, history, leadership, facilities"),
    }),

  "visi-misi: vision_content single row": () =>
    restGet("vision_content", { select: select("vision, mission, objectives, values") }),

  "testimoni: published list": () =>
    restGet("testimonials", {
      select: select("id, highlight, name, relation, child_name, program"),
      is_published: "eq.true",
      order: "sort_order.asc",
    }),

  "kegiatan: published list": () =>
    restGet("activities", {
      select: select(ACTIVITY_SELECT),
      is_published: "eq.true",
      order: "published_at.desc",
    }),

  "kegiatan: detail by slug": () =>
    restGet("activities", {
      select: select(ACTIVITY_SELECT),
      slug: "eq.dalam-pola-takbir",
      is_published: "eq.true",
    }),

  "berita: published list": () =>
    restGet("news", {
      select: select(LIST_SELECT),
      is_published: "eq.true",
      order: "published_at.desc",
    }),

  "berita: detail by slug": () =>
    restGet("news", {
      select: select(LIST_SELECT),
      slug: "eq.jadwal-ppdb-2026",
      is_published: "eq.true",
    }),

  "galeri: published list": () =>
    restGet("gallery", {
      select: select("id, title, caption, category, image_url, tone"),
      is_published: "eq.true",
      order: "sort_order.asc",
    }),

  "pengajar: teachers list (tentang)": () =>
    restGet("teachers", {
      select: select("id, full_name, title, gender, expertise, bio"),
      order: "full_name.asc",
    }),

  "ppdb: admission_content single row": () =>
    restGet("admission_content", {
      select: select("academic_year, open_until, intro, requirements, documents, flow, faq"),
    }),

  "kontak/identitas: school_settings single row": () =>
    restGet("school_settings", {
      select: select(
        "name, short_name, tagline, address, phone, email, website, logo_url, whatsapp_url, map_embed_url",
      ),
    }),

  "beranda: public_site_stats RPC (POST)": () => restPost("rpc/public_site_stats", {}),
};

console.log(`Memeriksa bentuk request REST publik terhadap ${url}\n`);

let failed = 0;

for (const [label, probe] of Object.entries(SHAPES)) {
  try {
    await probe();
    console.log(`  [OK]    ${label}`);
  } catch (cause) {
    failed += 1;
    console.log(`  [GAGAL] ${label}`);
    console.log(`          ${cause instanceof Error ? cause.message : String(cause)}`);
  }
}

console.log();

if (failed > 0) {
  console.log(
    `${failed} bentuk request REST ditolak PostgREST. Perbaiki di src/lib/postgrest-rest.ts / ` +
      "src/lib/content-api.ts, lalu jalankan ulang skrip ini.",
  );
  process.exitCode = 1;
} else {
  console.log(
    "Semua bentuk request REST publik diterima PostgREST — identik dengan yang dibangun content-api.",
  );
}
