-- 0011_storage.sql — Storage buckets for uploads (SPEC §5.2, §5.11)
--
-- Uploads are downscaled to WebP in the browser first (src/lib/image.ts), so the
-- size limits here are a backstop rather than the primary control.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('student-photos', 'student-photos', true, 2097152,
   array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('payment-proofs', 'payment-proofs', false, 5242880,
   array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- Student photos are public (shown on the public site); only staff may write.
create policy "student_photos_public_read"
  on storage.objects for select
  using (bucket_id = 'student-photos');

create policy "student_photos_staff_write"
  on storage.objects for insert
  with check (bucket_id = 'student-photos' and public.is_staff());

create policy "student_photos_staff_update"
  on storage.objects for update
  using (bucket_id = 'student-photos' and public.is_staff())
  with check (bucket_id = 'student-photos' and public.is_staff());

create policy "student_photos_staff_delete"
  on storage.objects for delete
  using (bucket_id = 'student-photos' and public.is_staff());

-- Payment proofs are private: finance data must never be publicly readable.
-- The bucket is private, so these policies only restrict writes to staff.
create policy "payment_proofs_staff_read"
  on storage.objects for select
  using (bucket_id = 'payment-proofs' and public.is_staff());

create policy "payment_proofs_staff_write"
  on storage.objects for insert
  with check (bucket_id = 'payment-proofs' and public.is_staff());

create policy "payment_proofs_staff_update"
  on storage.objects for update
  using (bucket_id = 'payment-proofs' and public.is_staff())
  with check (bucket_id = 'payment-proofs' and public.is_staff());

create policy "payment_proofs_staff_delete"
  on storage.objects for delete
  using (bucket_id = 'payment-proofs' and public.is_staff());