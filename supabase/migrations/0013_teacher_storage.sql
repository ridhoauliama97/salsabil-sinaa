-- 0013_teacher_storage.sql — Storage bucket for teacher photos (SPEC §5.3)
--
-- Teacher photos are public (shown on the public site profile page); only
-- staff may write. Mirrors the student-photos bucket pattern.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('teacher-photos', 'teacher-photos', true, 2097152,
   array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "teacher_photos_public_read"
  on storage.objects for select
  using (bucket_id = 'teacher-photos');

create policy "teacher_photos_staff_write"
  on storage.objects for insert
  with check (bucket_id = 'teacher-photos' and public.is_staff());

create policy "teacher_photos_staff_update"
  on storage.objects for update
  using (bucket_id = 'teacher-photos' and public.is_staff())
  with check (bucket_id = 'teacher-photos' and public.is_staff());

create policy "teacher_photos_staff_delete"
  on storage.objects for delete
  using (bucket_id = 'teacher-photos' and public.is_staff());
