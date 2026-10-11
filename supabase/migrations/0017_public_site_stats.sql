-- 0017_public_site_stats.sql — realtime site statistics for the public hero
-- (SPEC §3: statistics with count-up, Beranda)
--
-- The visitor-facing landing page needs four counts: active Santri, active
-- ustadz/ustadzah, active halaqah, and the school's founding year. The tables
-- behind those numbers are staff-gated (`students_select_staff_or_guardian`,
-- `halaqah_select_staff`), so an anonymous read would return zero rows — the
-- direct-to-table path a static-credentials visitor would take is blocked by
-- design.
--
-- The safe route is one SECURITY DEFINER function that returns only
-- aggregates. Callers (via the publishable/anon key, i.e. role `anon`) never
-- see student or staff rows; they receive a handful of integers. Definer
-- functions run as the table owner and bypass RLS by design — that is why the
-- function must stay read-only and expose no identifiers, only counts.
--
-- `founded_year` is derived from `about_content.history` (the earliest entry,
-- seeded as 2009) with the literal fallback matching the owner's notes.

create or replace function public.public_site_stats()
returns table (
  santri_count int,
  teacher_count int,
  halaqah_count int,
  founded_year int
)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*)::int from public.students where status = 'aktif'),
    (select count(*)::int from public.teachers where is_active),
    (select count(*)::int from public.halaqah where is_active),
    coalesce((
      select min(e ->> 'year')::int
      from public.about_content ac,
           jsonb_array_elements(ac.history) as e
    ), 2009)
  ;
$$;

-- Only aggregate access: no data modification, no row-level visibility.
revoke all on function public.public_site_stats() from public;
grant execute on function public.public_site_stats() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Self-check: the function must exist and anon must be able to execute it.
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'public_site_stats') then
    raise exception 'Fungsi public_site_stats tidak ditemukan setelah migration';
  end if;
  if not has_function_privilege('anon', 'public.public_site_stats()', 'execute') then
    raise exception 'anon belum punya hak eksekusi public_site_stats';
  end if;
end
$$;
