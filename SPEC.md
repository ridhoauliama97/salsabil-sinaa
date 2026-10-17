# SPEC — Rumah Tahfiz Qur'an Salsabil Sinaa

Owner-authored requirements for this app: tech stack, design system, public website,
auth & roles, the 17 admin modules, database, performance budgets, UX rules and the
delivery order.

Delivery status and the current gate live in [AGENTS.md](./AGENTS.md). Build only the
step the owner asks for.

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
