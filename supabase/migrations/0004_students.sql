-- 0004_students.sql — students, halaqah and membership (SPEC §6)

create type public.student_status as enum ('aktif', 'lulus', 'nonaktif');

create table public.students (
  id uuid primary key default gen_random_uuid(),
  -- Link to an auth user when the Santri has their own portal account.
  user_id uuid unique references auth.users (id) on delete set null,
  class_id uuid references public.classes (id) on delete set null,
  academic_year_id uuid references public.academic_years (id) on delete set null,
  nis text not null,
  full_name text not null,
  nickname text,
  gender text not null check (gender in ('L', 'P')),
  birth_place text,
  birth_date date,
  photo_url text,
  address text,
  status public.student_status not null default 'aktif',
  graduation_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint students_nis_unique unique (nis)
);

-- Indexes cover the filters used by the Santri module (SPEC §5.2): unit, status,
-- angkatan and free-text search by name/NIS.
create index students_class_id_idx on public.students (class_id);
create index students_academic_year_id_idx on public.students (academic_year_id);
create index students_user_id_idx on public.students (user_id);
create index students_status_idx on public.students (status);
create index students_full_name_idx on public.students (lower(full_name));
create index students_nis_idx on public.students (nis);

create trigger students_set_updated_at
  before update on public.students
  for each row execute function public.set_updated_at();

-- Primary guardian link. A student may have several guardians over time; this
-- table records who they are and for what period.
create table public.student_guardians (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  guardian_id uuid not null references public.guardians (id) on delete cascade,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  constraint student_guardians_unique unique (student_id, guardian_id)
);

create index student_guardians_student_id_idx on public.student_guardians (student_id);
create index student_guardians_guardian_id_idx on public.student_guardians (guardian_id);

-- Halaqah: a tahfiz study group with a musyrif (SPEC §5.5).
create table public.halaqah (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  academic_year_id uuid references public.academic_years (id) on delete restrict,
  musyrif_id uuid references public.teachers (id) on delete set null,
  unit_id uuid references public.units (id) on delete set null,
  capacity int,
  room text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint halaqah_name_unique unique (name)
);

create index halaqah_academic_year_id_idx on public.halaqah (academic_year_id);
create index halaqah_musyrif_id_idx on public.halaqah (musyrif_id);
create index halaqah_is_active_idx on public.halaqah (is_active);

create trigger halaqah_set_updated_at
  before update on public.halaqah
  for each row execute function public.set_updated_at();

-- Which students belong to which halaqah (SPEC §5.5).
create table public.halaqah_members (
  id uuid primary key default gen_random_uuid(),
  halaqah_id uuid not null references public.halaqah (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  joined_at date not null default current_date,
  left_at date,
  created_at timestamptz not null default now(),
  constraint halaqah_members_unique unique (halaqah_id, student_id)
);

create index halaqah_members_halaqah_id_idx on public.halaqah_members (halaqah_id);
create index halaqah_members_student_id_idx on public.halaqah_members (student_id);