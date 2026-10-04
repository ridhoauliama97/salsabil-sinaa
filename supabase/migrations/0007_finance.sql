-- 0007_finance.sql — fee types, invoices, payments (SPEC §6, §5.11)

create table public.fee_types (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  name text not null,
  description text,
  amount bigint not null check (amount >= 0),
  -- SPP charged every month; the rest are one-off charges.
  frequency text not null default 'bulanan'
    check (frequency in ('bulanan', 'sekali', 'tahunan')),
  unit_id uuid references public.units (id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fee_types_code_unique unique (code)
);

create index fee_types_is_active_idx on public.fee_types (is_active);
create index fee_types_unit_id_idx on public.fee_types (unit_id);

create trigger fee_types_set_updated_at
  before update on public.fee_types
  for each row execute function public.set_updated_at();

create type public.invoice_status as enum ('belum', 'sebagian', 'lunas');
create type public.payment_method as enum ('tunai', 'transfer');

-- One invoice per student per billing period (SPEC §5.11).
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null,
  student_id uuid not null references public.students (id) on delete cascade,
  fee_type_id uuid not null references public.fee_types (id) on delete restrict,
  academic_year_id uuid references public.academic_years (id) on delete set null,
  -- First day of the billing month, e.g. 2026-09-01 for September.
  period date not null,
  amount bigint not null check (amount >= 0),
  paid_amount bigint not null default 0 check (paid_amount >= 0),
  status public.invoice_status not null default 'belum',
  due_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoices_number_unique unique (invoice_number),
  -- Never bill more than was charged.
  constraint invoices_paid_within_amount check (paid_amount <= amount)
);

-- Prevents duplicate SPP generation for the same student, fee type and month.
create unique index invoices_unique_billing
  on public.invoices (student_id, fee_type_id, period);

create index invoices_student_id_idx on public.invoices (student_id);
create index invoices_period_idx on public.invoices (period desc);
create index invoices_status_idx on public.invoices (status);
-- Partial index for the arrears list (SPEC §5.11).
create index invoices_outstanding_idx
  on public.invoices (period desc)
  where status <> 'lunas';

create trigger invoices_set_updated_at
  before update on public.invoices
  for each row execute function public.set_updated_at();

-- Derive status from amounts so it can never drift from the money.
create or replace function public.sync_invoice_status()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.paid_amount <= 0 then
    new.status = 'belum';
  elsif new.paid_amount >= new.amount then
    new.status = 'lunas';
  else
    new.status = 'sebagian';
  end if;
  return new;
end;
$$;

create trigger invoices_sync_status
  before insert or update of amount, paid_amount on public.invoices
  for each row execute function public.sync_invoice_status();

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  amount bigint not null check (amount > 0),
  method public.payment_method not null default 'tunai',
  paid_at timestamptz not null default now(),
  -- Proof of transfer, uploaded to Supabase Storage (SPEC §5.11).
  proof_url text,
  reference text,
  received_by uuid references public.teachers (id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index payments_invoice_id_idx on public.payments (invoice_id);
create index payments_paid_at_idx on public.payments (paid_at desc);

create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

-- Keep invoices.paid_amount in step with payments. Deleting a payment must not
-- silently inflate the paid total.
create or replace function public.apply_payment_to_invoice()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  update public.invoices
  set paid_amount = greatest(0, paid_amount + coalesce(new.amount, 0))
  where id = new.invoice_id;
  return new;
end;
$$;

create or replace function public.revert_payment_from_invoice()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  update public.invoices
  set paid_amount = greatest(0, paid_amount - coalesce(old.amount, 0))
  where id = old.invoice_id;
  return old;
end;
$$;

create trigger payments_apply_to_invoice
  after insert on public.payments
  for each row execute function public.apply_payment_to_invoice();

create trigger payments_revert_from_invoice
  after delete on public.payments
  for each row execute function public.revert_payment_from_invoice();