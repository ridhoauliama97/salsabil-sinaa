-- 0009_audit.sql — audit trail of administrative actions (SPEC §5.17)

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  actor_email text,
  action text not null,
  table_name text not null,
  row_id text,
  before_data jsonb,
  after_data jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);

-- Recap views read newest-first and filter by table/action, so index those.
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index audit_logs_actor_id_idx on public.audit_logs (actor_id, created_at desc);
create index audit_logs_table_name_idx on public.audit_logs (table_name, created_at desc);
create index audit_logs_action_idx on public.audit_logs (action);

-- Append-only: block updates and deletes at the database level so a bug or a
-- compromised admin session cannot rewrite history.
create or replace function public.prevent_audit_mutation()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  raise exception 'audit_logs bersifat append-only'
    using errcode = 'check_violation';
end;
$$;

create trigger audit_logs_no_update
  before update on public.audit_logs
  for each row execute function public.prevent_audit_mutation();

create trigger audit_logs_no_delete
  before delete on public.audit_logs
  for each row execute function public.prevent_audit_mutation();

-- Capture changes to the tables admins edit most (SPEC §5.17).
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
    action,
    table_name,
    row_id,
    before_data,
    after_data
  )
  values (
    actor,
    lower(tg_op),
    changed_table,
    changed_id,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );

  return coalesce(new, old);
end;
$$;

-- Only the tables an admin actually maintains; audit_logs itself is excluded so
-- it does not record its own writes.
create trigger students_audit
  after insert or update or delete on public.students
  for each row execute function public.audit_row_change();

create trigger teachers_audit
  after insert or update or delete on public.teachers
  for each row execute function public.audit_row_change();

create trigger guardians_audit
  after insert or update or delete on public.guardians
  for each row execute function public.audit_row_change();

create trigger classes_audit
  after insert or update or delete on public.classes
  for each row execute function public.audit_row_change();

create trigger halaqah_audit
  after insert or update or delete on public.halaqah
  for each row execute function public.audit_row_change();

create trigger invoices_audit
  after insert or update or delete on public.invoices
  for each row execute function public.audit_row_change();

create trigger payments_audit
  after insert or update or delete on public.payments
  for each row execute function public.audit_row_change();

create trigger admissions_audit
  after insert or update or delete on public.admissions
  for each row execute function public.audit_row_change();

create trigger programs_audit
  after insert or update or delete on public.programs
  for each row execute function public.audit_row_change();

create trigger news_audit
  after insert or update or delete on public.news
  for each row execute function public.audit_row_change();

create trigger activities_audit
  after insert or update or delete on public.activities
  for each row execute function public.audit_row_change();

create trigger school_settings_audit
  after insert or update or delete on public.school_settings
  for each row execute function public.audit_row_change();