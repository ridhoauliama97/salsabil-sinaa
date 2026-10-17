-- 0022_branding_storage.sql — public bucket for the school logo (SPEC §5.16)
--
-- The Pengaturan module uploads the school logo here and stores the resulting
-- public URL in school_settings.logo_url, which the public navbar, footer and
-- login page render through the shared Logo component.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('branding', 'branding', true, 2097152,
   array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

-- Public read (the logo shows on every public page); only admins may write.
create policy "branding_public_read"
  on storage.objects for select
  using (bucket_id = 'branding');

create policy "branding_admin_write"
  on storage.objects for insert
  with check (bucket_id = 'branding' and public.is_admin());

create policy "branding_admin_update"
  on storage.objects for update
  using (bucket_id = 'branding' and public.is_admin())
  with check (bucket_id = 'branding' and public.is_admin());

create policy "branding_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'branding' and public.is_admin());
