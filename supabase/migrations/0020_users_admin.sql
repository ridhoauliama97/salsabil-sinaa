-- 0020_users_admin.sql — user administration support (SPEC §5.15)
--
-- The Pengguna module needs three things the schema did not have:
--   * an email per profile — auth.users is not exposed through PostgREST, so
--     profiles carries a denormalised copy that admins can search,
--   * an is_active switch that genuinely removes access,
--   * a real FK from user_roles to profiles, so PostgREST can embed roles on a
--     profile and filter users by role server-side (currently both tables only
--     point at auth.users, which PostgREST cannot join through).

alter table public.profiles add column email text;
alter table public.profiles add column is_active boolean not null default true;

comment on column public.profiles.email is
  'Denormalised copy of auth.users.email; kept in sync by handle_new_user().';
comment on column public.profiles.is_active is
  'When false, has_role()/has_any_role()/is_guardian_of() fail, so the account keeps its login but no data access.';

-- Keep the copy in sync for every future auth user (the password script relies
-- on this trigger to create the profile row).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'phone',
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Self-heal: any auth user created before the trigger (or outside it) gets a
-- profile row, then every profile gets its email copied over.
insert into public.profiles (id, full_name, email)
select
  u.id,
  coalesce(u.raw_user_meta_data ->> 'full_name', ''),
  u.email
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id and p.email is distinct from u.email;

do $$
declare
  missing int;
begin
  select count(*) into missing
  from auth.users u
  left join public.profiles p on p.id = u.id
  where p.id is null or p.email is distinct from u.email;

  if missing > 0 then
    raise exception 'profiles.email belum sinkron untuk % akun', missing;
  end if;
end $$;

-- Roles now hang off the profile: auth user deletion cascades to profiles, and
-- profiles cascades to roles, so the cleanup chain is unchanged. In exchange,
-- `profiles?select=*,user_roles(role)` and role filters work through PostgREST.
alter table public.user_roles
  drop constraint user_roles_user_id_fkey,
  add constraint user_roles_user_id_fkey
    foreign key (user_id) references public.profiles (id) on delete cascade;

-- Role changes and activation flips are exactly what Log Aktivitas must show.
create trigger profiles_audit
  after insert or update or delete on public.profiles
  for each row execute function public.audit_row_change();

create trigger user_roles_audit
  after insert or update or delete on public.user_roles
  for each row execute function public.audit_row_change();

-- Deactivating an account must remove every privilege in one place. Both base
-- helpers now require an active profile, and every derived helper
-- (is_admin, is_staff, …) goes through them, so one flip deactivates the user
-- across every RLS policy at once.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = _user_id
      and ur.role = _role
      and p.is_active
  );
$$;

create or replace function public.has_any_role(
  _user_id uuid,
  _roles public.app_role[]
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = _user_id
      and ur.role = any (_roles)
      and p.is_active
  );
$$;

-- Wali access goes through this helper, not through has_role, so it needs the
-- same gate: a deactivated wali must not keep reading their children's data.
create or replace function public.is_guardian_of(
  _student_id uuid,
  _user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = _user_id and p.is_active
  )
  and exists (
    select 1
    from public.student_guardians sg
    join public.guardians g on g.id = sg.guardian_id
    where sg.student_id = _student_id and g.user_id = _user_id
  );
$$;
