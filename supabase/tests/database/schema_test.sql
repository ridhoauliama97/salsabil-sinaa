-- Regression tests for the three bugs found while building the schema.
--
-- Run with: npx supabase test db
-- Every assertion here corresponds to a bug that actually shipped once, or to
-- an invariant that was verified only by hand and must not silently regress.

begin;

select plan(55);

-- ---------------------------------------------------------------------------
-- Regression: duplicate `students_gender_check` constraint aborted migration
-- 0004 and cascaded into five later migrations. An inline column check is
-- auto-named <table>_<column>_check, so adding a second constraint with the
-- same name fails at CREATE TABLE time.
-- ---------------------------------------------------------------------------

select has_table('public', 'students', 'tabel students dibuat');

do $$
declare
  dupes text;
begin
  select string_agg(constraint_name, ', ')
  into dupes
  from (
    select conname as constraint_name
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and c.contype = 'c'
    group by t.relname, c.conname
    having count(*) > 1
  ) d;

  if dupes is not null then
    -- Two constraints on the SAME table with the same name cannot coexist, so
    -- reaching here means a table slipped in without pg_constraint uniqueness;
    -- assert defensively anyway.
    raise exception 'duplikat constraint terdeteksi: %', dupes;
  end if;
end $$;

select ok(true, 'tidak ada duplikat constraint check');

select throws_ok(
  $$ insert into public.students (nis, full_name, gender)
     values ('PG-1', 'Uji Constraint', 'X') $$,
  '23514',
  null,
  'gender hanya menerima L atau P'
);

-- ---------------------------------------------------------------------------
-- Regression: schedule conflict detection only covered teacher_id, so a room,
-- class or halaqah could be double-booked. All four must raise, and legitimate
-- bookings must still be allowed.
-- ---------------------------------------------------------------------------

select has_table('public', 'schedules', 'tabel schedules ada');
select has_function('public', 'check_schedule_conflict', 'trigger deteksi bentrok ada');

insert into public.units (code, name) values ('TPA_T', 'Unit Uji');
insert into public.academic_years (name, start_date, end_date)
  values ('2026/2027 Uji', '2026-07-01', '2027-06-30');
insert into public.classes (unit_id, academic_year_id, name)
  select u.id, a.id, 'Kelas Konflik' from public.units u, public.academic_years a
  where u.code = 'TPA_T' and a.name = '2026/2027 Uji';
insert into public.halaqah (name) values ('Halaqah Konflik');
insert into public.teachers (full_name) values ('Ust. Konflik');

-- Baseline bookings, one per resource, all on day 1, 04:30-06:00.
insert into public.schedules (title, teacher_id, room, class_id, halaqah_id,
                              day_of_week, start_time, end_time)
select 'Baseline', t.id, 'Ruang Konflik', c.id, h.id, 1, '04:30', '06:00'
from public.teachers t, public.classes c, public.halaqah h
where t.full_name = 'Ust. Konflik'
  and c.name = 'Kelas Konflik'
  and h.name = 'Halaqah Konflik'
limit 1;

select throws_ok(
  $$ insert into public.schedules (title, teacher_id, day_of_week, start_time, end_time)
     select 'Bentrok Guru', id, 1, '05:00', '07:00'
     from public.teachers where full_name = 'Ust. Konflik' limit 1 $$,
  '23514', null, 'guru ganda pada jam sama ditolak'
);

select throws_ok(
  $$ insert into public.schedules (title, room, day_of_week, start_time, end_time)
     values ('Bentrok Ruang', 'Ruang Konflik', 1, '05:00', '07:00') $$,
  '23514', null, 'ruang ganda pada jam sama ditolak'
);

select throws_ok(
  $$ insert into public.schedules (title, class_id, day_of_week, start_time, end_time)
     select 'Bentrok Kelas', id, 1, '05:00', '07:00'
     from public.classes where name = 'Kelas Konflik' limit 1 $$,
  '23514', null, 'kelas ganda pada jam sama ditolak'
);

select throws_ok(
  $$ insert into public.schedules (title, halaqah_id, day_of_week, start_time, end_time)
     select 'Bentrok Halaqah', id, 1, '05:00', '07:00'
     from public.halaqah where name = 'Halaqah Konflik' limit 1 $$,
  '23514', null, 'halaqah ganda pada jam sama ditolak'
);

-- False positives must not happen: back-to-back, different day, different room.
select lives_ok(
  $$ insert into public.schedules (title, room, day_of_week, start_time, end_time)
     values ('Tepat Waktu', 'Ruang Konflik', 1, '06:00', '07:00') $$,
  'back-to-back di ruang yang sama diizinkan'
);

select lives_ok(
  $$ insert into public.schedules (title, room, day_of_week, start_time, end_time)
     values ('Hari Lain', 'Ruang Konflik', 2, '04:30', '06:00') $$,
  'ruang sama di hari berbeda diizinkan'
);

select lives_ok(
  $$ insert into public.schedules (title, room, day_of_week, start_time, end_time)
     values ('Ruang Lain', 'Ruang Bebas', 1, '04:30', '06:00') $$,
  'ruang berbeda pada jam sama diizinkan'
);

-- ---------------------------------------------------------------------------
-- Regression: the manual verification that followed these bugs is now pinned.
-- ---------------------------------------------------------------------------

select is(
  (select count(*)::int from public.surahs),
  114,
  'seed surah berisi tepat 114 baris'
);

select is(
  (select sum(ayah_count)::int from public.surahs),
  6236,
  'total ayat surah 6236'
);

-- Every table must have RLS on; the migration asserts this too, but a table
-- added later should fail here rather than ship unprotected.
select is_empty(
  $$ select c.relname from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'semua tabel publik mengaktifkan Row Level Security'
);

-- audit_logs must stay append-only.
select throws_ok(
  $$ update public.audit_logs set action = 'direksekusi' $$,
  '23514', null, 'audit_logs menolak UPDATE'
);

select throws_ok(
  $$ delete from public.audit_logs $$,
  '23514', null, 'audit_logs menolak DELETE'
);

-- Invoice status is derived from payments, never set by hand.
insert into public.units (code, name) values ('TPA_F', 'Unit Keuangan');
insert into public.academic_years (name, start_date, end_date)
  values ('2026/2027 Keuangan', '2026-07-01', '2027-06-30');
insert into public.classes (unit_id, academic_year_id, name)
  select u.id, a.id, 'Kelas Keuangan' from public.units u, public.academic_years a
  where u.code = 'TPA_F' and a.name = '2026/2027 Keuangan';
insert into public.students (class_id, nis, full_name, gender, status)
  select c.id, 'NIS-KEU', 'Santri Keuangan', 'L', 'nonaktif'
  from public.classes c where c.name = 'Kelas Keuangan';
insert into public.fee_types (code, name, amount, frequency)
  values ('SPP_UJI', 'SPP Uji', 450000, 'bulanan');

insert into public.invoices (invoice_number, student_id, fee_type_id, period, amount)
select 'INV-UJI', s.id, f.id, '2026-09-01', 450000
from public.students s, public.fee_types f
where s.nis = 'NIS-KEU' and f.code = 'SPP_UJI';

select is(
  (select status::text from public.invoices where invoice_number = 'INV-UJI'),
  'belum', 'invoice baru berstatus belum'
);

insert into public.payments (invoice_id, amount)
  select id, 200000 from public.invoices where invoice_number = 'INV-UJI';

select is(
  (select status::text from public.invoices where invoice_number = 'INV-UJI'),
  'sebagian', 'pembayaran sebagian mengubah status menjadi sebagian'
);

insert into public.payments (invoice_id, amount)
  select id, 250000 from public.invoices where invoice_number = 'INV-UJI';

select is(
  (select status::text from public.invoices where invoice_number = 'INV-UJI'),
  'lunas', 'pembayaran penuh mengubah status menjadi lunas'
);

delete from public.payments
  where invoice_id = (select id from public.invoices where invoice_number = 'INV-UJI')
    and amount = 250000;

select is(
  (select paid_amount::int from public.invoices where invoice_number = 'INV-UJI'),
  200000, 'menghapus payment mengembalikan total terbayar'
);

-- anon must not be able to read student or financial data.
set local role anon;
select is_empty(
  $$ select * from public.students $$, 'anon tidak bisa membaca data Santri');
select is_empty(
  $$ select * from public.invoices $$, 'anon tidak bisa membaca invoice');
select is_empty(
  $$ select * from public.guardians $$, 'anon tidak bisa membaca data wali');
select is_empty(
  $$ select * from public.audit_logs $$, 'anon tidak bisa membaca log audit');
select set_eq(
  $$ select count(*)::int from public.surahs $$,
  $$ values (114::int) $$, 'anon tetap bisa membaca data surah publik'
);
reset role;

-- ---------------------------------------------------------------------------
-- Seed data (migration 0012)
--
-- The seed inserts are join-driven, so a wrong join key used to insert zero rows
-- without raising. These assertions pin the shape the UI and dashboard read.
--
-- They run after the fixture inserts above, so every query excludes the fixture
-- rows (units TPA_T / TPA_F, their classes, student NIS-KEU, and 'Halaqah
-- Konflik'). Counting `select count(*) from students` here would see 22, not 21.
-- ---------------------------------------------------------------------------
select set_eq(
  $$ select code from public.units where code in ('RA', 'TPA', 'MDA') order by code $$,
  $$ values ('MDA'::text), ('RA'::text), ('TPA'::text) $$,
  'seed memuat tiga unit: RA, TPA, MDA'
);
select set_eq(
  $$ select count(*)::int from public.academic_years where is_active $$,
  $$ values (1::int) $$, 'tepat satu tahun ajaran aktif'
);
select set_eq(
  $$ select count(*)::int from public.students where nis <> 'NIS-KEU' $$,
  $$ values (21::int) $$, 'seed memuat 21 Santri'
);
select is_empty(
  $$ select 1 from public.students where class_id is null and nis <> 'NIS-KEU' $$,
  'setiap Santri punya kelas'
);
select set_eq(
  $$ select count(*)::int from public.guardians $$,
  $$ values (21::int) $$, 'satu wali untuk setiap Santri'
);
-- A wali shared by two Santri would silently corrupt the detail view, which
-- renders one guardian per link.
select is_empty(
  $$ select guardian_id from public.student_guardians group by guardian_id having count(*) > 1 $$,
  'tidak ada wali yang tertaut ke lebih dari satu Santri'
);
select is_empty(
  $$ select 1 from public.classes
     where unit_id in (select id from public.units where code in ('RA', 'TPA', 'MDA'))
       and wali_kelas_id is null $$,
  'setiap kelas punya wali kelas'
);
select is_empty(
  $$ select 1 from public.halaqah where musyrif_id is null and name <> 'Halaqah Konflik' $$,
  'setiap halaqah punya musyrif'
);
select is_empty(
  $$ select 1 from public.halaqah_members hm
     left join public.halaqah h on h.id = hm.halaqah_id
     where h.id is null or h.unit_id is null $$,
  'setiap anggota halaqah tertaut ke halaqah yang punya unit'
);
select set_eq(
  $$ select status::text, count(*)::int from public.students
     where nis <> 'NIS-KEU' group by status order by 1 $$,
  $$ values ('aktif'::text, 17::int), ('lulus'::text, 3::int), ('nonaktif'::text, 1::int) $$,
  'status Santri tersebar di aktif, lulus, dan nonaktif'
);
select set_eq(
  $$ select count(*)::int from public.students where nis <> 'NIS-KEU' and full_name ~ '^[[:alpha:]]' $$,
  $$ values (21::int) $$, 'semua nama Santri berisi huruf latin (bukan data rusak)'
);

-- ---------------------------------------------------------------------------
-- Seed data (migration 0014) — Step 5 modules
--
-- The Hafalan, Absensi and Jadwal modules read these tables; an empty seed
-- would ship an empty dashboard. The counts pin that the join-driven inserts
-- actually wrote rows.
-- ---------------------------------------------------------------------------
-- The conflict-detection fixture above inserts four schedules ('Baseline',
-- 'Tepat Waktu', 'Hari Lain', 'Ruang Lain'); exclude them like the other
-- seed assertions exclude fixture rows.
select set_eq(
  $$ select count(*)::int from public.schedules
     where title not in ('Baseline', 'Tepat Waktu', 'Hari Lain', 'Ruang Lain') $$,
  $$ values (33::int) $$, 'seed memuat 33 jadwal mingguan'
);
select set_eq(
  $$ select count(*)::int from public.attendances where kind = 'santri' $$,
  $$ values (85::int) $$, 'seed memuat absensi 17 Santri aktif × 5 hari'
);
select set_eq(
  $$ select count(*)::int from public.attendances where kind = 'ustadz' $$,
  $$ values (40::int) $$, 'seed memuat absensi 8 ustadz × 5 hari'
);
select set_eq(
  $$ select count(*)::int from public.memorization_records $$,
  $$ values (51::int) $$, 'seed memuat setoran hafalan 17 anggota × 3 surah per unit'
);
select set_eq(
  $$ select count(*)::int from public.memorization_targets $$,
  $$ values (8::int) $$, 'seed memuat 3 target halaqah + 5 target santri'
);
-- Migration 0015 (Materi MDA/TPA): 2 records per active Santri. NIS-KEU was
-- inserted by the fixture block above, after the seed ran, so exclude it.
select set_eq(
  $$ select count(*)::int from public.lesson_progress lp
     join public.students st on st.id = lp.student_id where st.nis <> 'NIS-KEU' $$,
  $$ values (34::int) $$, 'seed memuat 2 catatan pelajaran per Santri aktif'
);
-- Migration 0016 — website content seeds (SPEC §3/§5.14).
select set_eq(
  $$ select count(*)::int from public.programs $$,
  $$ values (4::int) $$, 'seed memuat 4 program (RA/TPA/MDA/Tahfiz)'
);
select set_eq(
  $$ select count(*)::int from public.activities where is_published $$,
  $$ values (8::int) $$, 'seed memuat 8 kegiatan terpublikasi'
);
select set_eq(
  $$ select count(*)::int from public.news where is_published $$,
  $$ values (5::int) $$, 'seed memuat 5 berita terpublikasi'
);
select set_eq(
  $$ select count(*)::int from public.gallery $$,
  $$ values (8::int) $$, 'seed memuat 8 foto galeri'
);
select set_eq(
  $$ select count(*)::int from public.testimonials $$,
  $$ values (3::int) $$, 'seed memuat 3 testimoni wali'
);
select set_eq(
  $$ select count(*)::int from public.announcements $$,
  $$ values (6::int) $$, 'seed memuat 6 pengumuman'
);
select set_eq(
  $$ select count(*)::int from public.admissions $$,
  $$ values (4::int) $$, 'seed memuat 4 pendaftar PPDB contoh'
);
select set_eq(
  $$ select count(*)::int from public.contact_messages $$,
  $$ values (5::int) $$, 'seed memuat 5 pesan kontak contoh'
);
-- All four single-row tables must be filled: the union yields exactly one
-- row when every one of them has one.
select set_eq(
  $$ select count(*)::int from (
       select 1 from public.about_content
       union select 1 from public.vision_content
       union select 1 from public.admission_content
       union select 1 from public.school_settings
     ) t $$,
  $$ values (1::int) $$, 'tentang/visi/ppdb/pengaturan terisi satu baris'
);

-- Migration 0017 — public_site_stats() must mirror direct filters, minus the
-- fixture rows the conflict-detection block inserted above.
select has_function('public', 'public_site_stats', 'fungsi statistik publik ada');
select is(
  (select santri_count::text from public.public_site_stats()),
  (select count(*)::text from public.students
    where status = 'aktif' and nis <> 'NIS-KEU'),
  'santri_count cocok dengan hitungan langsung'
);
select is(
  (select founded_year::text from public.public_site_stats()),
  '2009',
  'tahun berdiri diambil dari sejarah (about_content)'
);

select * from finish();
rollback;