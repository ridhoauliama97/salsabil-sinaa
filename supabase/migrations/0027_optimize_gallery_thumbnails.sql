-- SPEC §7: the Galeri grid shows eight photos at once, so each seed rendition
-- has to fit a thumbnail: the tiles render at most ~360 CSS px wide (two columns
-- on a phone, four on a wide screen), where 900x675 WebP was three times the
-- needed pixels. The lightbox opens in a 672 px dialog, which 600 px still
-- covers. Aspect ratio stays 4:3 — no layout shift. Owner-uploaded pictures
-- (Supabase Storage URLs) are deliberately left alone.

update public.gallery
   set image_url = replace(image_url, '/900/675.webp', '/600/450.webp')
 where image_url like '%picsum.photos/seed/%/900/675.webp';

-- Self-check (same contract as the seed migrations): fail here instead of
-- silently leaving the grid on the heavy renditions.
do $$
declare
  v_old integer;
  v_new integer;
begin
  select count(*) into v_old from public.gallery
   where image_url like '%picsum.photos/seed/%/900/675.webp';

  if v_old > 0 then
    raise exception 'Optimasi galeri gagal: % URL masih berukuran lama', v_old;
  end if;

  select count(*) into v_new from public.gallery
   where image_url like '%picsum.photos/seed/%/600/450.webp';

  if v_new = 0 then
    raise exception 'Optimasi galeri gagal: tidak ada URL 600x450 setelah update';
  end if;
end
$$;
