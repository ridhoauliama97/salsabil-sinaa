-- 0023_step7_seed.sql — demo rows for Pengumuman and the Kontak inbox
-- (SPEC §5.13, §5.14). Kept short: the Log Aktivitas and Pengumuman screens
-- need something on screen in review, and the Kontak inbox otherwise starts
-- empty even though the public form writes to it.

insert into public.announcements (title, body, target_roles, target_units, is_published, published_at)
select
  v.title,
  v.body,
  v.target_roles::public.app_role[],
  v.target_units,
  v.is_published,
  case when v.is_published then now() - v.age_days * interval '1 day' else null end
from (
  values
    ('Murojaah Tambahan Pekan Ini',
     'Murojaah tambahan dimulai pukul 16.00 di masjid sekolah.',
     array['ustadz', 'wali_santri']::text[],
     array[]::uuid[],
     true,
     1),
    ('Rapat Wali Santri RA',
     'Rapat membahas persiapan semester ganjil.',
     array['wali_santri']::text[],
     array[(select id from public.units where code = 'RA')],
     true,
     3),
    ('Jadwal Ujian Semester Ganjil',
     'Jadwal lengkap dibagikan lewat wali kelas.',
     array['ustadz']::text[],
     array[]::uuid[],
     false,
     0)
) as v (title, body, target_roles, target_units, is_published, age_days);

insert into public.contact_messages (name, email, phone, subject, message, is_read)
select v.name, v.email, v.phone, v.subject, v.message, v.is_read
from (
  values
    ('Bapak Hasan', 'hasan@example.com', '081234567890', 'Info pendaftaran TPA', 'Assalamu''alaikum, apakah pendaftaran TPA masih dibuka?', false),
    ('Ibu Nuri', 'nuri@example.com', null, 'Jadwal galeri kegiatan', 'Mohon info jadwal kegiatan semester ini.', true)
) as v (name, email, phone, subject, message, is_read);

-- Self-check: the rows the admin screens demo must actually exist.
do $$
declare
  announcements int;
  messages int;
  targeted int;
begin
  select count(*) into announcements from public.announcements;
  select count(*) into messages from public.contact_messages;
  select count(*) into targeted from public.announcements where cardinality(target_units) > 0;

  if announcements = 0 or messages = 0 or targeted = 0 then
    raise exception 'Seed Step 7 tidak lengkap (pengumuman=%, pesan=%, bertarget=%)',
      announcements, messages, targeted;
  end if;
end $$;
