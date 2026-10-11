# Project Instructions

Build a production-ready Management Information System web app for "Rumah Tahfiz Qur'an Salsabil Sinaa", an Islamic Qur'an memorization school with 3 units: RA (Raudhatul Athfal), TPA, and MDA (Madrasah Diniyah Awaliyah). All UI text MUST be in Bahasa Indonesia.
School tagline: "Mendidik Generasi Muda Islam yang Bertaqwa, Berilmu dan Beramal Sholeh". Use the school logo in the navbar, login page, favicon, and footer.

---

## 0. REPO STATE & ACTIVE GATE (read first)

**Status: Step 1 done · Step 2 done (public pages read the Supabase content tables) · Step 3
(auth) done · Step 4 done (Dashboard, Data Santri, Data Ustadz, Unit & Kelas, Halaqah) · Step 5
done (Hafalan, Absensi, Jadwal, **plus Materi MDA/TPA** — the owner-confirmed delivery-order gap
in SPEC §9, now built: seed `0015_materi_seed.sql`, pgTAP plan 55 after the website seed; each
module has api/schema/hooks + dialogs + page + Vitest, and `0014_step5_seed.sql` seeds schedules,
attendance, setoran, and targets).** Only the Step 6–7 admin modules (Keuangan, PPDB admin,
Pengumuman, Konten, Pengguna, Pengaturan, Log) remain `Segera` placeholders.

- **Step 2 — public pages read the DB (2026-10-11):** all nine tabs are real pages — Beranda
  (hero, count-up statistics, unit cards, featured activities, latest news, testimonials, CTA
  banner), Tentang (+ teacher roster from the public `teachers` table), Visi & Misi, Program
  (+ `/program/:slug`), Kegiatan (category filter + `/kegiatan/:slug`), Berita
  (+ `/berita/:slug`), Galeri (CSS-columns masonry + Dialog lightbox), PPDB (info panels plus
  an online form writing to `admissions` with an inline registration-number receipt), and
  Kontak (`school_settings` info + embed map + form → `contact_messages`). The planned seam
  held: `src/lib/content-api` swapped its `queryFn` bodies to Supabase (`staleTime: 5 min`),
  falls back to the owner-vetted `src/content/*` when `supabaseReady === false`, and no page
  imports `@/content/*` directly. Pages share `PublicPageHero` + `SectionTitle`, all use `Seo`
  per-route, and loading paths render skeletons in the same card shapes as data. Detail routes
  live one segment under the list route and show a friendly "not published" card on unknown
  slugs. Polish pass (ui-ux-pro-max checklist): `button { cursor: pointer }` base rule,
  images carry width/height + `loading="lazy"` inside fixed-aspect wrappers (no layout
  shift), icons are lucide SVG with `aria-hidden` when decorative, icon-only actions carry
  `aria-label`, and form errors stay inline via `FormField` + `fieldA11y`. Beranda statistics
  come **realtime** from the `public_site_stats()`
  security-definer RPC (migration 0017, aggregate-only so anon visitors never touch the
  staff-gated tables): santri aktif, ustadz/ustadzah, halaqah, plus `teachingYears` computed
  as now − `founded_year` (min year of `about_content.history`, seeded 2009). The fallback
  constants (`FALLBACK_STATS` in content-api) kick in only while loading or without
  credentials. Freshness: admin mutations (Santri/Ustadz/Halaqah create-update-delete)
  invalidate the `["content"]` namespace, and the stats query uses `staleTime: 30s` +
  `refetchOnMount: "always"`, so every landing-page entry shows current aggregates; the
  other three counts only move when those rows actually change (`is_active`/status).
  Discoverability fix (2026-10-11): the "Status Aktif" switch sits at the *top* of both edit
  forms (Ustadz, Halaqah), and both list pages carry a one-click Power toggle in the Status
  column — `updateTeacher`/`updateHalaqah` now accept `Partial` payloads for it.
  Count-up fix (2026-10-11): `useCountUp` only flipped a *ref* when its
  IntersectionObserver fired, so in real browsers the animation never began
  and "Tahun mengajar" stayed at 0 on Beranda (jsdom lacks the API, so the
  original tests never exercised that path). The two effects are now merged
  into a single orchestration effect and a regression test drives the fake
  observer path.

- **Database:** 33 tables across `supabase/migrations/0001–0010`, all 33 with RLS enabled, plus
  `0011_storage.sql` (buckets + policies), `0012_seed.sql` (seed data) and `0013_teacher_storage.sql`
  (teacher-photos bucket, cloud only so far — not yet covered by pgTAP tests on the local stack).
  Behaviour verified: invoice status derives from payments, schedule conflicts raise, `audit_logs` is
  append-only, and `anon` cannot read students/guardians/invoices/audit.
- **Seed data:** `0012_seed.sql` provides 3 units, 2 academic years, 8 ustadz/ustadzah, 6 kelas, 21
  Santri (17 aktif / 3 lulus / 1 nonaktif), 21 wali with explicit one-to-one links, 3 halaqah and
  their members. It ends with a `do $$ … raise exception` self-check so a bad join key fails the
  migration instead of silently seeding nothing. `0014_step5_seed.sql` adds 33 weekly schedules,
  5 days of attendance (85 santri + 40 ustadz rows), 51 setoran and 8 targets, idempotent via
  `on conflict do nothing` / `not exists` guards, and ends with the same self-check pattern.
  `0015_materi_seed.sql` seeds `lesson_progress`: 2 records per active Santri (RA/TPA through
  Iqra levels, MDA through diniyah lessons), guarded by a `not exists` on
  (student_id, lesson_date, lesson_title) with the same self-check pattern.
  `0016_website_seed.sql` seeds demo data for **every konten website menu** (SPEC §3/§5.14):
  `school_settings` (Kontak/Beranda shell), programs (RA/TPA/MDA/Tahfiz), activities (2 ×
  tahfiz/ibadah/pembelajaran/event, all published), news (5 published), gallery (8 picsum
  placeholders — swap with real photos when uploads exist), testimonials (3 short highlights),
  about/vision/admission single-row content, plus 3 announcements, 3 demo PPDB applicants and
  3 contact messages. The about/vision/programs strings **mirror `src/content/*` verbatim**
  — they are the owner-vetted short-string seed; keep both in sync until Step 2 swaps the
  public pages over to the DB, then `src/content/*` retires. Idempotent like the rest, with a
  self-check block; pgTAP plan raised to 55.
- **Auth:** Supabase Auth + `user_roles` lookup + `RoleGuard` on `/admin`. Login verified end
  to end. **Redirect fixes (2026-10-11):** a fresh sign-in used to land on `/` because the
  `roles` query was still in flight while `loading` was already false — RoleGuard saw
  `roles: []` and bounced; the provider now sets `loading: true` in the same batch as a
  session arriving (onAuthStateChange + the roles effect), so the guard waits for the
  lookup. `/login` also redirects a signed-in visitor straight to the dashboard (state
  `from` respected) instead of showing the form again, with a settling state while auth
  resolves (`login.test.tsx` covers all three paths). Test env: jsdom now stubs
  `ResizeObserver` (Radix uses it) alongside the existing `matchMedia`/`scrollIntoView`
  fallbacks.
- **Step 4 — Data Santri (SPEC §5.2) at `/admin/santri`:** `src/features/santri/{api,schema,hooks}.ts`
  plus `student-form.tsx`, `create-student-dialog.tsx`, `student-detail.tsx`. Server-side filtering,
  sorting and pagination; photo upload to the `student-photos` bucket; CSV export via `src/lib/csv.ts`.
- **Step 4 — Data Ustadz (SPEC §5.3) at `/admin/ustadz`:** same shape under
  `src/features/ustadz/{api,schema,hooks}.ts` plus `teacher-form.tsx`, `create-teacher-dialog.tsx`,
  `teacher-detail.tsx`. Photo upload to the `teacher-photos` bucket (0013); expertise is edited as a
  comma-separated string and stored as Postgres `text[]`. Filter is `is_active` (aktif/nonaktif),
  sort columns are `full_name` / `title` / `created_at`.

  Both modules should be the shape new admin modules copy.

- **Step 4 — Unit & Kelas (SPEC §5.4) at `/admin/unit-kelas`:** `src/features/kelas/{api,schema,
hooks}.ts` plus `class-form.tsx`, `create-class-dialog.tsx`, `class-detail.tsx`. The roster comes
  from a `students ( count )` PostgREST aggregate in the select (no extra query), wali kelas embeds
  as `teachers ( id, full_name )` — unambiguous, classes has exactly one FK to teachers. Units are
  read-only here (pre-seeded config; editing belongs to Pengaturan). Kelas deletion unlinks Santri
  (`class_id set null`), which the ConfirmDialog states. Kelas mutations also invalidate
  `["students", "options"]` so the Santri form's class select refreshes. The live SELECT + roster
  query were verified against the cloud project directly (`unit code`, tahun ajaran, wali names and
  per-class santri counts all resolve); e2e via browser was not run.

- **Step 4 — Halaqah (SPEC §5.5) at `/admin/halaqah`:** `src/features/halaqah/{api,schema,hooks}.ts`
  plus `halaqah-form.tsx`, `create-halaqah-dialog.tsx`, `halaqah-detail.tsx`. Membership lives in
  `halaqah_members`, whose unique `(halaqah_id, student_id)` constraint forces **hard-delete on
  removal** (re-adding a departed member is impossible with `left_at` set) — so the
  `halaqah_members ( count )` list aggregate equals the live member count. The detail dialog
  manages members inline: add from a candidate select (students minus members, cached separately),
  remove behind a ConfirmDialog. Halaqah mutations invalidate `["students"]` because the Santri list
  filters on the `halaqah_members!inner` join. Name uniqueness is global (unique constraint); Live
  probe confirmed list/members/candidates/options queries against the cloud project.

- **Step 5 — Hafalan (SPEC §5.6) at `/admin/hafalan`:** `src/features/hafalan/{api,schema,hooks,
juz}.ts` plus `create-setoran-dialog.tsx`, `setoran-form.tsx`, `target-dialog.tsx`,
`student-progress.tsx`. The page is three tabs: Setoran (server-side paginated records with
halaqah/type/quality/date-range filters + CSV export), Progres Santri (ring, 114-surah checklist
grouped by the static `JUZ_START_SURAH` table in `juz.ts`, target via `target-dialog`, timeline),
and Rekap per halaqah per month (client-side aggregation over one bounded fetch). Setoran create
keeps surah/type/quality/juz on "Simpan & Tambah Lagi" for fast repeated entry (SPEC §8).
- **Step 5 — Absensi (SPEC §5.9) at `/admin/absensi`:** `src/features/absensi/{api,schema,hooks}.ts`
plus `attendance-sheet.tsx`. The sheet picks a day + kind + context (class via unit, halaqah, or
the whole roster), pre-fills statuses from existing rows, and saves the whole sheet with **one
upsert** keyed on `(attendance_date, student_id)` / `(attendance_date, teacher_id)`. The saved
rows are stamped with `class_id`/`halaqah_id` so context-filtered recaps can find them; the
per-month recap aggregates client-side (subject × hadir/izin/sakit/alpha + % hadir) and exports
CSV. Changing the recap's kind to ustadz resets the class/halaqah filters (ustadz rows carry
neither).
- **Step 5 — Jadwal (SPEC §5.8) at `/admin/jadwal`:** `src/features/jadwal/{api,schema,hooks}.ts`
plus `schedule-form.tsx`. Weekly 7-column grid (day 0 = Sunday, matching `getDay()`), ordered
`day_of_week, start_time`; NOT paginated because a timetable is bounded and the grid needs the
whole filtered set. Conflict detection stays in the DB trigger (0006) — the form surfaces its
error message as a toast. The form requires at least one of unit/class/halaqah/teacher.
- **Step 5 — Materi MDA/TPA (SPEC §5.7) at `/admin/materi`:** `src/features/materi/{api,schema,
hooks}.ts` plus `create-lesson-dialog.tsx`, `lesson-form.tsx`, `lesson-detail.tsx`. Non-graded
lesson tracking on `lesson_progress` (no scores). `lesson_progress` has **no class/halaqah
column of its own**, so the list filters by class through the first-level `students.class_id`
embed (`in("students.class_id", ids)`, no `!inner` needed — it's a to-one relation); an empty
unit maps to a sentinel uuid so the query returns zero rows instead of dropping the filter.
Unit resolution to class ids happens in the page (same pattern as the Santri module). Create
dialog keeps judul/level/tanggal/guru/status on "Simpan & Tambah Lagi". The detail dialog
(`lesson-detail`) shows the Santri's latest Iqra/Jilid position plus a lesson timeline; levels
are "latest reached by date", not graded.
- **Form convention (Step 5):** numeric inputs are edited as **strings and refined**
  (`z.string().refine(/^\d+$/)…`, like halaqah's `capacity`) and converted once in `to*Input`.
  `z.coerce.number()` breaks `zodResolver` type inference under RHF + zod v4, and
  `{ invalid_type_error }` is not valid on `z.coerce.number()` there. When a field's validation
  depends on another field's async data (surah → `ayah_count`), guard the schema behind a
  `useRef` that a stable resolver wrapper reads at validation time — `useForm` captures its
  resolver once.

- A discarded prototype exists at `../salsabil-sinaa.zip` (extracts to `salsabil-sinaa/`, Steps 1–3).
  **Owner decision: fresh Vite scaffold from scratch — do NOT copy its code.** Reference only:
  - its `public/logo.jpg` (150x150 JPEG) may be the school logo — confirm with the user before adopting.
  - its `supabase/schema.sql` seeded the RLS role model, now superseded by `supabase/migrations/`.
- Decisions already made (do not re-litigate): scaffold fresh; include **ESLint + Prettier + Vitest**.
- **Next up:** Step 6 (Keuangan (SPP) + PPDB) — the remaining transactional modules — then
  Step 7 content/system modules. e2e browser passes (Step 5 modules + public pages) and the
  seed migrations' pgTAP runs remain deferred with issue #1 until a Docker-capable run.

- **Open issues on GitHub** (`ridhoauliama97/salsabil-sinaa`):
  #1 pgTAP for seeds 0014/0015 · #2 live-probe Step 5 queries on the cloud project · #3 e2e
  browser pass for Step 5 modules · #4 bug — Hafalan halaqah filter lists only halaqahs
  present in current data · #6 Step 6 Keuangan (SPP) + PPDB · #7 Step 7
  Pengumuman/Konten/Pengguna/Pengaturan/Log · #8 Step 8 performance & accessibility pass ·
  #9 swap the real school logo. (#5 Step 2 public pages closed with commit `46efc81` — the
  remaining `Segera` tabs are all Steps 6–7 admin modules.)

- **Deployment decision (owner, 2026-10-11): deploy target is Vercel — no Docker locally for
  now.** Docker-dependent flows (`db:start`, `db:reset` and its admin re-bootstrap, and the
  local pgTAP suite in issue #1) are deferred, not dropped. `npm run verify` (lint → typecheck
  → test → build) stays the only gate that runs everywhere, including CI. Migration & seed
  changes for the cloud project will go through `npm run db:push` (CLI-linked, no Docker
  needed); Vercel builds must receive `VITE_SUPABASE_URL` + publishable key as build-time env
  vars (see the Env entry in §0.2).

- **Cloud state (2026-10-11): all 17 migrations applied via `npm run db:push`** — 0014 (Step 5
  seeds), 0015 (lesson_progress) and 0016 (website content) landed on the live cloud project,
  verified via REST (4 programs, 5 news, 8 activities, 8 gallery, 3 testimonials). Sites get
  real content without any further seeding; pgTAP verification of these seeds stays deferred
  with issue #1 until a Postgres/Docker-capable run exists. 0017 adds `public_site_stats()`
  (17 santri aktif · 8 ustadz · 3 halaqah · berdiri 2009), verified via the anon REST rpc.

- **Vercel project is set up (2026-10-11):** project `salsabil-sinna` (owner scope
  `ridhoauliama97`) linked to this repo, GitHub repo `ridhoauliama97/salsabil-sinaa` connected
  so **every push to `main` auto-deploys to production**. Env vars `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_PUBLISHABLE_KEY` are set on all three environments from the local `.env`.
  `vercel.json` carries the SPA rewrite (`/(.*)` → `/index.html` so React Router routes
  survive a hard refresh) plus immutable caching for `/assets/*`. Deploys from the CLI:
  `vercel --prod --yes`. Note: the CLI pins no Node version — Vercel runs its own Node.

- **Supabase storage connected on Vercel (2026-10-11):** the owner linked the Supabase project
  via Vercel's Storage menu as `supabase-salsabil-sinaa`. Vercel injects `STORAGE_*` vars
  (postgres pooler/non-pooling URLs, anon/service-role/secret keys, JWT secret, OIDC token)
  into the project's environments; `vercel link` pulls them into local `.env.local` (gitignored).
  Safety notes: Vite only exposes `VITE_*` to the client bundle, so the server-only secrets
  (service-role/secret keys, `STORAGE_POSTGRES_PASSWORD`) never reach the browser, and
  `NEXT_PUBLIC_*` is a Next.js convention that Vite ignores. The app's client credentials
  remain the manually-set `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` — no rename
  to the `STORAGE_*` names. Bonus: `STORAGE_POSTGRES_URL_NON_POOLING` means a future pgTAP /
  psql run can reach the cloud DB directly (no Docker, no CLI auth) when needed.

- **Web Analytics integration (2026-10-11):** `@vercel/analytics` is installed and
  `<Analytics debug={import.meta.env.DEV} />` renders in `src/main.tsx` (debug logs only in
  dev). Its script lives at `/_vercel/insights/script.js`, which exists **only after Web
  Analytics is enabled on the project** — the one dashboard toggle left to the owner
  (Project → Web Analytics → Enable). The REST API `v9/projects` PATCH rejects a
  `webAnalytics` key and no CLI command exists, so the toggle is dashboard-only. Page views
  cover SPA route changes automatically; custom `va.track` events can be added per module
  later (e.g. setoran saved, PPDB submitted).

## 0.1 COMMANDS

| Task                                 | Command                                                                     |
| ------------------------------------ | --------------------------------------------------------------------------- |
| dev server                           | `npm run dev`                                                               |
| typecheck                            | `npm run typecheck`                                                         |
| lint                                 | `npm run lint` / `npm run lint:fix`                                         |
| format                               | `npm run format` / `npm run format:check`                                   |
| tests                                | `npm test` (run) · `npm run test:watch` · `npm run test -- <file>` (single) |
| all four gates                       | `npm run verify` = lint → typecheck → test → build                          |
| all gates incl. database             | `npm run verify:all` (skips the DB phase if the stack is down)              |
| local Supabase stack + keys          | `npm run db:start`                                                          |
| stop the stack                       | `npm run db:stop`                                                           |
| re-apply all migrations              | `npm run db:reset`                                                          |
| database regression tests            | `npm run db:test` (37 pgTAP assertions, stack must be running)              |
| push migrations to the cloud project | `npm run db:push`                                                           |
| inspect project state / keys         | `npm run db:status`                                                         |

`npm test` runs Vitest in non-watch mode so it is safe in verification. Never add a skip flag to get
green. Add shadcn components with `npx shadcn@2.10.0 add <name>` (see the version pin below).

`scripts/e2e-santri.py` is an optional browser check of the Santri module, kept outside `npm run
verify` because it needs `pip install playwright` and a running stack. Run it after changing an admin
list query:

```bash
python "C:/Users/Hexoda/.agents/skills/webapp-testing/scripts/with_server.py" \
  --server "npm run dev -- --port 5199" --port 5199 -- python scripts/e2e-santri.py
```

It earns its keep: it is what proved the `classes.units.code` filter was a silent no-op, which no
unit or type test could see. Note the admin layout has its own search box, so the script targets the
table's `Cari santri…` input rather than `input[type="search"]`.

Supabase CLI is pinned as a devDependency, so the `npm run db:*` scripts are reproducible — prefer
them over `npx supabase@latest`, which can drift and re-download the binary.

**Gate semantics:** `npm run verify` needs no Docker and is the one to use in CI. `npm run verify:all`
also runs the pgTAP database tests, but probes `127.0.0.1:54322` first and _skips_ the DB phase with a
notice (exit 0) when the stack is down, so it stays green on a machine without Docker. A real DB test
failure exits non-zero.

**Local development account** (local stack only, meaningless in production):
`admin@salsabil.test` / `Salsabil123!`, role `admin`. Local `anon`/`service_role` keys are printed by
`npx supabase start` and go into `.env` (git-ignored), never `.env.example`.

**`npm run db:reset` deletes this account**, because the `auth.users` row lives in the database it
recreates. Nothing in a migration creates it, so after every reset you must re-bootstrap before you can
log in. There is no seed script for it by design (a credential does not belong in a migration):

```bash
SVC='<service_role key from npx supabase start>'
curl -s -X POST "$VITE_SUPABASE_URL/auth/v1/admin/users" -H "apikey: $SVC" -H "Authorization: Bearer $SVC" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@salsabil.test","password":"Salsabil123!","email_confirm":true}'
docker exec supabase_db_salsabil-sinna psql -U postgres -d postgres -c \
  "insert into user_roles (user_id, role) select id,'admin' from auth.users where email='admin@salsabil.test';"
```

**Creating login accounts:** `npm run user:create -- --email <email> --role <admin|ustadz|wali_santri> --name "<nama>"`.
It needs no `service_role`/secret key — it goes through `supabase db query`, so the CLI login is the
authorisation. The password comes from `SMIS_NEW_PASSWORD` or a `--password-stdin` pipe, and is never
written to a committed file. Add `--local` to target the stack instead of the cloud project, and
`--dry-run` to print the SQL with the password redacted. Idempotent: an existing account keeps its id
and only gains a missing role.

Two details make a raw `insert into auth.users` unusable if you skip them, both found by testing:

- **An `auth.identities` row is required.** GoTrue looks identities up when signing in; a user row
  without one yields `500 Database error querying schema`.
- **`confirmation_token`, `recovery_token`, `email_change_token_new` and `email_change` must be `''`,
  not NULL.** GoTrue scans them into a Go `string`, so NULL fails with
  `converting NULL to string is unsupported`. The Auth Admin API writes empty strings; the script does
  too, and normalises pre-existing rows as a repair path.

**Cloud project:** `krnzemnhialpyefqyzfh`. Linked, and **all 12 migrations are applied** (verified with
`npx supabase migration list --linked`). Seed counts verified via authenticated `db:cloud:check`:
units 3, academic_years 2, teachers 8, classes 6, surahs 114, students 21, guardians 21, halaqah 3,
halaqah_members 17. `.env` points at it. The app accepts either
`VITE_SUPABASE_PUBLISHABLE_KEY` (current dashboard name, key starts with `sb_publishable_`) or the legacy
`VITE_SUPABASE_ANON_KEY`; `src/lib/supabase.ts` prefers the former.

**Cloud admin account exists** (created 2026-10-11): `ridhoauliama97@gmail.com` with role `admin`.
Login verified end-to-end with `SMIS_ADMIN_EMAIL` / `SMIS_ADMIN_PASSWORD` via `npm run db:cloud:check`.
Create additional `ustadz` and `wali_santri` accounts to exercise the role guards:

```bash
npm run user:create -- --email <email> --role <admin|ustadz|wali_santri> --name "<Nama>"
```

Use real, individual addresses. Do not reuse the local dev password here — this is production.

**RLS hides most tables from the publishable key — this is correct, not a broken seed.** With the
publishable key you are the `anon` role, and `students`, `guardians`, `halaqah`, `invoices`,
`audit_logs` etc. return `200 []`. Only a genuinely missing table returns `PGRST205`. Do not "fix" this
by loosening RLS; verify with a signed-in session instead.

Check the cloud project any time with `npm run db:cloud:check` (no Docker, no CLI login). Add
credentials for an authenticated pass that confirms the protected rows:

```bash
SMIS_ADMIN_EMAIL=... SMIS_ADMIN_PASSWORD=... npm run db:cloud:check
```

For day-to-day work prefer the local stack: `npm run db:start` plus the admin bootstrap snippet above.

**Supabase agent skills** are installed under `.agents/skills/` (`supabase`,
`supabase-postgres-best-practices`) via `npx skills add supabase/agent-skills`. Load
`supabase-postgres-best-practices` before writing migrations or RLS policies.

## 0.2 TOOLCHAIN GOTCHAS (verified while scaffolding)

- **`z.coerce.number()` breaks `zodResolver` inference (zod v4 + RHF v7).** A coerced field infers
  input `unknown` while `useForm<T>` expects the output shape, so the resolver type errors — and
  `z.coerce.number({ invalid_type_error })` is not valid API in zod v4 at all. Edit numerics as
  strings with a `/^\d+$/` refine and convert once in `to*Input` (the halaqah `capacity` pattern
  every form now follows). Also note RHF captures the resolver once: a schema that depends on
  async data (surah → `ayah_count`) must live behind a `useRef` read by a stable resolver wrapper.
- **Website-seed tables mix `text[]` and `jsonb`.** List columns (`profile`, `mission`,
  `objectives`, `requirements`, `documents`, plus `highlights`/`features`/`body`) are
  `text[]`; object/structured ones (`history`, `leadership`, `facilities`, `values`, `flow`,
  `faq`) are `jsonb`. Writing `'[…]'::jsonb` into a `text[]` column fails with SQLSTATE 42804 —
  write the list as `array['a','b']::text[]` (0016 does this, verified on the cloud push).
- **`time` literals inside VALUES infer as `text`.** Comparing/joining them with a real
  `time` column (`js.start_time = s.start_time`) raises SQLSTATE 42883 ("operator does not
  exist: time = text"), and inserting them into a `time` column raises 42804 — both need an
  explicit `::time` cast (the 0014 schedule seed carries these casts). Neither bug surfaced
  in any unit test; only the real cloud `db:push` caught it, which is exactly what issue #1
  is about for the pgTAP suite.
- **Node on this machine is v25.9.0, which Vite/Vitest/jsdom do not declare support for** (they want
  `^22.22.2 || ^24.15.0 || >=26.0.0`). `npm install` prints `EBADENGINE` warnings. Everything currently
  passes, but if you hit odd runtime errors in tooling, switch Node via a version manager first.
- **TypeScript is pinned to 5.9.x on purpose.** TS 7 is out, but `typescript-eslint` 8.x and the shadcn
  v2 CLI have not caught up. Do not bump to `typescript@latest` casually.
- **shadcn CLI is pinned to `shadcn@2.10.0`** — the last release targeting Tailwind v3, which SPEC §2's
  `tailwind.config` token mapping requires. The current `shadcn` CLI targets Tailwind v4 and will
  rewrite the config toward v4 conventions.
- **`tailwind.config` must be a `.js` file, not `.ts`.** The shadcn CLI's preflight only recognises the
  JS extensions and fails with "No Tailwind CSS configuration found". Our config is ESM (`type: module`)
  with a JSDoc `@type` annotation.
- **shadcn's preflight needs a non-empty `src/` before `init` will pass** — it validates that the
  Tailwind `content` globs match real files. Create `src/index.css` and `src/lib/utils.ts` first.
- **`shadcn init` is interactive** (asks for component style). `components.json` is committed with
  `style: "new-york"`, so `shadcn add` runs non-interactively. Keep that file in sync if styles change.
- **shadcn's generated `ui/sonner.tsx` imports `useTheme` from `next-themes`** — wrong for this Vite app.
  It has been rewritten to read our own `ThemeProvider`. Re-check it after any `shadcn add sonner`.
- **`src/components/ui/**` is vendored shadcn source** and is exempt from
  `react-refresh/only-export-components` (it exports `cva` variants next to components by design).
  Prefer fixing our own files over editing vendored ones.
- **Single `tsconfig.json`, no project references.** The split `tsconfig.app.json`/`tsconfig.node.json`
  layout that Vite ships with hides `compilerOptions.paths` from the shadcn CLI's alias detection.
- **`vite.config.ts` uses the `manualChunks` _function_ form.** Vite 8 / Rollup 5 no longer accepts the
  object shorthand. Note `@tanstack` is matched before `react`, since its id also contains "react".
- **CSS `@apply` mistakes only surface at build time.** Vitest never runs PostCSS, so a class that
  `@apply`s a utility Tailwind already generates from the same name (e.g. `.font-arabic` applying
  `font-arabic`) builds as a circular-dependency error with green tests and lint. The Arabic helper is
  `.arabic` for this reason. Always finish with `npm run verify`, which includes the build.
- **Avoid wall-clock assertions in tests.** These run on real timers, so a claim like "the callback was
  never called" only holds if the action beats the debounce. Assert the timing-independent invariant
  instead (e.g. "the last value the parent saw is the cleared one"). Flaky tests here have all been
  over-strict assertions, not product bugs — check which before changing behaviour.
- **Content copy is authored by the owner, not generated.** `src/content/*` holds short seed strings only
  (noun phrases, lists). Do not expand these into long-form Indonesian paragraphs — see §0.4.
- **No component may import from `@/content/*`.** Go through the hooks in `@/lib/content-api` so the
  swap to Supabase is limited to the `queryFn` bodies.
- **TanStack Query v5 rejects `undefined` from a `queryFn`.** Return `null` for "not found"; resolving
  `undefined` puts the query into an error state and `isSuccess` never flips.
- **Schema behaviour is covered by pgTAP tests, not by hand.** `supabase/tests/database/schema_test.sql`
  pins every bug found while building the schema (duplicate gender constraint, schedule conflicts across
  teacher/room/class/halaqah, invoice status derivation, audit append-only, `anon` isolation) and
  requires the local stack. Run it after any migration change.
- **In pgTAP, `throws_ok` compares the SQLSTATE, not the condition name.** Pass `'23514'` for
  `check_violation`; passing `'check_violation'` fails even when the trigger fires correctly. Watch the
  planned assertion count too — `select plan(N)` must match the number of assertions exactly.
- **Verify migrations against the real Supabase stack, not a plain Postgres container.** Plain Postgres
  lacks `auth.users`/`auth.uid()` and the `anon`/`authenticated` roles, so it proves less and can send you
  down the wrong path. `npx supabase start` + `npx supabase db reset` + `npx supabase test db` is the loop.
- **PostgREST silently ignores a filter on a _doubly_-nested embed.** `.eq("classes.units.code", "MDA")`
  returned all 21 Santri with **no error** — the unit filter simply did nothing, and only a browser
  test caught it. Never filter through two levels of embedding (`a.b.c`). Resolve the first hop and
  filter a real column instead: `listStudents` takes `classIds` and does `.in("class_id", ids)`. The
  same trap applies to `units.code` on the `classes` query.
- **PostgREST rejects a filter on a relation missing from the SELECT** with `PGRST108`, but a filter on
  a _to-many_ embed needs `!inner` to actually restrict the parent rows: `halaqah_members!inner ( halaqah_id )`
  plus `.eq("halaqah_members.halaqah_id", …)` returns the 7 matching Santri. `listStudents` appends that
  embed only when the halaqah filter is active.
- **Vite honours `NODE_ENV` from `.env` — `NODE_ENV=development` breaks production builds.** With it
  set, `npm run build` ran in development mode: the vendor chunk grew 303 → 497 kB (gzip 96 → 153 kB),
  far past SPEC §7's performance targets. `.env` therefore deliberately omits `NODE_ENV`; keep it
  only in `.env.example` (with a warning) or per-environment files like `.env.development`.
- **There is no port-5173 guarantee on this machine.** Something else (a Laravel Sail app) already holds
  5173, so `with_server.py` reports "ready" against a foreign server and every selector fails against
  the wrong app. Pass an explicit free port: `npm run dev -- --port 5199`. As of the LAN-hosting
  change, the dev server binds all interfaces (`server.host = true`) and takes `PORT` from `.env`
  (`loadEnv` in `vite.config.ts` — import it from `vite`, **not** `vitest/config` which lacks the
  export); with 5173 occupied it silently moves up to 5174, and `.env` lists both ports' origins
  in `CORS_ORIGINS`.
- **PostgREST wraps every embedded relation in an array, nested included**: `classes` comes back as
  `[…]` and `classes.units` as `[…]` too. Normalise with the `one()` helper in
  `src/features/santri/api.ts` rather than casting. Until `Database` types are wired into
  `createClient`, every column is `any`, so the mapping is explicit instead of `as StudentRow`.
- **A join-driven seed insert can write zero rows without raising.** Migration 0012 inserted 0 Santri
  because the VALUES said `'RA-A'` while `classes.name` was `'Kelas A'`. Any `from (values …) join …`
  must be followed by a self-check `do $$ … raise exception` block (0012 ends with one) plus pgTAP
  assertions, so a bad key fails the migration instead of shipping an empty dashboard.
- **A trailing comma on the last row of a VALUES list is a syntax error.** Codegen that appends `,` to
  every row produces `syntax error at or near ")"` on the _closing_ paren, which points nowhere near the
  cause. Drop the comma on the final row.
- **Never derive a join key from a list of the other column's values.** `where gu.full_name in (all 21
wali names)` links every Santri to every wali; the link must be an explicit `(santri, wali)` pair list.
- **`db:reset` drops the local admin account**, so re-run the bootstrap snippet in §0.1 afterwards or
  `/admin` will bounce you to `/login` with invalid credentials.
- **Bash on this machine is Git Bash (MSYS), so it rewrites `/tmp/...` arguments into Windows paths.**
  `docker exec … psql -f /tmp/x.sql` silently became `-f C:/Users/…/Temp/x.sql`. Export
  `MSYS_NO_PATHCONV=1` before passing such paths. `UID` is also read-only in this shell — use another
  variable name for UUIDs.
- **A literal `\uFEFF` trips `no-irregular-whitespace`.** The CSV helper writes the Excel BOM as the
  escape `"﻿"` in source instead of embedding the character.
- **CSV exports must neutralise formula injection.** A cell starting with `=`, `+`, `-` or `@` is executed
  by Excel and Sheets, and these values come from user-editable fields — `escapeCell` prefixes an
  apostrophe. Covered by a test in `src/lib/csv.test.ts`.
- **`DataTable` has a `manual` mode for server-side pagination** (SPEC §7). In that mode it never filters,
  sorts or slices `rows`; it reports intent through `onPageChange` / `onSortChange` / `onSearchChange` and
  paginates against `totalRows`. The search text only reaches the parent through `onSearchChange`, because
  the table's own `query` state no longer filters anything.
- **Per-page SEO needs no head manager.** React 19 hoists `<title>` / `<meta>` / `<link>` to `<head>`
  automatically; `@/components/shared/seo` relies on that. Don't add react-helmet here.
- **Never emit from a debounced input's event handler.** `SearchInput.clear()` only resets its draft and
  lets the debounce emit. Emitting synchronously there rewrites `lastEmitted` before an in-flight
  debounce commits, and the `value` → `draft` sync then restores the text the user just cleared. There
  are regression tests pinning both orderings — don't "optimise" the clear path.
- **Fonts are self-hosted** via `@fontsource` (SPEC §7). Plus Jakarta Sans loads eagerly from
  `main.tsx`; Amiri is dynamically imported by `src/lib/fonts.ts` so Arabic text stays code-split.
- **Env:** only `VITE_SUPABASE_URL` and a key — `VITE_SUPABASE_PUBLISHABLE_KEY` (current Supabase
  naming, preferred) or the legacy `VITE_SUPABASE_ANON_KEY`. Credentials live in `.env`, which holds the
  **cloud/production** project and is git-ignored; `.env.example` is the committed template. Vite loads
  `.env` in every mode including `build`, so a deploy must supply these as build-time env vars. Gate
  Supabase features so the app still boots with creds absent (`supabaseReady`).
- **Head/meta manager is an open decision:** React Router v7 does not manage `<head>`, but SPEC §3 wants
  unique title/description/OG per page. Pick one approach in Step 2 and record it here.
- **The school logo is still a placeholder.** `public/logo.svg` + `public/favicon.svg` are a temporary
  green/gold mark. Swap in the real logo (SPEC §0) and update `LOGO_SRC` in
  `src/components/shared/logo.tsx`.

## 0.3 CONVENTIONS

- `/src` root; path alias `@/* -> src/*` in both `vite.config` and `tsconfig`.
- Design tokens live as CSS variables in `src/index.css` and are the only source of color. No hex or
  `hsl()` literals in components.
- Vocabulary: **Santri** (not "murid"), **Ustadz/Ustadzah**, **Musyrif**, **Wali Santri**, **Halaqah**.
  Units expand as RA / Raudhatul Athfal, TPA, MDA / Madrasah Diniyah Awaliyah. Numbers use Indonesian
  formatting where user-facing.
- Keep DB access behind one typed Supabase client + generated DB types; do not sprinkle `supabase.from`
  calls through components. RLS on every table (§6).
- Keep this file current: when a toolchain decision is made, delete its entry from §0.2 rather than
  leaving a stale gotcha.

## 0.4 CONTENT LIMITATION (read before writing any copy)

Authoring long-form Indonesian prose here has repeatedly produced corrupted output — stray tokens,
spliced fragments, and literal `.slice(0, 0) +` artefacts appearing mid-string. Short labels, headings,
and noun phrases have been reliable; multi-sentence paragraphs and first-person testimonial quotes have
not.

Rules while this stands:

- Keep seed content to short strings: labels, noun phrases, bullet lists.
- `Testimonial` is modelled as `highlight`, not `quote`, for this reason.
- Longer copy belongs in the admin content module (Step 7) or comes from the owner.
- After editing anything under `src/content/`, scan before trusting it:
  `rg -n --pcre2 '[\x{0590}-\x{05FF}\x{2E80}-\x{9FFF}\x{0400}-\x{04FF}]|slice\(0, *0\)' src/content/`
  must return no matches.

---

# SPEC

## 1. TECH STACK & ARCHITECTURE

- React + TypeScript + Vite, Tailwind CSS, shadcn/ui (ALL UI components must use shadcn/ui), lucide-react icons.
- React Router with route-based code splitting (React.lazy + Suspense).
- TanStack Query for data fetching/caching, React Hook Form + Zod for forms.
- Supabase for auth, database, storage (Row Level Security on every table).
- Folder structure: /components/ui, /components/shared, /features/{module}, /pages, /hooks, /lib, /types.

## 2. DESIGN SYSTEM (define first, reuse everywhere)

- Design tokens as CSS variables in index.css, mapped in tailwind.config:
  - primary: Islamic green (approx. #15803D / emerald-700 family)
  - accent: warm gold/orange (taken from the logo) for highlights and CTAs
  - plus secondary, success, warning, destructive, muted, background, foreground, border, radius.
- Light and dark mode with persisted toggle. Dark mode uses a deep green-tinted neutral, not pure black.
- Typography: Plus Jakarta Sans (or Inter) for UI. Add an Arabic font (Amiri or Noto Naskh Arabic) with RTL support for Qur'anic text (surah names, ayat, Bismillah).
- 8px spacing grid, consistent radius, soft shadows, visible focus rings.
- Subtle, tasteful Islamic geometric pattern as a background accent on hero and footer (SVG, lightweight).
- Reusable shared components: PageHeader, StatCard, DataTable (sorting, filtering, pagination, column visibility), EmptyState, ConfirmDialog, FormField, StatusBadge, SearchInput, FileUpload, Breadcrumbs, SectionTitle, ProgressRing (for juz progress).
- Never hardcode colors; use tokens only. WCAG AA contrast, aria-labels, semantic HTML.

## 3. PUBLIC WEBSITE

Sticky responsive navbar (becomes a Sheet menu on mobile) with a "Login" button:
Beranda | Tentang | Visi & Misi | Program | Kegiatan | Berita | Galeri | PPDB | Kontak.

- **Beranda**: hero (logo, school name, tagline, Bismillah in Arabic, CTA "Daftar Santri Baru" and "Pelajari Program"), statistics with count-up animation (santri, ustadz/ustadzah, halaqah, hafidz/hafidzah), program cards (RA, TPA, MDA), featured kegiatan, latest news (3 cards), testimonials from wali santri, CTA banner, footer.
- **Tentang**: history, school profile, facilities, greeting from the leader (pimpinan), list of ustadz/ustadzah.
- **Visi & Misi**: vision, mission list, goals, values.
- **Program**: detail RA, TPA, MDA, and the tahfiz program (method, target hafalan, schedule, age range, tuition info).
- **Kegiatan**: filterable grid (Tahfiz, Ibadah, Pembelajaran, Event/Lomba) with detail page.
- **Berita**: list with pagination + detail page.
- **Galeri**: masonry grid with lightbox.
- **PPDB**: info, requirements, flow, and an online registration form (Zod-validated).
- **Kontak**: contact form saved to DB, address, phone/WhatsApp button, email, embedded map.
- Footer: quick links, contact, social media, copyright.
- All content dynamic from database (editable in admin) with realistic Indonesian seed data.
- SEO: unique title/meta description per page, Open Graph tags, semantic headings.

## 4. AUTH & ROLES

- Supabase Auth (email + password), login, forgot/reset password.
- Roles in a separate `user_roles` table (never on profiles): admin, ustadz, wali_santri. Use a security-definer `has_role()` function for RLS.
- Protected routes with role-based guards. Build the full Admin dashboard now; structure the code so Ustadz and Wali Santri dashboards can be added later.

## 5. ADMIN DASHBOARD

Layout: collapsible shadcn Sidebar (icons + labels, grouped sections, active state), top bar (global search, notifications, theme toggle, user dropdown), breadcrumbs, responsive (drawer on mobile).

Modules:

1. **Dashboard**: StatCards (total santri per unit, ustadz, halaqah, kehadiran hari ini, tagihan belum lunas), charts via recharts (attendance trend, santri per unit, total setoran hafalan per bulan), recent activities, latest announcements, quick actions.
2. **Data Santri**: CRUD, search/filter (unit RA/TPA/MDA, halaqah, status aktif/lulus/nonaktif, angkatan), photo upload, detail profile with wali info, export CSV.
3. **Data Ustadz/Ustadzah & Staf**: CRUD, unit and halaqah assignment, detail profile.
4. **Unit & Kelas**: manage RA, TPA, MDA classes, wali kelas, roster, capacity.
5. **Halaqah**: CRUD tahfiz groups, assign musyrif/ustadz, assign santri, schedule.
6. **Hafalan (Tahfiz)**: record daily setoran per santri: type (Ziyadah / Murojaah / Tilawah), surah, ayat from-to, juz, quality status (Lancar / Cukup / Perlu Diulang), ustadz notes. Per-santri progress view: total juz, surah checklist (use the 114 surah list), ProgressRing, history timeline. Target hafalan per santri/halaqah. Recap per halaqah and per month.
7. **Materi MDA/TPA** (non-graded): simple tracking of Iqra/Jilid level or lesson progress per santri (no scores).
8. **Jadwal Kegiatan**: weekly timetable grid per unit/halaqah/ustadz (halaqah subuh, sekolah, murojaah, ibadah, etc.) with conflict detection.
9. **Absensi**: daily attendance per unit/halaqah (hadir/izin/sakit/alpha) for santri and ustadz, recap per month, export.
10. **Tahun Ajaran**: manage active academic year.
11. **Keuangan (SPP)**: billing types (SPP bulanan, pendaftaran, seragam, kegiatan), invoice generation per santri/month, payment recording (tunai/transfer), payment proof upload, status (Lunas/Belum/Sebagian), arrears list, monthly income summary, printable receipt (kwitansi).
12. **PPDB**: view online registrations, review documents, status (Baru/Diproses/Diterima/Ditolak), convert accepted applicant to santri in one click.
13. **Pengumuman**: CRUD with target audience and publish date.
14. **Manajemen Konten Website**: berita, kegiatan, galeri, profil, visi misi, program, kontak, testimoni.
15. **Manajemen Pengguna**: users, roles, activate/deactivate.
16. **Pengaturan**: school identity, logo, address, bank account info for payments, academic settings.
17. **Log Aktivitas**: audit trail of admin actions.

Every module includes: DataTable, search, filters, pagination, create/edit in Dialog or Sheet, delete with ConfirmDialog, Zod validation with inline errors, toast feedback (sonner), loading skeletons, EmptyState.

## 6. DATABASE

Normalized Supabase tables with foreign keys, indexes on filtered columns, created_at/updated_at, and RLS:
profiles, user_roles, students, guardians, teachers, units, classes, halaqah, halaqah_members, surahs (114 rows seeded), memorization_records, memorization_targets, lesson_progress, schedules, attendances, academic_years, fee_types, invoices, payments, admissions, announcements, news, activities, gallery, programs, testimonials, contact_messages, school_settings, audit_logs.
Seed realistic Indonesian dummy data.

## 7. PERFORMANCE (strict)

- Route-level code splitting; lazy-load charts, lightbox, heavy components.
- Images: WebP/AVIF, loading="lazy", explicit width/height (no layout shift), responsive srcset, skeleton placeholders; hero image eager + preloaded. Compress uploads client-side before sending to Supabase Storage.
- Server-side pagination on all tables; select only needed columns.
- TanStack Query: sensible staleTime, caching, hover prefetch on key routes.
- Debounce search (300ms); virtualize lists >100 rows.
- Self-hosted/system fonts with font-display: swap; load the Arabic font subset only where needed.
- Tree-shake imports, avoid heavy libraries, memoize expensive components.
- Targets: Lighthouse Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95, CLS < 0.1.

## 8. UX RULES

- Mobile-first, responsive from 320px to 1920px (many wali santri use phones).
- Clear visual hierarchy, one primary action per screen, primary task within 2 clicks of the sidebar.
- Always show loading, empty, and error states; confirm destructive actions.
- Plain-language Indonesian labels and helpful placeholders.
- Hafalan input must be fast: pick santri → surah → ayat range → status → save, optimized for quick repeated entry.
- Forms: logical grouping, inline validation, disabled submit while loading.
- Respectful Islamic tone in copy (e.g., "Assalamu'alaikum" greeting on dashboard).

## 9. DELIVERY ORDER

Step 1: design system + shared components + layouts. Step 2: public website. Step 3: auth + roles. Step 4: admin Dashboard, Santri, Ustadz, Unit & Kelas, Halaqah. Step 5: Hafalan, Absensi, Jadwal. Step 6: Keuangan (SPP) and PPDB. Step 7: Pengumuman, Konten Website, Pengguna, Pengaturan, Log. Step 8: performance and accessibility pass. Keep code clean, typed, componentized; no duplicated UI code.

Do ONLY Step 1 first (design system + shared components + layouts). Do not proceed to the next step until I ask.
