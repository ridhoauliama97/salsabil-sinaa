-- 0003_core.sql — school settings, academic years, units, classes, staff (SPEC §6)

-- Single-row-per-school configuration, editable from Pengaturan (SPEC §5.16).
create table public.school_settings (
  id smallint primary key default 1,
  name text not null,
  short_name text,
  tagline text,
  address text,
  phone text,
  email text,
  website text,
  logo_url text,
  favicon_url text,
  bank_name text,
  bank_account_number text,
  bank_account_name text,
  whatsapp_url text,
  map_embed_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Guarantee a single row.
  constraint school_settings_single_row check (id = 1)
);

create trigger school_settings_set_updated_at
  before update on public.school_settings
  for each row execute function public.set_updated_at();

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  start_date date not null,
  end_date date not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint academic_years_name_unique unique (name),
  constraint academic_years_date_order check (end_date > start_date)
);

create index academic_years_is_active_idx on public.academic_years (is_active);

create trigger academic_years_set_updated_at
  before update on public.academic_years
  for each row execute function public.set_updated_at();

-- The three teaching units: RA, TPA, MDA.
create table public.units (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  name text not null,
  description text,
  min_age int,
  max_age int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint units_code_unique unique (code)
);

create trigger units_set_updated_at
  before update on public.units
  for each row execute function public.set_updated_at();

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units (id) on delete restrict,
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  name text not null,
  capacity int,
  -- Wali kelas must be a teacher, but teachers is created in this same migration
  -- later; the FK is added in 0004 to avoid a circular reference.
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint classes_name_unique_per_unit unique (unit_id, academic_year_id, name)
);

create index classes_unit_id_idx on public.classes (unit_id);
create index classes_academic_year_id_idx on public.classes (academic_year_id);

create trigger classes_set_updated_at
  before update on public.classes
  for each row execute function public.set_updated_at();

-- Ustadz, ustadzah and administrative staff (SPEC §5.3).
create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  -- Links to an auth user when the person also signs in; null for staff only.
  user_id uuid unique references auth.users (id) on delete set null,
  full_name text not null,
  gender text check (gender in ('L', 'P')),
  phone text,
  photo_url text,
  title text,
  expertise text[],
  bio text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index teachers_user_id_idx on public.teachers (user_id);
create index teachers_is_active_idx on public.teachers (is_active);
create index teachers_full_name_idx on public.teachers (lower(full_name));

create trigger teachers_set_updated_at
  before update on public.teachers
  for each row execute function public.set_updated_at();

-- Wali/Walinya of a Santri, kept separate from students (SPEC §6).
create table public.guardians (
  id uuid primary key default gen_random_uuid(),
  -- Set when the wali signs in; enables the Wali Santri portal (SPEC §5).
  user_id uuid unique references auth.users (id) on delete set null,
  full_name text not null,
  phone text,
  email text,
  address text,
  occupation text,
  relation text check (relation in ('Ayah', 'Ibu', 'Wali')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index guardians_full_name_idx on public.guardians (lower(full_name));
create index guardians_user_id_idx on public.guardians (user_id);

create trigger guardians_set_updated_at
  before update on public.guardians
  for each row execute function public.set_updated_at();

-- Classes now point at a wali kelas (SPEC §5.4).
alter table public.classes
  add column wali_kelas_id uuid references public.teachers (id) on delete set null;

create index classes_wali_kelas_id_idx on public.classes (wali_kelas_id);