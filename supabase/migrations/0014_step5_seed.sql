-- 0014_step5_seed.sql — seed data for Step 5 modules (SPEC §5.6, §5.8, §5.9)
--
-- The Step 4 seed covered people and groups; the Hafalan, Absensi and Jadwal
-- modules need their transactional data: a weekly timetable, five days of
-- attendance, and sample setoran plus hafalan targets.
--
-- Idempotent: every insert guards itself with `on conflict ... do nothing`
-- (unique constraints exist) or an explicit `not exists` join (tables without
-- a natural key), so re-running never duplicates a row.

-- ---------------------------------------------------------------------------
-- Jadwal mingguan
--
-- One teaching slot per unit per weekday (morning for RA, late morning for
-- TPA, afternoon for MDA), plus halaqah subuh every day and murojaah on
-- Saturday. All resources are disjoint per slot on purpose: the conflict
-- trigger from 0006 must accept every row here.
-- ---------------------------------------------------------------------------
insert into public.schedules
  (title, unit_id, class_id, halaqah_id, teacher_id, day_of_week, start_time, end_time, room, academic_year_id)
select s.title, u.id, c.id, h.id, t.id, s.day_of_week, s.start_time::time, s.end_time::time, s.room, ay.id
from (values
  -- RA: pagi 07.30–09.00, Senin–Jumat
  ('Diniyah RA',   'RA',  'Kelas A', null, 'Ustadz Fajar Setiawan, S.Pd.', 1, '07:30', '09:00', 'Ruang RA-1'),
  ('Tahfiz RA',    'RA',  'Kelas B', null, 'Ustadz Fajar Setiawan, S.Pd.', 2, '07:30', '09:00', 'Ruang RA-2'),
  ('Diniyah RA',   'RA',  'Kelas A', null, 'Ustadz Fajar Setiawan, S.Pd.', 3, '07:30', '09:00', 'Ruang RA-1'),
  ('Tahfiz RA',    'RA',  'Kelas B', null, 'Ustadz Fajar Setiawan, S.Pd.', 4, '07:30', '09:00', 'Ruang RA-2'),
  ('Diniyah RA',   'RA',  'Kelas A', null, 'Ustadz Fajar Setiawan, S.Pd.', 5, '07:00', '08:30', 'Ruang RA-1'),
  -- TPA: 09.30–11.00, Senin–Jumat
  ('Diniyah TPA',  'TPA', 'Kelas A', null, 'Ustadzah Ratna Kumala, S.Pd.', 1, '09:30', '11:00', 'Ruang TPA-1'),
  ('Tahfiz TPA',   'TPA', 'Kelas B', null, 'Ustadzah Ratna Kumala, S.Pd.', 2, '09:30', '11:00', 'Ruang TPA-2'),
  ('Diniyah TPA',  'TPA', 'Kelas A', null, 'Ustadzah Ratna Kumala, S.Pd.', 3, '09:30', '11:00', 'Ruang TPA-1'),
  ('Tahfiz TPA',   'TPA', 'Kelas B', null, 'Ustadzah Ratna Kumala, S.Pd.', 4, '09:30', '11:00', 'Ruang TPA-2'),
  ('Diniyah TPA',  'TPA', 'Kelas A', null, 'Ustadzah Ratna Kumala, S.Pd.', 5, '09:00', '10:30', 'Ruang TPA-1'),
  -- MDA: 13.00–14.30, Senin–Jumat
  ('Diniyah MDA',  'MDA', 'Kelas A', null, 'Ustadz Dedi Kurniawan, S.Ag.', 1, '13:00', '14:30', 'Ruang MDA-1'),
  ('Tahfiz MDA',   'MDA', 'Kelas B', null, 'Ustadz Dedi Kurniawan, S.Ag.', 2, '13:00', '14:30', 'Ruang MDA-2'),
  ('Diniyah MDA',  'MDA', 'Kelas A', null, 'Ustadz Dedi Kurniawan, S.Ag.', 3, '13:00', '14:30', 'Ruang MDA-1'),
  ('Tahfiz MDA',   'MDA', 'Kelas B', null, 'Ustadz Dedi Kurniawan, S.Ag.', 4, '13:00', '14:30', 'Ruang MDA-2'),
  ('Diniyah MDA',  'MDA', 'Kelas A', null, 'Ustadz Dedi Kurniawan, S.Ag.', 5, '12:30', '14:00', 'Ruang MDA-1'),
  -- Halaqah subuh: Ahad–Kamis 04.30–06.00, satu slot per halaqah
  ('Halaqah Subuh Al-Fath', 'RA',  null, 'Halaqah Al-Fath', 'Ustadz Hj. Ahmad Fauzan, S.Pd.I.', 0, '04:30', '06:00', 'Ruang 1'),
  ('Halaqah Subuh Al-Fath', 'RA',  null, 'Halaqah Al-Fath', 'Ustadz Hj. Ahmad Fauzan, S.Pd.I.', 1, '04:30', '06:00', 'Ruang 1'),
  ('Halaqah Subuh Al-Fath', 'RA',  null, 'Halaqah Al-Fath', 'Ustadz Hj. Ahmad Fauzan, S.Pd.I.', 2, '04:30', '06:00', 'Ruang 1'),
  ('Halaqah Subuh Al-Fath', 'RA',  null, 'Halaqah Al-Fath', 'Ustadz Hj. Ahmad Fauzan, S.Pd.I.', 3, '04:30', '06:00', 'Ruang 1'),
  ('Halaqah Subuh Al-Fath', 'RA',  null, 'Halaqah Al-Fath', 'Ustadz Hj. Ahmad Fauzan, S.Pd.I.', 4, '04:30', '06:00', 'Ruang 1'),
  ('Halaqah Subuh An-Nur',  'TPA', null, 'Halaqah An-Nur',  'Ustadz Muhammad Rijal, S.H.I.',   0, '04:30', '06:00', 'Ruang 2'),
  ('Halaqah Subuh An-Nur',  'TPA', null, 'Halaqah An-Nur',  'Ustadz Muhammad Rijal, S.H.I.',   1, '04:30', '06:00', 'Ruang 2'),
  ('Halaqah Subuh An-Nur',  'TPA', null, 'Halaqah An-Nur',  'Ustadz Muhammad Rijal, S.H.I.',   2, '04:30', '06:00', 'Ruang 2'),
  ('Halaqah Subuh An-Nur',  'TPA', null, 'Halaqah An-Nur',  'Ustadz Muhammad Rijal, S.H.I.',   3, '04:30', '06:00', 'Ruang 2'),
  ('Halaqah Subuh An-Nur',  'TPA', null, 'Halaqah An-Nur',  'Ustadz Muhammad Rijal, S.H.I.',   4, '04:30', '06:00', 'Ruang 2'),
  ('Halaqah Subuh Al-Huda', 'MDA', null, 'Halaqah Al-Huda', 'Ustadzah Nurul Hidayah, S.Ag.',   0, '04:30', '06:00', 'Ruang 3'),
  ('Halaqah Subuh Al-Huda', 'MDA', null, 'Halaqah Al-Huda', 'Ustadzah Nurul Hidayah, S.Ag.',   1, '04:30', '06:00', 'Ruang 3'),
  ('Halaqah Subuh Al-Huda', 'MDA', null, 'Halaqah Al-Huda', 'Ustadzah Nurul Hidayah, S.Ag.',   2, '04:30', '06:00', 'Ruang 3'),
  ('Halaqah Subuh Al-Huda', 'MDA', null, 'Halaqah Al-Huda', 'Ustadzah Nurul Hidayah, S.Ag.',   3, '04:30', '06:00', 'Ruang 3'),
  ('Halaqah Subuh Al-Huda', 'MDA', null, 'Halaqah Al-Huda', 'Ustadzah Nurul Hidayah, S.Ag.',   4, '04:30', '06:00', 'Ruang 3'),
  -- Murojaah bersama: Sabtu 15.30–17.00, satu slot per halaqah
  ('Murojaah Al-Fath', 'RA',  null, 'Halaqah Al-Fath', 'Ustadz Hj. Ahmad Fauzan, S.Pd.I.', 6, '15:30', '17:00', 'Ruang 1'),
  ('Murojaah An-Nur',  'TPA', null, 'Halaqah An-Nur',  'Ustadz Muhammad Rijal, S.H.I.',   6, '15:30', '17:00', 'Ruang 2'),
  ('Murojaah Al-Huda', 'MDA', null, 'Halaqah Al-Huda', 'Ustadzah Nurul Hidayah, S.Ag.',   6, '15:30', '17:00', 'Ruang 3')
) as s(title, unit_code, class_name, halaqah_name, teacher_name, day_of_week, start_time, end_time, room)
join public.units u on u.code = s.unit_code
join public.academic_years ay on ay.is_active
left join public.classes c on c.unit_id = u.id and c.academic_year_id = ay.id and c.name = s.class_name
left join public.halaqah h on h.name = s.halaqah_name
left join public.teachers t on t.full_name = s.teacher_name
where not exists (
  select 1 from public.schedules js
  where js.title = s.title and js.day_of_week = s.day_of_week
    -- VALUES literals infer as text; cast to the column's time type or the
    -- comparison fails with "operator does not exist: time = text".
    and js.start_time = s.start_time::time
);

-- ---------------------------------------------------------------------------
-- Absensi: lima hari kerja terakhir
--
-- Santri aktif per kelas dan semua ustadz aktif. Status bervariasi secara
-- deterministik (modulo) sehingga recap punya angka hadir/izin/sakit/alpha.
-- ---------------------------------------------------------------------------
insert into public.attendances (attendance_date, kind, student_id, class_id, status)
select work.d, 'santri', st.id, st.class_id,
  case ((substring(st.nis from 3)::int + row_number() over (partition by st.id order by work.d)) % 7)
    when 0 then 'izin'::public.attendance_status
    when 1 then 'sakit'::public.attendance_status
    when 2 then 'alpha'::public.attendance_status
    else 'hadir'::public.attendance_status
  end
from public.students st
cross join lateral (
  select g.d::date as d
  from generate_series(current_date - 9, current_date, interval '1 day') as g(d)
  where extract(dow from g.d) between 1 and 5
  order by g.d desc
  limit 5
) work
where st.status = 'aktif'
on conflict (attendance_date, student_id) do nothing;

insert into public.attendances (attendance_date, kind, teacher_id, status)
select work.d, 'ustadz', t.id,
  case (row_number() over (partition by t.id order by work.d) % 9)
    when 7 then 'sakit'::public.attendance_status
    when 8 then 'izin'::public.attendance_status
    else 'hadir'::public.attendance_status
  end
from public.teachers t
cross join lateral (
  select g.d::date as d
  from generate_series(current_date - 9, current_date, interval '1 day') as g(d)
  where extract(dow from g.d) between 1 and 5
  order by g.d desc
  limit 5
) work
where t.is_active
on conflict (attendance_date, teacher_id) do nothing;

-- ---------------------------------------------------------------------------
-- Setoran hafalan: contoh per unit
--
-- RA menyetor juz 30 (surah pendek), TPA campuran juz 30 dan Al-Fatihah,
-- MDA Al-Baqarah. record_date bervariasi 1–3 hari ke belakang.
-- ---------------------------------------------------------------------------
insert into public.memorization_records
  (student_id, halaqah_id, surah_id, type, quality, from_ayah, to_ayah, juz, record_date)
select hm.student_id, hm.halaqah_id, v.surah_id,
       v.type::public.memorization_type, v.quality::public.memorization_quality,
       v.from_ayah, v.to_ayah, v.juz,
       -- Varies the date deterministically per surah (1–3 days back) so the
       -- recap view has something to aggregate without window-function
       -- correlation tricks inside the NOT EXISTS guard below.
       current_date - (v.surah_id % 3) - 1
from public.halaqah_members hm
join public.students st on st.id = hm.student_id
join public.classes cl on cl.id = st.class_id
join public.units u on u.id = cl.unit_id
cross join (values
  ('RA',  1,   1, 7,  'ziyadah',  'lancar', 1),
  ('RA',  114, 1, 6,  'ziyadah',  'lancar', 1),
  ('RA',  113, 1, 5,  'murojaah', 'cukup',  1),
  ('TPA', 112, 1, 4,  'ziyadah',  'lancar', 1),
  ('TPA', 110, 1, 3,  'ziyadah',  'lancar', 1),
  ('TPA', 1,   1, 7,  'murojaah', 'lancar', 1),
  ('MDA', 2,   1, 10, 'ziyadah',  'lancar', 1),
  ('MDA', 114, 1, 6,  'murojaah', 'cukup',  1),
  ('MDA', 1,   1, 7,  'murojaah', 'lancar', 1)
) as v(unit_code, surah_id, from_ayah, to_ayah, type, quality, juz)
where u.code = v.unit_code
  and not exists (
    select 1 from public.memorization_records mr
    where mr.student_id = hm.student_id
      and mr.surah_id = v.surah_id
      and mr.record_date = current_date - (v.surah_id % 3) - 1
  );

-- ---------------------------------------------------------------------------
-- Target hafalan: per halaqah ( sesuai unit) dan untuk beberapa santri
-- ---------------------------------------------------------------------------
insert into public.memorization_targets (halaqah_id, target_juz, due_date, academic_year_id)
select h.id,
  case u.code when 'RA' then 3 when 'TPA' then 5 else 10 end,
  ay.end_date, ay.id
from public.halaqah h
join public.units u on u.id = h.unit_id
join public.academic_years ay on ay.is_active
where not exists (select 1 from public.memorization_targets mt where mt.halaqah_id = h.id);

insert into public.memorization_targets (student_id, target_juz, due_date, academic_year_id)
select st.id, x.target_juz, ay.end_date, ay.id
from public.students st
join public.academic_years ay on ay.is_active
join (values
  ('007', 1),
  ('008', 2),
  ('014', 3),
  ('015', 2),
  ('021', 4)
) as x(nis, target_juz) on x.nis = st.nis
where st.status = 'aktif'
  and not exists (select 1 from public.memorization_targets mt where mt.student_id = st.id);

-- ---------------------------------------------------------------------------
-- Seed self-check
--
-- Every insert above is join-driven; a wrong join key would silently write
-- zero rows. These checks turn that into a migration failure.
-- ---------------------------------------------------------------------------
do $$
declare
  v_schedules integer;
  v_attendances integer;
  v_records integer;
  v_targets integer;
begin
  select count(*) into v_schedules from public.schedules;
  select count(*) into v_attendances from public.attendances;
  select count(*) into v_records from public.memorization_records;
  select count(*) into v_targets from public.memorization_targets;

  if v_schedules = 0 then
    raise exception 'Seed gagal: tidak ada jadwal yang ter-insert (cek join ke classes/teachers/halaqah)';
  end if;
  if v_attendances = 0 then
    raise exception 'Seed gagal: tidak ada absensi yang ter-insert (cek join ke students/teachers)';
  end if;
  if v_records = 0 then
    raise exception 'Seed gagal: tidak ada setoran hafalan yang ter-insert (cek join halaqah_members)';
  end if;
  if v_targets = 0 then
    raise exception 'Seed gagal: tidak ada target hafalan yang ter-insert';
  end if;
end
$$;
