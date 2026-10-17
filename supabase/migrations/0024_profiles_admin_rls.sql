-- 0024_profiles_admin_rls.sql — an admin may edit any profile (SPEC §5.15)
--
-- The Pengguna module fixes names/phones and flips is_active. Before this
-- policy only the owner could update their row (profiles_update_own), so an
-- admin's update matched zero rows and PostgREST still reported success —
-- the silent no-op class of bug this project keeps a checklist for.

create policy "profiles_admin_update"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());
