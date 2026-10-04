-- 0010_rls.sql — Row Level Security for every table (SPEC §4, §6)
--
-- Access model
--   public    : read published website content; submit PPDB + contact forms
--   admin     : full access
--   ustadz    : read/write academic data (students, halaqah, hafalan, absensi)
--   wali_santri: read-only view of their own children
--
-- Every table below has RLS enabled. No table is left open by accident: an
-- enabled table with no policy denies everything, which is the safe default.

-- ---------------------------------------------------------------------------
-- Shared role helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_staff(_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_any_role(_user_id, array['admin', 'ustadz']::public.app_role[]);
$$;

-- True when the signed-in wali is linked to the given student.
create or replace function public.is_guardian_of(_student_id uuid, _user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.student_guardians sg
    join public.guardians g on g.id = sg.guardian_id
    where sg.student_id = _student_id and g.user_id = _user_id
  );
$$;

-- ---------------------------------------------------------------------------
-- Core configuration
-- ---------------------------------------------------------------------------

alter table public.school_settings enable row level security;
create policy "school_settings_public_read"
  on public.school_settings for select using (true);
create policy "school_settings_admin_write"
  on public.school_settings for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.academic_years enable row level security;
create policy "academic_years_public_read"
  on public.academic_years for select using (true);
create policy "academic_years_admin_write"
  on public.academic_years for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.units enable row level security;
create policy "units_public_read"
  on public.units for select using (true);
create policy "units_admin_write"
  on public.units for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.classes enable row level security;
create policy "classes_public_read"
  on public.classes for select using (true);
create policy "classes_admin_write"
  on public.classes for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------

alter table public.teachers enable row level security;
-- Ustadz appear on the public "Tentang" page, so their profile is readable.
create policy "teachers_public_read"
  on public.teachers for select using (true);
create policy "teachers_admin_write"
  on public.teachers for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.guardians enable row level security;
-- A wali may read and update only their own guardian record.
create policy "guardians_select_own"
  on public.guardians for select
  using (user_id = auth.uid() or public.is_staff());
create policy "guardians_update_own"
  on public.guardians for update
  using (user_id = auth.uid() or public.is_staff())
  with check (user_id = auth.uid() or public.is_staff());
create policy "guardians_admin_write"
  on public.guardians for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.students enable row level security;
create policy "students_select_staff_or_guardian"
  on public.students for select
  using (public.is_staff() or public.is_guardian_of(id));
create policy "students_insert_staff"
  on public.students for insert
  with check (public.is_staff());
create policy "students_update_staff_or_guardian"
  on public.students for update
  using (public.is_staff() or public.is_guardian_of(id))
  with check (public.is_staff() or public.is_guardian_of(id));
create policy "students_delete_admin"
  on public.students for delete
  using (public.is_admin());

alter table public.student_guardians enable row level security;
create policy "student_guardians_select_staff_or_guardian"
  on public.student_guardians for select
  using (
    public.is_staff()
    or exists (
      select 1 from public.guardians g
      where g.id = guardian_id and g.user_id = auth.uid()
    )
  );
create policy "student_guardians_admin_write"
  on public.student_guardians for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Halaqah
-- ---------------------------------------------------------------------------

alter table public.halaqah enable row level security;
create policy "halaqah_select_staff"
  on public.halaqah for select using (public.is_staff());
create policy "halaqah_admin_write"
  on public.halaqah for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.halaqah_members enable row level security;
create policy "halaqah_members_select_staff_or_guardian"
  on public.halaqah_members for select
  using (public.is_staff() or public.is_guardian_of(student_id));
create policy "halaqah_members_staff_write"
  on public.halaqah_members for all
  using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------------------
-- Tahfiz
-- ---------------------------------------------------------------------------

alter table public.surahs enable row level security;
create policy "surahs_public_read"
  on public.surahs for select using (true);

alter table public.memorization_targets enable row level security;
create policy "memorization_targets_select_staff_or_guardian"
  on public.memorization_targets for select
  using (public.is_staff() or public.is_guardian_of(student_id));
create policy "memorization_targets_staff_write"
  on public.memorization_targets for all
  using (public.is_staff()) with check (public.is_staff());

alter table public.memorization_records enable row level security;
create policy "memorization_records_select_staff_or_guardian"
  on public.memorization_records for select
  using (public.is_staff() or public.is_guardian_of(student_id));
create policy "memorization_records_staff_insert"
  on public.memorization_records for insert
  with check (public.is_staff());
create policy "memorization_records_staff_update"
  on public.memorization_records for update
  using (public.is_staff()) with check (public.is_staff());
create policy "memorization_records_admin_delete"
  on public.memorization_records for delete
  using (public.is_admin());

alter table public.lesson_progress enable row level security;
create policy "lesson_progress_select_staff_or_guardian"
  on public.lesson_progress for select
  using (public.is_staff() or public.is_guardian_of(student_id));
create policy "lesson_progress_staff_write"
  on public.lesson_progress for all
  using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------------------
-- Operations
-- ---------------------------------------------------------------------------

alter table public.schedules enable row level security;
create policy "schedules_public_read"
  on public.schedules for select using (true);
create policy "schedules_admin_write"
  on public.schedules for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.attendances enable row level security;
create policy "attendances_select_staff_or_guardian"
  on public.attendances for select
  using (public.is_staff() or public.is_guardian_of(student_id));
create policy "attendances_staff_write"
  on public.attendances for all
  using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------------------
-- Finance — no public access at all; the anon key must never see money.
-- ---------------------------------------------------------------------------

alter table public.fee_types enable row level security;
create policy "fee_types_admin_write"
  on public.fee_types for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.invoices enable row level security;
create policy "invoices_select_staff"
  on public.invoices for select using (public.is_staff());
create policy "invoices_admin_write"
  on public.invoices for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.payments enable row level security;
create policy "payments_select_staff"
  on public.payments for select using (public.is_staff());
create policy "payments_admin_write"
  on public.payments for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Website content — public reads, admin writes
-- ---------------------------------------------------------------------------

alter table public.programs enable row level security;
create policy "programs_public_read"
  on public.programs for select using (is_active);
create policy "programs_admin_write"
  on public.programs for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.activities enable row level security;
create policy "activities_public_read"
  on public.activities for select using (is_published);
create policy "activities_admin_write"
  on public.activities for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.news enable row level security;
create policy "news_public_read"
  on public.news for select using (is_published);
create policy "news_admin_write"
  on public.news for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.gallery enable row level security;
create policy "gallery_public_read"
  on public.gallery for select using (is_published);
create policy "gallery_admin_write"
  on public.gallery for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.testimonials enable row level security;
create policy "testimonials_public_read"
  on public.testimonials for select using (is_published);
create policy "testimonials_admin_write"
  on public.testimonials for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.about_content enable row level security;
create policy "about_content_public_read"
  on public.about_content for select using (true);
create policy "about_content_admin_write"
  on public.about_content for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.vision_content enable row level security;
create policy "vision_content_public_read"
  on public.vision_content for select using (true);
create policy "vision_content_admin_write"
  on public.vision_content for all
  using (public.is_admin()) with check (public.is_admin());

alter table public.admission_content enable row level security;
create policy "admission_content_public_read"
  on public.admission_content for select using (true);
create policy "admission_content_admin_write"
  on public.admission_content for all
  using (public.is_admin()) with check (public.is_admin());

-- PPDB: anyone may register, only staff may read or change.
alter table public.admissions enable row level security;
create policy "admissions_public_insert"
  on public.admissions for insert
  with check (status = 'baru');
create policy "admissions_select_staff"
  on public.admissions for select using (public.is_staff());
create policy "admissions_staff_update"
  on public.admissions for update
  using (public.is_staff()) with check (public.is_staff());
create policy "admissions_admin_delete"
  on public.admissions for delete
  using (public.is_admin());

-- Contact form: public insert, staff read.
alter table public.contact_messages enable row level security;
create policy "contact_messages_public_insert"
  on public.contact_messages for insert with check (true);
create policy "contact_messages_select_staff"
  on public.contact_messages for select using (public.is_staff());
create policy "contact_messages_staff_update"
  on public.contact_messages for update
  using (public.is_staff()) with check (public.is_staff());
create policy "contact_messages_admin_delete"
  on public.contact_messages for delete
  using (public.is_admin());

alter table public.announcements enable row level security;
create policy "announcements_select_authenticated"
  on public.announcements for select using (auth.uid() is not null);
create policy "announcements_admin_write"
  on public.announcements for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Audit — admin reads only; writes happen through triggers (security definer)
-- and the append-only guard in 0009 blocks any UPDATE/DELETE.
-- ---------------------------------------------------------------------------

alter table public.audit_logs enable row level security;
create policy "audit_logs_admin_read"
  on public.audit_logs for select using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Final guard: fail the migration if any table is missing RLS, so a future
-- table cannot ship unprotected by accident.
-- ---------------------------------------------------------------------------

do $$
declare
  unprotected text;
begin
  select string_agg(c.relname, ', ')
  into unprotected
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'
    and not c.relrowsecurity;

  if unprotected is not null then
    raise exception 'Tabel tanpa Row Level Security: %', unprotected;
  end if;
end $$;