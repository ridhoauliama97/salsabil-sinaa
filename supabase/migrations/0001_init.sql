-- 0001_init.sql — extensions and shared helper functions (SPEC §6)

create extension if not exists "pgcrypto";

-- Keep updated_at honest without relying on the client to send it.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'Before-update trigger keeping updated_at current.';