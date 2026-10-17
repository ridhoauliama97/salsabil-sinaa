/**
 * Reports whether the linked Supabase project has this app's schema and seed.
 *
 * Needs no Docker and no CLI login — only the publishable key from `.env`.
 *
 * The important subtlety: with the publishable key you are the `anon` role, and
 * RLS deliberately hides students, guardians, halaqah, invoices and audit_logs.
 * So "0 rows" there means "cannot see them without signing in", NOT "not seeded".
 * Getting that backwards makes a perfectly good database look broken, so a
 * zero-row table is reported as `hidden`, and only a PGRST205 is called missing.
 *
 *   npm run db:cloud:check
 *
 * To verify the seed for real, provide credentials and they will be used for an
 * authenticated pass (they are never written to disk):
 *
 *   SMIS_ADMIN_EMAIL=... SMIS_ADMIN_PASSWORD=... npm run db:cloud:check
 */
import { readFileSync } from "node:fs";

/** One table per area, so a partial push is easy to localise. */
const PROBES = [
  ["units", "unit pendidikan"],
  ["academic_years", "tahun ajaran"],
  ["classes", "kelas"],
  ["teachers", "ustadz/staf"],
  ["students", "santri"],
  ["guardians", "wali"],
  ["student_guardians", "tautan wali"],
  ["halaqah", "halaqah"],
  ["halaqah_members", "anggota halaqah"],
  ["surahs", "daftar surah"],
  ["memorization_records", "setoran hafalan"],
  ["attendances", "absensi"],
  ["invoices", "tagihan"],
  ["fee_types", "jenis biaya"],
  ["payments", "pembayaran SPP"],
  ["admissions", "pendaftar PPDB"],
  ["audit_logs", "log aktivitas"],
];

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

// Vite precedence: `.env.local` overrides `.env`, so it is spread last to match
// what the running app actually sees.
const env = { ...readEnv(".env"), ...readEnv(".env.local") };
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("VITE_SUPABASE_URL / publishable key tidak ditemukan di .env atau .env.local.");
  process.exit(1);
}

if (url.includes("127.0.0.1") || url.includes("localhost")) {
  console.error(
    `Env menunjuk ke stack lokal (${url}), bukan project cloud.\n` +
      "Isi .env dengan URL project cloud, atau 'npm run db:start' untuk memakai lokal.",
  );
  process.exit(1);
}

/**
 * Classify one table.
 *
 * Returns `missing` only for PGRST205. A 200 with zero rows is reported as
 * `hidden` or `empty` depending on which key is used, because the publishable
 * key cannot tell RLS apart from an unseeded table.
 */
async function probe(table, headers, { authenticated }) {
  const response = await fetch(`${url}/rest/v1/${table}?select=*&limit=1`, {
    headers: {
      ...headers,
      // Without this PostgREST omits content-range entirely, so the row count is
      // unknowable and every table looks like a single row.
      Prefer: "count=exact",
    },
  });

  if (response.status === 404) {
    const body = await response.json().catch(() => ({}));
    if (String(body.message ?? "").includes("schema cache")) {
      return { table, state: "missing" };
    }
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    return { table, state: "error", detail: body.message ?? `HTTP ${response.status}` };
  }

  const total = Number(response.headers.get("content-range")?.split("/")[1] ?? NaN);
  const rows = await response.json();

  if (rows.length > 0)
    return { table, state: "ok", count: Number.isNaN(total) ? rows.length : total };
  if (Number.isNaN(total)) return { table, state: "unknown" };
  if (total === 0 && !authenticated) return { table, state: "hidden" };
  return { table, state: "empty", count: total };
}

const anonHeaders = { apikey: key, Authorization: `Bearer ${key}` };

console.log(`Memeriksa ${url}`);

// Optional authenticated pass, so the seed can actually be confirmed.
let authHeaders = anonHeaders;
let authenticated = false;
const email = process.env.SMIS_ADMIN_EMAIL;
const password = process.env.SMIS_ADMIN_PASSWORD;

if (email && password) {
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await response.json().catch(() => ({}));

  if (body.access_token) {
    authHeaders = { apikey: key, Authorization: `Bearer ${body.access_token}` };
    authenticated = true;
    console.log(`(mode terautentikasi sebagai ${email})\n`);
  } else {
    console.warn(`Gagal login sebagai ${email} — lanjut sebagai anon.`);
    console.warn("User admin mungkin belum dibuat di project cloud ini.\n");
  }
}

const results = await Promise.all(
  PROBES.map(([table]) => probe(table, authHeaders, { authenticated })),
);

const label = {
  ok: "OK",
  hidden: "RLS",
  empty: "KOSONG",
  missing: "HILANG",
  unknown: "?",
  error: "ERROR",
};
const pad = Math.max(...results.map((r) => r.table.length));

for (const result of results) {
  let detail = "";
  if (result.state === "ok") detail = `${result.count} baris`;
  else if (result.state === "hidden") detail = "disembunyikan RLS dari peran anon";
  else if (result.state === "empty") detail = "0 baris (terbaca, jadi benar-benar kosong)";
  else if (result.state === "unknown") detail = "jumlah baris tidak diketahui";
  else if (result.state === "missing") detail = "tabel belum dibuat";
  else detail = result.detail;

  console.log(`  [${label[result.state].padEnd(6)}] ${result.table.padEnd(pad)}  ${detail}`);
}

const missing = results.filter((r) => r.state === "missing");
const errors = results.filter((r) => r.state === "error");
const empty = results.filter((r) => r.state === "empty");
const hidden = results.filter((r) => r.state === "hidden");

console.log();

// `process.exitCode` instead of `process.exit()`: calling exit while undici
// sockets are still open trips a libuv assertion on Windows
// ("Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)"). Letting Node exit
// naturally drains the connections and keeps the exit code.
function finish(code) {
  process.exitCode = code;
}

if (missing.length > 0) {
  console.log(`${missing.length} tabel belum ada. Jalankan:\n`);
  console.log("  npx supabase login");
  console.log("  npx supabase link --project-ref " + url.split("//")[1].split(".")[0]);
  console.log("  npm run db:push");
  finish(1);
} else if (errors.length > 0) {
  console.log(`${errors.length} tabel gagal dibaca (lihat detail di atas).`);
  finish(1);
} else {
  console.log("Schema lengkap: semua tabel ada di project cloud.");

  if (hidden.length > 0 && !authenticated) {
    console.log(
      `${hidden.length} tabel disembunyikan RLS dari peran anon (students, guardians, …) — itu benar, ` +
        "bukan tanda seed gagal.\n" +
        "Untuk memastikan isinya, jalankan ulang dengan kredensial admin:\n" +
        "  SMIS_ADMIN_EMAIL=... SMIS_ADMIN_PASSWORD=... npm run db:cloud:check",
    );
  } else if (empty.length > 0) {
    console.log(`\n${empty.length} tabel ada tapi kosong: ${empty.map((r) => r.table).join(", ")}`);
    finish(1);
  } else {
    console.log("Seed terverifikasi: tabel yang diprobe berisi data.");
  }
}
