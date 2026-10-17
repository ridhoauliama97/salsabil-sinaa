-- SPEC §7: content pictures ship as WebP at display-appropriate dimensions.
--
-- Admin uploads are already downscaled to WebP in the browser before they
-- reach Storage; the seeded placeholder photos (picsum.photos) were still
-- 1200px JPEGs — the heaviest files the public pages fetch, and what the
-- Lighthouse image audit flagged. Repoint them at smaller WebP variants that
-- keep the aspect ratios the pages reserve: news/kegiatan 3:2 (800x533),
-- galeri 4:3 (900x675). Owner-uploaded pictures (Supabase Storage URLs) are
-- deliberately left alone.
--
-- The URL is not the asset: the aspect ratio in the URL path is the only thing
-- changed, so no layout shift is introduced.

update public.news
   set cover_url = replace(cover_url, '/1200/800', '/800/533.webp')
 where cover_url like '%picsum.photos/seed/%/1200/800';

update public.activities
   set cover_url = replace(cover_url, '/1200/800', '/800/533.webp')
 where cover_url like '%picsum.photos/seed/%/1200/800';

update public.gallery
   set image_url = replace(image_url, '/1200/900', '/900/675.webp')
 where image_url like '%picsum.photos/seed/%/1200/900';

-- Self-check (same contract as the seed migrations): fail here instead of
-- silently leaving the site on the heavy JPEGs.
do $$
declare
  v_old integer;
  v_news integer;
  v_activities integer;
  v_gallery integer;
begin
  select count(*) into v_old
  from (
    select cover_url as url from public.news
    union all
    select cover_url from public.activities
    union all
    select image_url from public.gallery
  ) as urls
  where url like '%picsum.photos/seed/%/1200/800'
     or url like '%picsum.photos/seed/%/1200/900';

  if v_old > 0 then
    raise exception 'Optimasi gambar seed gagal: % URL masih berukuran lama', v_old;
  end if;

  select count(*) into v_news from public.news
   where cover_url like '%picsum.photos/seed/%/800/533.webp';
  select count(*) into v_activities from public.activities
   where cover_url like '%picsum.photos/seed/%/800/533.webp';
  select count(*) into v_gallery from public.gallery
   where image_url like '%picsum.photos/seed/%/900/675.webp';

  if v_news = 0 or v_activities = 0 or v_gallery = 0 then
    raise exception 'Optimasi gambar seed gagal: berita=% kegiatan=% galeri=%',
      v_news, v_activities, v_gallery;
  end if;
end
$$;
