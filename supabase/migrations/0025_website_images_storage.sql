-- 0025_website_images_storage.sql — public bucket for content pictures (SPEC §5.14)
--
-- The Konten Website module uploads news/activity covers and gallery photos
-- here and stores the resulting public URL in `news.cover_url`,
-- `activities.cover_url` or `gallery.image_url`. Mirrors the branding bucket
-- (0022): public read, admin-only writes.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('website-images', 'website-images', true, 5242880,
   array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

-- Photos show on the public site; only admins may write.
create policy "website_images_public_read"
  on storage.objects for select
  using (bucket_id = 'website-images');

create policy "website_images_admin_write"
  on storage.objects for insert
  with check (bucket_id = 'website-images' and public.is_admin());

create policy "website_images_admin_update"
  on storage.objects for update
  using (bucket_id = 'website-images' and public.is_admin())
  with check (bucket_id = 'website-images' and public.is_admin());

create policy "website_images_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'website-images' and public.is_admin());
