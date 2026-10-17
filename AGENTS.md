# Project Instructions

Management Information System for **"Rumah Tahfiz Qur'an Salsabil Sinaa"** — an Islamic Qur'an memorization school with 3 units: RA (Raudhatul Athfal), TPA, and MDA (Madrasah Diniyah Awaliyah).

- **All UI text MUST be in Bahasa Indonesia** (labels, errors, toasts, empty states).
- School tagline: "Mendidik Generasi Muda Islam yang Bertaqwa, Berilmu dan Beramal Sholeh".
- **Read [SPEC.md](./SPEC.md) before building any feature** — the owner-authored requirements (all 17 admin modules, design system, performance/UX budgets, delivery order). Headline rules from it: every UI component is shadcn/ui, colours come from tokens only, RLS on every table, and each admin module ships the full furniture (DataTable with server-side pagination, filters, dialogs, Zod inline errors, sonner toasts, skeletons, EmptyState).

## Current state & gate (read first)

- Steps 1–8 are **done**: design system + shared components, the nine public pages (reading the Supabase content tables), auth + roles, the admin modules Dashboard, Data Santri, Data Ustadz, Unit & Kelas, Halaqah, Hafalan, Absensi, Jadwal, Materi MDA/TPA, Keuangan (SPP), Tagihan (+ cetak kwitansi), PPDB — the Step 7 modules Pengumuman, Konten Website (overview + one editor per public tab + pesan masuk inbox), Tahun Ajaran, Pengguna, Pengaturan, Log Aktivitas — and the Step 8 performance/a11y pass. Every admin route is real: `src/pages/segera.tsx` and the `konten-modul` placeholder are deleted.
- **The next delivery step starts when the owner asks.**
- Step 6 decisions (do not re-litigate): a payment proof stores the **storage object path** in `payments.proof_url` (private `payment-proofs` bucket, read through a 1-hour signed URL — never a persisted public URL); the receipt page `/admin/tagihan/:invoiceId/kwitansi` is a sibling of `AdminLayout` so it prints without chrome; a unit-bound fee type bills only its own unit; invoice generation is idempotent on `(student_id, fee_type_id, period)`; PPDB → Santri conversion rejects a second run (`admissions.student_id`).
- Step 7 decisions (do not re-litigate): Pengaturan owns the school identity columns (name/short_name/tagline/logo/bank) while the Kontak content tab owns the other `school_settings` columns — each editor updates only its own columns, so the two screens never fight over the row. Academic-year activation is atomic through the `activate_academic_year(uuid)` RPC + partial unique index `academic_years_one_active_idx`. `profiles.is_active = false` removes every role (RLS via `has_role()`), and `AuthProvider` additionally signs the account out on its next load. `profiles_admin_update` (0024) lets an admin edit another profile — without it, RLS matched 0 rows and admin edits silently no-opped. Every content mutation also invalidates the public `["content"]` query key so the site never serves a stale page. Uploaded content pictures go to the public `website-images` bucket (0025), news/kegiatan covers and gallery photos alike.
- Step 8 decisions (do not re-litigate): the entry chunk carries only what first paint needs — supabase-js, sonner, the Radix theme menu and the mobile drawer all load through dynamic `import()`, with the toggle/drawer rendering an eager trigger and mounting their chunk on first click (warmed by the `onIdle` prefetch helper in `src/lib/idle.ts`). The one stylesheet is inlined into `index.html` by a `generateBundle` Vite plugin (`inlineCss` in `vite.config.ts`) and the asset deleted, which is why `build.cssCodeSplit` must stay `false`. Beranda's hero renders from constants and everything below it streams from the lazy `beranda-content.tsx`; the hero Bismillah is set in the platform Arabic face (`font-arabic-system` in `tailwind.config.js`) because pulling the 106 kB Amiri subset in there put a font swap on the LCP path — Amiri still loads via `loadArabicFont()` where Arabic *is* the content (Hafalan progress, auth brand panel). `0026_optimize_seed_images.sql` retargets seeded picsum covers to 800×533 / 900×675 WebP. Measured on Beranda (Lighthouse mobile): **Perf 94, A11y 100, SEO 100, CLS 0.000** (FCP ~2.3 s, LCP ~2.56 s). Documented exceptions: uploaded content images ship without `srcset` (Supabase Storage transforms need a paid plan, so uploads are compressed client-side by `compressImage` instead), and the Absensi attendance-sheet roster is unbounded by design and not virtualized.
- **Module anatomy to copy** (`santri` and `ustadz` are the reference modules): `src/features/<module>/{api,schema,hooks}.ts` + `*-form.tsx`, `create-*-dialog.tsx`, `*-detail.tsx`, a page in `src/pages/admin/`, colocated `*.test.ts(x)`, and a real route in `src/router.tsx`. Konten Website is a tree — `src/features/konten/*` + `src/pages/admin/konten/*` (overview + one page per public navbar tab); `router.tsx` maps tab → page through its `CONTENT_PAGES` record and **throws at startup** if a `PUBLIC_NAV_LINKS` tab has no page, so add a page whenever a navbar tab is added.
- **Database:** 26 migrations (`supabase/migrations/0001–0026`), RLS on every table, seeds `0012` + `0014–0016` + `0019` (fee types, two months of SPP invoices, mixed payments, a fourth PPDB applicant) + `0023` (Step 7 content, announcements, academic years, contact messages), `0017_public_site_stats.sql` (the aggregate RPC that feeds Beranda), `0018_admissions_conversion.sql` (`admissions.student_id`, so PPDB → Santri conversion stays idempotent), `0022_branding_storage.sql` (public `branding` bucket for the logo), `0025_website_images_storage.sql` (public `website-images` bucket) and `0026_optimize_seed_images.sql` (seeded covers retargeted to smaller WebP, self-checked). All 26 are applied to the cloud project `krnzemnhialpyefqyzfh`; apply new ones with `npm run db:push`.
- **Seeds are self-checking:** every seed migration ends with a `do $$ … raise exception … $$` block so a bad join key fails the migration instead of silently seeding zero rows. Keep that pattern.
- **Deploy:** Vercel project `salsabil-sinna` — every push to `main` auto-deploys (`vercel --prod --yes` from the CLI). `vercel.json` carries the SPA rewrite (`/(.*)` → `/index.html`). Build-time env `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY` are set in Vercel; the Vercel↔Supabase Storage link also injects server-only `STORAGE_*` vars into local `.env.local` — never rename the client vars to those names. Web Analytics still needs one dashboard toggle (Project → Web Analytics → Enable). The deployable is the static `vite build` output — Vercel serves it as-is, there is no server-side component.
- **Cloud accounts:** `npm run user:create -- --email <email> --role <admin|ustadz|wali_santri> --name "<Nama>"` targets the linked cloud project. Idempotent; password via `SMIS_NEW_PASSWORD` or `--password-stdin`; use real, individual addresses and never a shared dev password.
- **Open issues** on `ridhoauliama97/salsabil-sinaa`: #1 pgTAP for seeds (parked — this workflow has no local stack), #2 live cloud probes (list shapes pass via `db:cloud:queries`; auth pass pending), #3 e2e for Step 5, **#4 known bug — Hafalan's halaqah filter only lists halaqahs present in current data**, #9 real school logo (the mechanism is ready: upload it in Pengaturan and the DB URL wins over the bundled placeholder; the issue closes once the owner supplies the file).
- `../salsabil-sinaa.zip` is a discarded prototype — **do not copy code from it**. Decisions already made (do not re-litigate): fresh Vite scaffold; ESLint + Prettier + Vitest.
- Supabase agent skills are installed under `.agents/skills/`; load `supabase-postgres-best-practices` before writing migrations or RLS policies.

## Commands

| Task                     | Command                                                                                 |
| ------------------------ | --------------------------------------------------------------------------------------- |
| dev server               | `npm run dev` (all interfaces; port from `PORT` in `.env`)                              |
| typecheck                | `npm run typecheck`                                                                     |
| lint / format            | `npm run lint` · `npm run format:check` (fix: `lint:fix`, `format`)                     |
| tests                    | `npm test` (single run) · `npm run test:watch` · `npm run test -- <file>`               |
| all app gates            | `npm run verify` = lint → typecheck → test → build                                      |
| push migrations to cloud | `npm run db:push`                                                                       |
| cloud project probe      | `npm run db:cloud:check` (+ `SMIS_ADMIN_EMAIL`/`SMIS_ADMIN_PASSWORD` for the auth pass) |
| cloud query-shape probe  | `npm run db:cloud:queries` (replays every query shape against the linked project)       |
| create login account     | `npm run user:create -- …`                                                              |
| add a shadcn component   | `npx shadcn@2.10.0 add <name>`                                                          |

- `npm test` is Vitest in non-watch mode, so it is safe in verification. **Never add a skip flag to get green.**
- `npm run db:cloud:queries` is the only check that catches request shapes PostgREST refuses at runtime — unit tests pin strings, not acceptance. The Materi search, the old Tagihan search and the Absensi list were all broken against the live project while lint, typecheck, tests and build stayed green. Run it (anon key from `.env`) after touching any `api.ts` query.
- Supabase CLI is pinned as a devDependency — prefer the `npm run db:*` scripts over `npx supabase@latest`, which can drift and re-download the binary.
- After `shadcn add sonner`, re-check `src/components/ui/sonner.tsx`: upstream imports `next-themes`, ours has been rewritten to read the local `ThemeProvider`.
- Optional browser check of the Santri list query (needs `pip install playwright` + the dev server). Run it after changing an admin list query:

  ```bash
  python "C:/Users/Hexoda/.agents/skills/webapp-testing/scripts/with_server.py" \
    --server "npm run dev -- --port 5199" --port 5199 -- python scripts/e2e-santri.py
  ```

  Port 5173 is not free on this machine (another app holds it), so always pass `--port 5199` — otherwise `with_server.py` reports "ready" against the wrong app. The script proved the `classes.units.code` filter was a silent no-op that no unit/type test could see. The admin layout has its own search box, so it targets the table's `Cari santri…` input, not `input[type="search"]`.

## Supabase / PostgREST / SQL gotchas

- **Never filter through a doubly-nested embed.** `.eq("classes.units.code", "MDA")` returned all rows with **no error** — PostgREST silently ignores it. Resolve the first hop (unit → class ids) and filter a real column: `listStudents` takes `classIds` and does `.in("class_id", ids)`. Same trap for `units.code` on the `classes` query.
- A filter on a relation missing from the SELECT fails with `PGRST108`; a filter on a _to-many_ embed only restricts parent rows with `!inner` (`halaqah_members!inner ( halaqah_id )` + `.eq(...)`). `listStudents` appends that embed only when the halaqah filter is active.
- **A dotted embed path inside `or=()` is rejected with `PGRST100`.** `or=(students.full_name.ilike.…)` 400s on the cloud PostgREST, so a search that spans an embed resolves the embedded rows to ids first and ORs a real column (`student_id.in.(…)`) — see `src/lib/postgrest.ts` (`SEARCH_ID_LIMIT`, `escapeLogicTreeTerm`) and the Santri/Absensi/Hafalan/Materi/Tagihan searches. A comma or parenthesis inside an `or=()` value breaks the logic tree the same way, hence the escaping helper. A dotted _filter_ outside the logic tree (`.eq("halaqah_members.halaqah_id", …)`) is fine.
- **Two foreign keys to the same table make an embed ambiguous (`PGRST201`).** `attendances` points at `teachers` twice (`teacher_id`, `recorded_by`), so that embed must name its FK: `teachers!teacher_id ( id, full_name )`. Check the FK count before embedding a relation.
- **supabase-js strips every whitespace character out of the `select` value** before sending it, so line breaks and spaces inside a select literal are cosmetic — and a raw-fetch probe tests a request the app never makes. Build probe queries with supabase-js (`scripts/check-queries.mjs`).
- **Every embedded relation comes back as an array, nested ones included** (`classes.units` is `[…]`). Normalise with the local `one()` helper in each `api.ts` instead of casting.
- `supabase` is intentionally `SupabaseClient` without generated `Database` types (columns are `any`), so map rows explicitly in `api.ts`.
- `anon` (publishable key) legitimately gets `200 []` for `students`, `guardians`, `halaqah`, `invoices`, `audit_logs` — that is RLS working. Only `PGRST205` means a table is missing. Do not loosen RLS to "fix" it; verify with a signed-in session via `npm run db:cloud:check` with credentials.
- **Cloud is the only environment** — there is no local Supabase stack to rehearse in. Validate a migration by pushing it (`npm run db:push`): `auth.users`, `auth.uid()` and the `anon`/`authenticated` roles exist only on the real stack, and every seed ends in a self-check block that raises instead of seeding zero rows. Follow up with `npm run db:cloud:check` and, after touching a list query, `npm run db:cloud:queries`.
- Raw `insert into auth.users` needs two extras (both handled by `scripts/create-user.mjs`): an `auth.identities` row (GoTrue looks it up on sign-in; missing → `500 Database error querying schema`) and `confirmation_token` / `recovery_token` / `email_change_token_new` / `email_change` set to `''`, not NULL (GoTrue scans them into Go strings → `converting NULL to string is unsupported`).
- Seed SQL: `time` literals in a `VALUES` list infer as `text` — cast `::time` when comparing or inserting into a `time` column (SQLSTATE 42883 / 42804; only the real `db:push` caught this).
- Seed SQL: `row_number()` and `count()` return `bigint`, and Postgres has no `date + bigint` operator (SQLSTATE 42883) — cast the arithmetic, e.g. `base_date + (rn % 5 + 3)::int`.
- Seed SQL: website tables mix types — list columns (`profile`, `mission`, `objectives`, `requirements`, `documents`, `highlights`, `features`, `body`) are `text[]`, structured ones (`history`, `leadership`, `facilities`, `values`, `flow`, `faq`) are `jsonb`. Write lists as `array['a','b']::text[]`; `'[…]'::jsonb` into `text[]` fails with 42804.
- Seed SQL: a `from (values …) join …` insert can write **zero rows without raising** (0012 once linked `'RA-A'` to `'Kelas A'`). Always end with a self-check block. And never derive a join key from a list of the other column's values — use an explicit `(a, b)` pair list. A trailing comma on the last VALUES row is a syntax error reported at the closing `)`, far from the cause.

## App code gotchas

- **Numbers in forms are edited as strings**, refined `/^\d+$/`, and converted once in `to*Input`. `z.coerce.number()` breaks `zodResolver` type inference (zod v4 + RHF v7) and `{ invalid_type_error }` is not valid API there. RHF captures its resolver once, so a schema that depends on async data (surah → `ayah_count`) must live behind a `useRef` read by a stable resolver wrapper.
- **TanStack Query v5 rejects `undefined` from a `queryFn`** — return `null` for "not found"; resolving `undefined` puts the query into an error state and `isSuccess` never flips.
- `DataTable` has a `manual` mode for server-side pagination: it never filters, sorts or slices; the parent owns page/sort/search state, and search text only reaches it through `onSearchChange`.
- **Never emit from a debounced input's event handler.** `SearchInput.clear()` only resets its draft and lets the debounce emit; emitting synchronously rewrites `lastEmitted` and the `value → draft` sync restores the text the user just cleared. Regression tests pin both orderings — don't "optimise" the clear path.
- SEO: React 19 hoists `<title>`/`<meta>`/`<link>` into `<head>`, and `@/components/shared/seo` relies on that. Do not add react-helmet.
- Fonts are self-hosted via `@fontsource`; Plus Jakarta Sans loads eagerly from `main.tsx`, Amiri is dynamically imported by `src/lib/fonts.ts` (`.arabic` class, RTL) and used only where Arabic *is* the content — the landing hero deliberately uses the platform face via `font-arabic-system`, so no Arabic font download sits on the LCP path (SPEC §7).
- **No component may import `@/content/*` directly** — go through the `@/lib/content-api` hooks. `src/content/*` is only the fallback used when `supabaseReady === false`; it holds owner-vetted short strings (see "Content limitation" below).
- CSV exports (`src/lib/csv.ts`): write the Excel BOM as the escape `"\uFEFF"` in source (a literal BOM trips `no-irregular-whitespace`), and `escapeCell` prefixes `'` to cells starting `=`, `+`, `-`, `@` (formula injection — covered by tests).
- Auth: `AuthProvider` **derives** `loading` from (session read, roles + `profiles.is_active` known for the current user id) — supabase-js fires `TOKEN_REFRESHED` ~hourly, on tab refocus and for cross-tab broadcasts, and toggling a `loading` flag on those events froze `RoleGuard` on `Memuat…` with nothing left to clear it (until a manual reload). `RoleGuard` still waits through the role lookup, so a fresh sign-in is not bounced to `/`, and `/login` redirects an already-signed-in visitor. Pinned by `src/components/auth/auth-provider.test.tsx` + `src/pages/login.test.tsx`.

## Testing, build & toolchain gotchas

- **CSS `@apply` mistakes only surface at build time** — Vitest never runs PostCSS. A class applying a utility Tailwind already generates from the same name (e.g. `.font-arabic` applying `font-arabic`) builds as a circular-dependency error while lint and tests stay green. The Arabic helper is `.arabic` for that reason. Always finish with `npm run verify`, which includes the build.
- Avoid wall-clock assertions: tests run on real timers, so "the callback was never called" only holds if the action beats the debounce. Assert the timing-independent invariant instead (e.g. "the last value the parent saw is the cleared one"). Flaky tests here have always been over-strict assertions, not product bugs — check which before changing behaviour.
- jsdom stubs live in `src/test/setup.ts` (`matchMedia`, `scrollIntoView`, `ResizeObserver` — Radix needs the last one). Add a stub there rather than per test.
- `vite.config.ts`: `manualChunks` must be the function form (Vite 8 / Rollup 5 dropped the object shorthand), `@tanstack` is matched before `react`, and `loadEnv` is imported from `vite` — `vitest/config` does not export it.
- The `inlineCss` plugin *deletes* the stylesheet asset, so `build.cssCodeSplit` must stay `false`: with per-chunk CSS the dynamic chunks keep a `__vite__mapDeps` preload entry pointing at the deleted file, and both `vite preview` and Vercel answer that request with `index.html` (SPA fallback) — one stray full-page fetch per lazy chunk. Check `grep -ao "assets/[a-z0-9-]*\.css" dist/assets/*.js` returns nothing after touching the CSS pipeline.
- Node here is v25.9.0, which Vite/Vitest/jsdom do not declare support for (`EBADENGINE` warnings on install). Everything passes today; if tooling misbehaves oddly, switch Node via a version manager first.
- TypeScript is pinned to 5.9.x on purpose (typescript-eslint 8.x and the shadcn v2 CLI do not support TS 7). Do not bump casually.
- Pins that must not drift: `shadcn@2.10.0` (last Tailwind-v3 CLI); `tailwind.config` stays a `.js` file (shadcn's preflight only recognises JS configs; ours is ESM with a JSDoc `@type`); single `tsconfig.json` with no project references (the split layout hides `compilerOptions.paths` from shadcn's alias detection); `src/components/ui/**` is vendored shadcn source (eslint exempts it — fix our files instead).

## Environment & machine gotchas

- Env: only `VITE_SUPABASE_URL` plus `VITE_SUPABASE_PUBLISHABLE_KEY` (preferred) or legacy `VITE_SUPABASE_ANON_KEY`. `.env` (gitignored) holds the cloud/production project; `.env.example` is the committed template. Vite loads `.env` in every mode including `build`, so a deploy must supply these as build-time env vars. Gate every Supabase feature on `supabaseReady` so the app still boots without credentials.
- **Never put `NODE_ENV` in `.env`** — Vite honours it, and `NODE_ENV=development` makes `npm run build` a development build (vendor chunk 303 → 497 kB, gzip 96 → 153 kB), blowing SPEC §7's budgets.
- Port 5173 is not available on this machine (another app holds it); the dev server binds all interfaces (`server.host = true`) and silently takes the next free port. Pass an explicit port for browser automation (`--port 5199` for the e2e script).
- Shell is Git Bash (MSYS): it rewrites `/tmp/...` arguments into Windows paths — export `MSYS_NO_PATHCONV=1` when a tool must receive the literal path. `UID` is read-only in this shell; use another variable name for UUIDs.

## Conventions

- `/src` root; alias `@/* -> src/*` in both `vite.config.ts` and `tsconfig.json`.
- Design tokens are CSS variables in `src/index.css` and are the only source of colour — no hex or `hsl()` literals in components.
- Vocabulary: **Santri** (never "murid"), **Ustadz/Ustadzah**, **Musyrif**, **Wali Santri**, **Halaqah**; units expand as RA / Raudhatul Athfal, TPA, MDA / Madrasah Diniyah Awaliyah. User-facing numbers use Indonesian formatting.
- Keep DB access inside `src/features/<module>/api.ts` — no `supabase.from` calls sprinkled through components.
- Keep this file current: when a gotcha is fixed or a decision changes, amend or delete its entry instead of appending a dated changelog line.

## Content limitation (read before writing any copy)

Authoring long-form Indonesian prose here has repeatedly produced corrupted output — stray tokens, spliced fragments, and literal `.slice(0, 0) +` artefacts appearing mid-string. Short labels, headings, and noun phrases have been reliable; multi-sentence paragraphs and first-person testimonial quotes have not.

- Keep seed content to short strings: labels, noun phrases, bullet lists.
- `Testimonial` is modelled as `highlight`, not `quote`, for this reason.
- Longer copy belongs in the admin `/admin/konten/*` module (built in Step 7) or comes from the owner.
- After editing anything under `src/content/`, scan before trusting it:
  `rg -n --pcre2 '[\x{0590}-\x{05FF}\x{2E80}-\x{9FFF}\x{0400}-\x{04FF}]|slice\(0, *0\)' src/content/`
  must return no matches.
