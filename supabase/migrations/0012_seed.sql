-- 0012_seed.sql — realistic Indonesian seed data (SPEC §6)
--
-- Idempotent: re-running never duplicates a row, because each insert keys its
-- conflict clause on the natural identifier.

-- ---------------------------------------------------------------------------
-- Unit pendidikan
-- ---------------------------------------------------------------------------
insert into public.units (code, name, description, min_age, max_age)
values
  ('RA', 'Raudhatul Athfal', 'Pendidikan anak usia dini berbasis tahfiz', 4, 6),
  ('TPA', 'TPA', 'Taman Pendidikan Al-Quran untuk anak', 7, 12),
  ('MDA', 'Madrasah Diniyah Awaliyah', 'Pendidikan diniyah untuk remaja', 13, 18)
on conflict (code) do nothing;

-- ---------------------------------------------------------------------------
-- Tahun ajaran
-- ---------------------------------------------------------------------------
insert into public.academic_years (name, start_date, end_date, is_active)
values
  ('2024/2025', date '2024-07-01', date '2025-06-30', false),
  ('2025/2026', date '2025-07-01', date '2026-06-30', true)
on conflict (name) do nothing;

-- ---------------------------------------------------------------------------
-- Ustadz, Ustadzah dan staf
--
-- user_id stays NULL: most staff have no portal login yet.
-- ---------------------------------------------------------------------------
insert into public.teachers (user_id, full_name, gender, phone, photo_url, title, expertise, bio)
values
  (null, 'Ustadz Hj. Ahmad Fauzan, S.Pd.I.', 'L', '081234567801', '', 'Ustadz', array['Tahfiz', 'Tafsir'], 'Pengajar tahfiz juz 1-5'),
  (null, 'Ustadz Muhammad Rijal, S.H.I.', 'L', '081234567802', '', 'Ustadz', array['Tahfiz', 'Hadits'], 'Pembimbing murojaah'),
  (null, 'Ustadz Abdul Karim, M.Pd.I.', 'L', '081234567803', '', 'Ustadz', array['Iqra', 'Tajwid'], 'Fokus Iqra dan makhraj'),
  (null, 'Ustadzah Siti Maryam, S.Pd.I.', 'P', '081234567804', '', 'Ustadzah', array['Tahfiz', 'Akhlak'], 'Pembina akhlak harian'),
  (null, 'Ustadzah Nurul Hidayah, S.Ag.', 'P', '081234567805', '', 'Ustadzah', array['Fiqih', 'Tafsir'], 'Pengajar fiqih MDA'),
  (null, 'Ustadz Fajar Setiawan, S.Pd.', 'L', '081234567806', '', 'Ustadz', array['Bahasa', 'Matematika'], 'Guru kelas RA'),
  (null, 'Ustadzah Ratna Kumala, S.Pd.', 'P', '081234567807', '', 'Ustadzah', array['Bahasa', 'PAI'], 'Guru kelas TPA'),
  (null, 'Ustadz Dedi Kurniawan, S.Ag.', 'L', '081234567808', '', 'Ustadz', array['Fiqih', 'Hadis'], 'Pembina crefiks MDA')
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Kelas untuk tahun ajaran aktif, beserta wali kelas
-- ---------------------------------------------------------------------------
insert into public.classes (unit_id, academic_year_id, name, capacity, wali_kelas_id)
select u.id, ay.id, c.name, c.capacity, t.id
from (values
  ('RA',  'Kelas A', 20, 'Ustadz Fajar Setiawan, S.Pd.'),
  ('RA',  'Kelas B', 20, 'Ustadz Fajar Setiawan, S.Pd.'),
  ('TPA', 'Kelas A', 24, 'Ustadzah Ratna Kumala, S.Pd.'),
  ('TPA', 'Kelas B', 24, 'Ustadzah Ratna Kumala, S.Pd.'),
  ('MDA', 'Kelas A', 28, 'Ustadz Dedi Kurniawan, S.Ag.'),
  ('MDA', 'Kelas B', 28, 'Ustadz Dedi Kurniawan, S.Ag.')
) as c(unit_code, name, capacity, wali_name)
join public.units u on u.code = c.unit_code
join public.academic_years ay on ay.is_active
join public.teachers t on t.full_name = c.wali_name
on conflict (unit_id, academic_year_id, name) do nothing;

-- ---------------------------------------------------------------------------
-- Halaqah tahfiz
-- ---------------------------------------------------------------------------
insert into public.halaqah (name, academic_year_id, musyrif_id, unit_id, capacity, room, is_active)
select h.name, ay.id, t.id, u.id, h.capacity, h.room, true
from (values
  ('Halaqah Al-Fath', 'RA',  'Ustadz Hj. Ahmad Fauzan, S.Pd.I.', 15, 'Ruang 1'),
  ('Halaqah An-Nur',  'TPA', 'Ustadz Muhammad Rijal, S.H.I.',   15, 'Ruang 2'),
  ('Halaqah Al-Huda', 'MDA', 'Ustadzah Nurul Hidayah, S.Ag.',   18, 'Ruang 3')
) as h(name, unit_code, musyrif_name, capacity, room)
join public.units u on u.code = h.unit_code
join public.academic_years ay on ay.is_active
join public.teachers t on t.full_name = h.musyrif_name
on conflict (name) do nothing;
-- ---------------------------------------------------------------------------
-- Santri
--
-- Three rows per class, with a mix of aktif / lulus / nonaktif so the status
-- filter and the dashboard cards have something to show.
-- ---------------------------------------------------------------------------
insert into public.students
  (user_id, class_id, academic_year_id, nis, full_name, nickname, gender,
   birth_place, birth_date, photo_url, address, status, graduation_date, notes)
select null, c.id, ay.id, s.nis, s.full_name, s.nickname, s.gender,
       s.birth_place, s.birth_date, '', s.address, s.status::public.student_status, null, ''
from (values
  ('001', 'Kelas A', 'RA', 'Ahmad Rizky Ramadhan', 'Rizky', 'L', 'Bandung', date '2019-04-12', 'Jl. Cendana No. 12', 'aktif'),
  ('002', 'Kelas A', 'RA', 'Bimo Prasetyo', 'Bimo', 'L', 'Bandung', date '2019-08-03', 'Jl. Melati No. 4', 'aktif'),
  ('003', 'Kelas A', 'RA', 'Citra Anindya', 'Citra', 'P', 'Sumedang', date '2020-01-22', 'Jl. Kenanga No. 7', 'aktif'),
  ('004', 'Kelas B', 'RA', 'Erlangga Saputra', 'Erga', 'L', 'Tasikmalaya', date '2020-03-17', 'Jl. Anggrek No. 3', 'aktif'),
  ('005', 'Kelas B', 'RA', 'Farah Nur Aini', 'Farah', 'P', 'Bandung', date '2019-11-05', 'Jl. Mawar No. 21', 'lulus'),
  ('006', 'Kelas B', 'RA', 'Gilang Ramadhan', 'Gilang', 'L', 'Subang', date '2020-06-09', 'Jl. Flamboyan No. 9', 'nonaktif'),
  ('007', 'Kelas A', 'TPA', 'Hafiz Al Ghifari', 'Hafiz', 'L', 'Bandung', date '2016-02-14', 'Jl. Ciledug No. 1', 'aktif'),
  ('008', 'Kelas A', 'TPA', 'Izzatu Rahmah', 'Izzatu', 'P', 'Cimahi', date '2016-07-30', 'Jl. Teratai No. 8', 'aktif'),
  ('009', 'Kelas A', 'TPA', 'Jafar Shidiq', 'Jafar', 'L', 'Bandung', date '2015-12-01', 'Jl. Peurba No. 2', 'aktif'),
  ('010', 'Kelas B', 'TPA', 'Khoirun Nisa', 'Nisa', 'P', 'Sukabumi', date '2016-05-19', 'Jl. Cikutra No. 5', 'lulus'),
  ('011', 'Kelas B', 'TPA', 'Luqman Hakim', 'Luqman', 'L', 'Bandung', date '2017-03-08', 'Jl. Cibadak No. 6', 'aktif'),
  ('012', 'Kelas B', 'TPA', 'Maryam Salsabila', 'Salsa', 'P', 'Bandung', date '2016-10-25', 'Jl. Cijerah No. 11', 'aktif'),
  ('013', 'Kelas B', 'TPA', 'Naufal Athif', 'Naufal', 'L', 'Tangerang', date '2017-01-11', 'Jl. Cikas No. 4', 'aktif'),
  ('014', 'Kelas A', 'MDA', 'Panji Prasetyo', 'Panji', 'L', 'Bandung', date '2011-06-15', 'Jl. Dago No. 44', 'aktif'),
  ('015', 'Kelas A', 'MDA', 'Qori Abdurrahman', 'Qori', 'L', 'Sumedang', date '2012-09-03', 'Jl. Dipatiukur No. 17', 'aktif'),
  ('016', 'Kelas A', 'MDA', 'Rahmawati Safitri', 'Rahma', 'P', 'Bandung', date '2011-11-27', 'Jl. Eunosulton No. 3', 'aktif'),
  ('017', 'Kelas A', 'MDA', 'Salman Al-Harbi', 'Salman', 'L', 'Bandung', date '2012-02-09', 'Jl. Gandapura No. 9', 'aktif'),
  ('018', 'Kelas B', 'MDA', 'Thariq Maulana', 'Thariq', 'L', 'Cimahi', date '2013-04-21', 'Jl. Guntur No. 22', 'aktif'),
  ('019', 'Kelas B', 'MDA', 'Ummu Kalsum', 'Ummu', 'P', 'Bandung', date '2012-08-14', 'Jl. Haurgeul No. 5', 'aktif'),
  ('020', 'Kelas B', 'MDA', 'Wildan Fathurrahman', 'Wildan', 'L', 'Bandung', date '2013-01-30', 'Jl. Irigasi No. 31', 'lulus'),
  ('021', 'Kelas B', 'MDA', 'Zahra Lestari', 'Zahra', 'P', 'Tasikmalaya', date '2012-12-06', 'Jl. Jayapura No. 8', 'aktif')
) as s(nis, class_name, unit_code, full_name, nickname, gender, birth_place, birth_date, address, status)
join public.units u on u.code = s.unit_code
join public.academic_years ay on ay.is_active
join public.classes c on c.unit_id = u.id and c.academic_year_id = ay.id and c.name = s.class_name
on conflict (nis) do nothing;

-- ---------------------------------------------------------------------------
-- Wali Santri
--
-- One primary wali per Santri. The link table only needs a unique guard so the
-- seed cannot double-attach on re-run.
-- ---------------------------------------------------------------------------
insert into public.guardians (user_id, full_name, phone, email, address, occupation, relation, is_active)
select null, g.wali_name, g.phone, g.email, g.address, g.occupation, g.relation, true
from (values
  ('Ahmad Rizky Ramadhan', 'Hendra Gunawan', '081211110001', 'hendra.g@contoh.id', 'Jl. Cendana No. 12', 'Wiraswasta', 'Ayah'),
  ('Bimo Prasetyo',      'Siti Nurhayati', '081211110002', 'siti.nh@contoh.id', 'Jl. Melati No. 4',  'Ibu Rumah Tangga', 'Ibu'),
  ('Citra Anindya',      'Rina Oktaviani', '081211110003', 'rina.ok@contoh.id', 'Jl. Kenanga No. 7', 'Guru', 'Ibu'),
  ('Erlangga Saputra',   'Dedi Mulyana',   '081211110004', 'dedi.m@contoh.id',  'Jl. Anggrek No. 3', 'Wiraswasta', 'Ayah'),
  ('Farah Nur Aini',     'Yanti Suryani',  '081211110005', 'yanti.s@contoh.id', 'Jl. Mawar No. 21',  'Pedagang', 'Ibu'),
  ('Gilang Ramadhan',    'Teguh Prasetyo', '081211110006', 'teguh.p@contoh.id', 'Jl. Flamboyan No. 9', 'Karyawan Swasta', 'Ayah'),
  ('Hafiz Al Ghifari',   'Rahmat Hidayat', '081211110007', 'rahmat.h@contoh.id', 'Jl. Ciledug No. 1',  'Wiraswasta', 'Ayah'),
  ('Izzatu Rahmah',      'Nurul Hidayah',  '081211110008', 'nurul.h@contoh.id', 'Jl. Teratai No. 8', 'Ibu Rumah Tangga', 'Ibu'),
  ('Jafar Shidiq',       'Asep Saepudin',  '081211110009', 'asep.s@contoh.id', 'Jl. Peurba No. 2',  'Karyawan Swasta', 'Ayah'),
  ('Khoirun Nisa',       'Lilis Suryani',  '081211110010', 'lilis.s@contoh.id', 'Jl. Cikutra No. 5', 'Guru', 'Ibu'),
  ('Luqman Hakim',       'Bambang Sudarso','081211110011', 'bambang.sd@contoh.id', 'Jl. Cibadak No. 6', 'Wiraswasta', 'Ayah'),
  ('Maryam Salsabila',   'Sri Wahyuni',    '081211110012', 'sri.w@contoh.id',  'Jl. Cijerah No. 11', 'Ibu Rumah Tangga', 'Ibu'),
  ('Naufal Athif',       'Usep Hidayat',   '081211110013', 'usep.h@contoh.id', 'Jl. Cikas No. 4',   'Pedagang', 'Ayah'),
  ('Panji Prasetyo',     'Waridin',        '081211110014', 'waridin@contoh.id', 'Jl. Dago No. 44',   'Wiraswasta', 'Ayah'),
  ('Qori Abdurrahman',   'Suparman',       '081211110015', 'suparman@contoh.id', 'Jl. Dipatiukur No. 17', 'Karyawan Swasta', 'Ayah'),
  ('Rahmawati Safitri',  'Ai Rohmah',      '081211110016', 'ai.rohmah@contoh.id', 'Jl. Eunosulton No. 3', 'Ibu Rumah Tangga', 'Ibu'),
  ('Salman Al-Harbi',    'Ahmad Sobari',    '081211110017', 'asobari@contoh.id', 'Jl. Gandapura No. 9', 'Wiraswasta', 'Ayah'),
  ('Thariq Maulana',     'Yayat Ruhiyat',  '081211110018', 'yayat.r@contoh.id', 'Jl. Guntur No. 22', 'Karyawan Swasta', 'Ayah'),
  ('Ummu Kalsum',        'Nining Rahayu',  '081211110019', 'nining.r@contoh.id', 'Jl. Haurgeul No. 5', 'Guru', 'Ibu'),
  ('Wildan Fathurrahman','Endang Sutisna', '081211110020', 'endang.s@contoh.id', 'Jl. Irigasi No. 31', 'Wiraswasta', 'Ayah'),
  ('Zahra Lestari',      'Popon Aisyah',   '081211110021', 'popon.a@contoh.id', 'Jl. Jayapura No. 8', 'Ibu Rumah Tangga', 'Ibu')
) as g(santri_name, wali_name, phone, email, address, occupation, relation)
join public.students st on st.full_name = g.santri_name
where not exists (select 1 from public.guardians x where x.full_name = g.wali_name);

-- Primary wali link.
--
-- The pairs are explicit: matching on a list of wali names alone would link every
-- Santri to every wali.
insert into public.student_guardians (student_id, guardian_id, is_primary)
select st.id, gu.id, true
from (values
  ('Ahmad Rizky Ramadhan', 'Hendra Gunawan'),
  ('Bimo Prasetyo', 'Siti Nurhayati'),
  ('Citra Anindya', 'Rina Oktaviani'),
  ('Erlangga Saputra', 'Dedi Mulyana'),
  ('Farah Nur Aini', 'Yanti Suryani'),
  ('Gilang Ramadhan', 'Teguh Prasetyo'),
  ('Hafiz Al Ghifari', 'Rahmat Hidayat'),
  ('Izzatu Rahmah', 'Nurul Hidayah'),
  ('Jafar Shidiq', 'Asep Saepudin'),
  ('Khoirun Nisa', 'Lilis Suryani'),
  ('Luqman Hakim', 'Bambang Sudarso'),
  ('Maryam Salsabila', 'Sri Wahyuni'),
  ('Naufal Athif', 'Usep Hidayat'),
  ('Panji Prasetyo', 'Waridin'),
  ('Qori Abdurrahman', 'Suparman'),
  ('Rahmawati Safitri', 'Ai Rohmah'),
  ('Salman Al-Harbi', 'Ahmad Sobari'),
  ('Thariq Maulana', 'Yayat Ruhiyat'),
  ('Ummu Kalsum', 'Nining Rahayu'),
  ('Wildan Fathurrahman', 'Endang Sutisna'),
  ('Zahra Lestari', 'Popon Aisyah')
) as p(santri_name, wali_name)
join public.students st on st.full_name = p.santri_name
join public.guardians gu on gu.full_name = p.wali_name
where not exists (
  select 1 from public.student_guardians sg
  where sg.student_id = st.id and sg.is_primary
);

-- ---------------------------------------------------------------------------
-- Penempatan halaqah: Santri mengikuti halaqah unitnya
-- ---------------------------------------------------------------------------
insert into public.halaqah_members (halaqah_id, student_id)
select h.id, st.id
from public.halaqah h
join public.units u on u.id = h.unit_id
join public.students st on st.class_id in (
  select c.id from public.classes c where c.unit_id = u.id
)
where st.status = 'aktif'
on conflict (halaqah_id, student_id) do nothing;

-- ---------------------------------------------------------------------------
-- Seed self-check
--
-- The inserts above are all join-driven, so a mistyped join key inserts zero
-- rows without raising anything. These assertions turn that silent failure into
-- a migration failure.
-- ---------------------------------------------------------------------------
do $$
declare
  v_units integer;
  v_students integer;
  v_guardians integer;
  v_links integer;
  v_orphans integer;
  v_halaqah_members integer;
begin
  select count(*) into v_units from public.units;
  select count(*) into v_students from public.students;
  select count(*) into v_guardians from public.guardians;
  select count(*) into v_links from public.student_guardians;
  select count(*) into v_halaqah_members from public.halaqah_members;
  select count(*) into v_orphans from public.students where class_id is null;

  if v_units <> 3 then
    raise exception 'Seed gagal: hanya % unit, diharapkan 3', v_units;
  end if;
  if v_students = 0 then
    raise exception 'Seed gagal: tidak ada Santri yang ter-insert (cek join ke classes)';
  end if;
  if v_orphans > 0 then
    raise exception 'Seed gagal: % Santri tanpa kelas', v_orphans;
  end if;
  if v_guardians <> v_students then
    raise exception 'Seed gagal: % wali untuk % Santri, harusnya satu wali per Santri',
      v_guardians, v_students;
  end if;
  if v_links <> v_students then
    raise exception 'Seed gagal: % tautan wali, diharapkan %', v_links, v_students;
  end if;
  if v_halaqah_members = 0 then
    raise exception 'Seed gagal: tidak ada anggota halaqah';
  end if;
end
$$;
