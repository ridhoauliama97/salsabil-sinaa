/**
 * Replays the app's read queries against the linked cloud project.
 *
 * Why this exists: unit tests pin the query strings, but Supabase's PostgREST
 * only complains about a malformed request when it is actually executed — an
 * `or=()` carrying a dotted embed path (PGRST100) or a filter on an embed that
 * the select never asked for (PGRST108) shipped green and only surfaced against
 * the live project. This script closes that gap for every list query in the app.
 *
 * The publishable key is enough: it is the `anon` role, RLS answers `[]` for
 * staff-only tables, and a query that *parses* still returns 200 for them. Only
 * the error behaviour is checked here — the seed is `npm run db:cloud:check`.
 *
 * Shapes are written from supabase-js on purpose: `select()` strips whitespace
 * before sending, so a raw fetch would test a request the app never makes.
 *
 *   npm run db:cloud:queries
 */
import { readFileSync } from "node:fs";

import { createClient } from "@supabase/supabase-js";

const ZERO = "00000000-0000-0000-0000-000000000000";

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

const supabase = createClient(url, key);

/* -------------------------------------------------------------------------- */
/* Query shapes, mirrored from src/features/<module>/api.ts                   */
/* -------------------------------------------------------------------------- */

const SANTRI_SELECT = `
  id, nis, full_name, nickname, gender, birth_place, birth_date, photo_url,
  address, status, graduation_date, notes, class_id, academic_year_id,
  classes ( id, name, units ( id, code, name ) )
`;

const INVOICE_SELECT = `
  id, invoice_number, amount, paid_amount, status, period, due_date, notes,
  student_id, fee_type_id,
  students!inner ( id, nis, full_name, classes ( name, units ( code ) ) ),
  fee_types ( id, code, name )
`;

/** Every probe is a function so it runs at its own time and reports its label. */
const SHAPES = {
  "santri: list, default": () =>
    supabase
      .from("students")
      .select(SANTRI_SELECT, { count: "exact" })
      .order("full_name")
      .range(0, 9),

  "santri: list + halaqah filter (dotted filter on an embed)": () =>
    supabase
      .from("students")
      .select(`${SANTRI_SELECT}, halaqah_members!inner ( halaqah_id )`, { count: "exact" })
      .order("full_name")
      .range(0, 9)
      .eq("halaqah_members.halaqah_id", ZERO),

  "santri: search (own columns in or=)": () =>
    supabase
      .from("students")
      .select("id", { count: "exact" })
      .or("full_name.ilike.%a%,nickname.ilike.%a%,nis.ilike.%a%")
      .range(0, 9),

  "ustadz: list, no embeds": () =>
    supabase
      .from("teachers")
      .select("id, full_name, gender, phone, title, expertise, is_active")
      .order("full_name")
      .range(0, 9),

  "kelas: list (units, years, teachers, students count)": () =>
    supabase
      .from("classes")
      .select(
        "id, name, capacity, units ( id, code, name ), academic_years ( id, name ), teachers ( id, full_name ), students ( count )",
        { count: "exact" },
      )
      .order("name")
      .range(0, 9),

  "halaqah: list (units, years, teachers, members count)": () =>
    supabase
      .from("halaqah")
      .select(
        "id, name, capacity, units ( id, code, name ), academic_years ( id, name ), teachers ( id, full_name ), halaqah_members ( count )",
        { count: "exact" },
      )
      .order("name")
      .range(0, 9),

  "jadwal: list (units, classes, halaqah, teachers, years)": () =>
    supabase
      .from("schedules")
      .select(
        "id, title, day_of_week, units ( id, code, name ), classes ( id, name ), halaqah ( id, name ), teachers ( id, full_name ), academic_years ( id, name )",
        { count: "exact" },
      )
      .order("day_of_week")
      .range(0, 9),

  "absensi: list, default (teachers embed disambiguated by FK)": () =>
    supabase
      .from("attendances")
      .select(
        "id, attendance_date, kind, student_id, students ( id, nis, full_name ), teachers!teacher_id ( id, full_name ), classes ( name ), halaqah ( name )",
        { count: "exact" },
      )
      .eq("attendance_date", "2026-01-01")
      .eq("kind", "santri")
      .order("id")
      .range(0, 9),

  "absensi: list + santri search (resolve ids, then student_id.in)": () =>
    supabase
      .from("attendances")
      .select("id, attendance_date, kind, student_id, students ( id, nis, full_name )")
      .eq("attendance_date", "2026-01-01")
      .eq("kind", "santri")
      .in("student_id", [ZERO]),

  "absensi: list + ustadz search (resolve ids, then teacher_id.in)": () =>
    supabase
      .from("attendances")
      .select("id, attendance_date, kind, teacher_id, teachers!teacher_id ( id, full_name )")
      .eq("attendance_date", "2026-01-01")
      .eq("kind", "ustadz")
      .in("teacher_id", [ZERO]),

  "absensi: recap (teacher_id kind, students + teachers)": () =>
    supabase
      .from("attendances")
      .select(
        "attendance_date, status, student_id, teacher_id, students ( id, nis, full_name ), teachers!teacher_id ( id, full_name )",
      )
      .gte("attendance_date", "2026-01-01")
      .lte("attendance_date", "2026-01-31")
      .eq("kind", "santri"),

  "absensi: roster by halaqah (nested classes embed)": () =>
    supabase
      .from("halaqah_members")
      .select("students ( id, nis, full_name, classes ( name ) )")
      .eq("halaqah_id", ZERO)
      .order("joined_at"),

  "hafalan: list + search (student_id / surah_id in or=)": () =>
    supabase
      .from("memorization_records")
      .select("id, record_date, student_id, surah_id, students ( id, full_name )")
      .or(`student_id.in.(${ZERO}),surah_id.in.(1)`)
      .range(0, 9),

  "hafalan: setoran form options (spaced !inner embed)": () =>
    supabase
      .from("students")
      .select("id, nis, full_name, halaqah_members!inner ( halaqah_id, halaqah ( id, name ) )")
      .eq("status", "aktif")
      .order("full_name"),

  "materi: list, default (nested units embed)": () =>
    supabase
      .from("lesson_progress")
      .select(
        "id, lesson_title, students ( id, nis, full_name, class_id, classes ( id, name, units ( id, code ) ) ), teachers ( id, full_name )",
        { count: "exact" },
      )
      .order("lesson_date")
      .range(0, 9),

  "materi: list + search (lesson_title / student_id in or=)": () =>
    supabase
      .from("lesson_progress")
      .select("id, lesson_title, student_id, students ( id, full_name )")
      .or(`lesson_title.ilike.%a%,student_id.in.(${ZERO})`)
      .range(0, 9),

  "materi: list + class filter (dotted filter on a to-one embed)": () =>
    supabase
      .from("lesson_progress")
      .select("id, student_id, students ( id, class_id )")
      .in("students.class_id", [ZERO])
      .range(0, 9),

  "keuangan: fee types (units embed)": () =>
    supabase
      .from("fee_types")
      .select("id, code, name, description, amount, frequency, units ( id, code, name )")
      .order("name")
      .range(0, 9),

  "keuangan: monthly summary slice": () =>
    supabase
      .from("invoices")
      .select("student_id, amount, paid_amount, status")
      .eq("period", "2026-01-01"),

  "keuangan: generate dialog — santri options": () =>
    supabase
      .from("students")
      .select("id, nis, academic_year_id, class_id")
      .eq("status", "aktif")
      .not("class_id", "is", null)
      .order("nis"),

  "keuangan: generate dialog — classes of a unit": () =>
    supabase.from("classes").select("id").eq("unit_id", ZERO),

  "keuangan: next NIS suggestion": () =>
    supabase.from("students").select("nis").order("nis", { ascending: false }).limit(1),

  "tagihan: invoices + search (invoice_number / student_id in or=)": () =>
    supabase
      .from("invoices")
      .select(INVOICE_SELECT, { count: "exact" })
      .order("period", { ascending: false })
      .or(`invoice_number.ilike.%a%,student_id.in.(${ZERO})`)
      .range(0, 9),

  "tagihan: invoices + month + tunggakan": () =>
    supabase
      .from("invoices")
      .select(INVOICE_SELECT, { count: "exact" })
      .eq("period", "2026-01-01")
      .neq("status", "lunas")
      .range(0, 9),

  "tagihan: payments of an invoice (teachers embed)": () =>
    supabase
      .from("payments")
      .select(
        "id, invoice_id, amount, method, paid_at, proof_url, reference, notes, received_by, teachers ( id, full_name )",
      )
      .eq("invoice_id", ZERO)
      .order("paid_at", { ascending: false }),

  "ppdb: admissions + search (own columns in or=)": () =>
    supabase
      .from("admissions")
      .select(
        "id, registration_number, full_name, status, units ( id, code, name ), teachers ( id, full_name )",
      )
      .or("registration_number.ilike.%a%,full_name.ilike.%a%,guardian_name.ilike.%a%")
      .order("created_at", { ascending: false })
      .range(0, 9),

  "pengumuman: list, default": () =>
    supabase
      .from("announcements")
      .select(
        "id, title, body, target_roles, target_units, is_published, published_at, created_at",
        {
          count: "exact",
        },
      )
      .order("created_at", { ascending: false, nullsFirst: false })
      .range(0, 9),

  "pengumuman: list + search (own columns in or=)": () =>
    supabase
      .from("announcements")
      .select("id", { count: "exact" })
      .or("title.ilike.%a%,body.ilike.%a%")
      .range(0, 9),

  "pengumuman: unit options": () => supabase.from("units").select("id, code, name").order("code"),

  "pengguna: list, default (user_roles embed)": () =>
    supabase
      .from("profiles")
      .select("id, full_name, email, phone, is_active, created_at, user_roles ( role )", {
        count: "exact",
      })
      .order("full_name")
      .range(0, 9),

  "pengguna: list + role filter (user_roles!inner)": () =>
    supabase
      .from("profiles")
      .select("id, full_name, email, phone, is_active, created_at, user_roles!inner ( role )", {
        count: "exact",
      })
      .order("full_name")
      .range(0, 9)
      .eq("user_roles.role", "admin"),

  "pengguna: list + search (own columns in or=)": () =>
    supabase
      .from("profiles")
      .select("id", { count: "exact" })
      .or("full_name.ilike.%a%,email.ilike.%a%,phone.ilike.%a%")
      .range(0, 9),

  "log-aktivitas: list, default": () =>
    supabase
      .from("audit_logs")
      .select("id, created_at, actor_id, actor_email, action, table_name, row_id", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(0, 9),

  "log-aktivitas: list + action/table/date filters": () =>
    supabase
      .from("audit_logs")
      .select("id, created_at, actor_id, actor_email, action, table_name, row_id", {
        count: "exact",
      })
      .eq("action", "update")
      .eq("table_name", "students")
      .gte("created_at", "2026-01-01T00:00:00")
      .lte("created_at", "2026-01-31T23:59:59.999")
      .order("created_at", { ascending: false })
      .range(0, 9),

  "log-aktivitas: detail (snapshot arrays)": () =>
    supabase
      .from("audit_logs")
      .select(
        "id, created_at, actor_id, actor_email, action, table_name, row_id, before_data, after_data",
      )
      .eq("id", 1)
      .maybeSingle(),

  "tahun-ajaran: list (classes count)": () =>
    supabase
      .from("academic_years")
      .select("id, name, start_date, end_date, is_active, classes ( count )", { count: "exact" })
      .order("start_date", { ascending: false })
      .range(0, 9),

  "pengaturan: school_settings identity columns": () =>
    supabase
      .from("school_settings")
      .select(
        "id, name, short_name, tagline, logo_url, bank_name, bank_account_number, bank_account_name",
      )
      .eq("id", 1)
      .maybeSingle(),

  "konten/kontak: school_settings contact columns": () =>
    supabase
      .from("school_settings")
      .select("address, phone, email, website, whatsapp_url, map_embed_url")
      .eq("id", 1)
      .maybeSingle(),

  "konten/berita: list, default": () =>
    supabase
      .from("news")
      .select(
        "id, slug, title, excerpt, body, category, cover_url, author, is_published, published_at, created_at",
        { count: "exact" },
      )
      .order("created_at", { ascending: false, nullsFirst: false })
      .range(0, 9),

  "konten/berita: list + search + category + status": () =>
    supabase
      .from("news")
      .select("id", { count: "exact" })
      .or("title.ilike.%a%,excerpt.ilike.%a%,category.ilike.%a%")
      .eq("category", "pengumuman")
      .eq("is_published", true)
      .range(0, 9),

  "konten/kegiatan: list, default": () =>
    supabase
      .from("activities")
      .select(
        "id, slug, title, excerpt, body, category, schedule, location, audience, cover_url, is_published, published_at, created_at",
        { count: "exact" },
      )
      .order("created_at", { ascending: false, nullsFirst: false })
      .range(0, 9),

  "konten/kegiatan: list + search + category": () =>
    supabase
      .from("activities")
      .select("id", { count: "exact" })
      .or("title.ilike.%a%,excerpt.ilike.%a%")
      .eq("category", "tahfiz")
      .range(0, 9),

  "konten/galeri: list, default": () =>
    supabase
      .from("gallery")
      .select(
        "id, title, caption, category, image_url, tone, sort_order, is_published, created_at",
        {
          count: "exact",
        },
      )
      .order("created_at", { ascending: false, nullsFirst: false })
      .range(0, 9),

  "konten/galeri: list + search + category": () =>
    supabase
      .from("gallery")
      .select("id", { count: "exact" })
      .or("title.ilike.%a%,caption.ilike.%a%")
      .eq("category", "kegiatan")
      .range(0, 9),

  "konten/testimoni: list, default": () =>
    supabase
      .from("testimonials")
      .select(
        "id, highlight, name, relation, child_name, program, is_published, sort_order, created_at",
        {
          count: "exact",
        },
      )
      .order("sort_order", { ascending: true, nullsFirst: false })
      .range(0, 9),

  "konten/testimoni: list + search": () =>
    supabase
      .from("testimonials")
      .select("id", { count: "exact" })
      .or("name.ilike.%a%,child_name.ilike.%a%,highlight.ilike.%a%")
      .range(0, 9),

  "konten/program: list, default": () =>
    supabase
      .from("programs")
      .select(
        "id, slug, code, name, summary, description, age_range, schedule, target_hafalan, method, tuition, tuition_note, highlights, features, sort_order, is_active, created_at",
        { count: "exact" },
      )
      .order("sort_order", { ascending: true, nullsFirst: false })
      .range(0, 9),

  "konten/program: list + search + status": () =>
    supabase
      .from("programs")
      .select("id", { count: "exact" })
      .or("name.ilike.%a%,code.ilike.%a%,summary.ilike.%a%")
      .eq("is_active", true)
      .range(0, 9),

  "konten/tentang: single row": () =>
    supabase
      .from("about_content")
      .select("tagline, profile, history, leadership, facilities")
      .eq("id", 1)
      .maybeSingle(),

  "konten/visi-misi: single row": () =>
    supabase
      .from("vision_content")
      .select("vision, mission, objectives, values")
      .eq("id", 1)
      .maybeSingle(),

  "konten/ppdb: single row": () =>
    supabase
      .from("admission_content")
      .select("academic_year, open_until, intro, requirements, documents, flow, faq")
      .eq("id", 1)
      .maybeSingle(),

  "konten/kontak: pesan masuk, default": () =>
    supabase
      .from("contact_messages")
      .select("id, name, email, phone, subject, message, is_read, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(0, 9),

  "konten/kontak: pesan masuk + search + unread": () =>
    supabase
      .from("contact_messages")
      .select("id", { count: "exact" })
      .or("name.ilike.%a%,email.ilike.%a%,subject.ilike.%a%,message.ilike.%a%")
      .eq("is_read", false)
      .range(0, 9),
};

/* -------------------------------------------------------------------------- */

console.log(`Memeriksa bentuk query terhadap ${url}\n`);

let failed = 0;

for (const [label, build] of Object.entries(SHAPES)) {
  const builder = build();
  const { error } = await builder;

  if (error) {
    failed += 1;
    console.log(`  [GAGAL] ${label}`);
    console.log(`          ${error.code ?? ""} ${error.message}`);
  } else {
    console.log(`  [OK]    ${label}`);
  }
}

console.log();

if (failed > 0) {
  console.log(
    `${failed} bentuk query ditolak PostgREST. Perbaiki di src/features/<module>/api.ts, ` +
      "lalu jalankan ulang skrip ini.",
  );
  process.exitCode = 1;
} else {
  console.log(
    "Semua bentuk query diterima PostgREST (anon melihat 0 baris pada tabel ber-RLS — itu benar).",
  );
}
