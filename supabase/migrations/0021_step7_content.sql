-- 0021_step7_content.sql — support for the Step 7 modules (SPEC §5.13–§5.17)
--
--   * every content table the new admin modules can edit joins the audit trail,
--   * audit rows learn the actor's email (auth.users is unreadable through
--     PostgREST, and Log Aktivitas must show who did what),
--   * at most one academic year may be active, with an atomic activation RPC.

-- ---------------------------------------------------------------------------
-- Audit coverage for the Step 7 tables
-- ---------------------------------------------------------------------------

create trigger announcements_audit
  after insert or update or delete on public.announcements
  for each row execute function public.audit_row_change();

create trigger gallery_audit
  after insert or update or delete on public.gallery
  for each row execute function public.audit_row_change();

create trigger testimonials_audit
  after insert or update or delete on public.testimonials
  for each row execute function public.audit_row_change();

create trigger about_content_audit
  after insert or update or delete on public.about_content
  for each row execute function public.audit_row_change();

create trigger vision_content_audit
  after insert or update or delete on public.vision_content
  for each row execute function public.audit_row_change();

create trigger admission_content_audit
  after insert or update or delete on public.admission_content
  for each row execute function public.audit_row_change();

create trigger academic_years_audit
  after insert or update or delete on public.academic_years
  for each row execute function public.audit_row_change();

-- ---------------------------------------------------------------------------
-- actor_email on audit rows
-- ---------------------------------------------------------------------------

create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  changed_table text := tg_table_name;
  changed_id text;
  actor uuid := auth.uid();
begin
  changed_id := coalesce(
    (to_jsonb(new) ->> 'id'),
    (to_jsonb(old) ->> 'id')
  );

  insert into public.audit_logs (
    actor_id,
    actor_email,
    action,
    table_name,
    row_id,
    before_data,
    after_data
  )
  values (
    actor,
    (select u.email from auth.users u where u.id = actor),
    lower(tg_op),
    changed_table,
    changed_id,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );

  return coalesce(new, old);
end;
$$;

-- Backfill rows logged before the column was populated. The append-only guard
-- normally blocks UPDATE, so it is disabled for the length of this statement —
-- a one-time enrichment of our own trail, not an admin-facing edit path.
alter table public.audit_logs disable trigger audit_logs_no_update;

update public.audit_logs l
set actor_email = u.email
from auth.users u
where u.id = l.actor_id and l.actor_email is null;

alter table public.audit_logs enable trigger audit_logs_no_update;

-- ---------------------------------------------------------------------------
-- Exactly one active academic year (SPEC §5.10)
-- ---------------------------------------------------------------------------

do $$
declare
  active_count int;
begin
  select count(*) into active_count from public.academic_years where is_active;

  if active_count > 1 then
    raise exception 'Ada % tahun ajaran aktif; rapikan dulu sebelum indeks unik dibuat', active_count;
  end if;
end $$;

-- A partial unique index on the flag itself: among rows where is_active is
-- true, the value true may occur once.
create unique index academic_years_one_active_idx
  on public.academic_years (is_active)
  where is_active;

/**
 * Activate one academic year and deactivate the rest in a single transaction.
 *
 * SECURITY INVOKER: RLS applies to the caller, so only an admin can actually
 * change rows — a non-admin call updates nothing and raises.
 */
create or replace function public.activate_academic_year(p_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  update public.academic_years
  set is_active = false
  where is_active and id <> p_id;

  update public.academic_years
  set is_active = true
  where id = p_id;

  if not found then
    raise exception 'Tahun ajaran tidak ditemukan atau Anda tidak berwenang';
  end if;
end;
$$;

comment on function public.activate_academic_year(uuid) is
  'Sets one academic year active and all others inactive, atomically. Admin-only via RLS (security invoker).';
