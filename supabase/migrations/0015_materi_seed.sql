-- 0015_materi_seed.sql — seed lesson_progress for the Materi MDA/TPA module (SPEC §5.7)
--
-- Non-graded tracking: RA and TPA work through Iqra levels, MDA through diniyah
-- lessons. Each active Santri gets two recent records (one done, one in
-- progress) so the list, filters and per-Santri detail have content.
--
-- Idempotent: the insert is guarded by a `not exists` check on
-- (student_id, lesson_date, lesson_title), the closest thing to a natural key
-- this table has.

insert into public.lesson_progress
  (student_id, iqra_level, jilid_level, lesson_title, lesson_date, teacher_id, status)
select st.id,
  -- Iqra level applies to RA/TPA; MDA follows diniyah lessons without an Iqra level.
  case when r.unit_code = 'MDA' then null::text
       else 'Iqra ' || (1 + (substring(st.nis from 3)::int % 6))
  end,
  -- Only TPA tracks the numeric jilid column (Iqra jilid 1–6).
  case when r.unit_code = 'TPA' then 1 + (substring(st.nis from 3)::int % 6)
       else null
  end,
  r.lesson_title,
  current_date - r.days_ago,
  t.id,
  r.status
from (values
  ('RA',  'selesai', 'Iqra makhraj dan huruf',              2, 'Ustadz Fajar Setiawan, S.Pd.'),
  ('RA',  'belum',   'Iqra makhraj dan huruf (lanjutan)',   1, 'Ustadz Fajar Setiawan, S.Pd.'),
  ('TPA', 'selesai', 'Iqra jilid lanjutan',                 2, 'Ustadzah Ratna Kumala, S.Pd.'),
  ('TPA', 'belum',   'Iqra jilid lanjutan (lanjutan)',      1, 'Ustadzah Ratna Kumala, S.Pd.'),
  ('MDA', 'selesai', 'Bab thaharah (fiqih)',                2, 'Ustadz Dedi Kurniawan, S.Ag.'),
  ('MDA', 'belum',   'Bab sholat (fiqih)',                  1, 'Ustadz Dedi Kurniawan, S.Ag.')
) as r(unit_code, status, lesson_title, days_ago, teacher_name)
join public.units u on u.code = r.unit_code
join public.classes cl on cl.unit_id = u.id
join public.students st on st.class_id = cl.id and st.status = 'aktif'
left join public.teachers t on t.full_name = r.teacher_name and t.is_active
where not exists (
  select 1 from public.lesson_progress lp
  where lp.student_id = st.id
    and lp.lesson_date = current_date - r.days_ago
    and lp.lesson_title = r.lesson_title
);

-- ---------------------------------------------------------------------------
-- Seed self-check
-- ---------------------------------------------------------------------------
do $$
declare
  v_lessons integer;
  v_expected integer;
begin
  select count(*) into v_lessons from public.lesson_progress;
  -- 2 records per active Santri (all of them are in a class, per the 0012 checks).
  select count(*) * 2 into v_expected from public.students where status = 'aktif';

  if v_lessons < v_expected then
    raise exception
      'Seed gagal: % catatan pelajaran, diharapkan minimal % (2 per Santri aktif)',
      v_lessons, v_expected;
  end if;
end
$$;
