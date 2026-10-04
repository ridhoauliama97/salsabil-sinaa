-- 0008_website.sql — public website content and PPDB (SPEC §6, §3)

-- Programs: RA, TPA, MDA and the tahfiz track (SPEC §3).
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  code text not null,
  name text not null,
  summary text,
  description text,
  age_range text,
  schedule text,
  target_hafalan text,
  method text,
  tuition bigint check (tuition >= 0),
  tuition_note text,
  highlights text[],
  features text[],
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint programs_slug_unique unique (slug),
  constraint programs_code_unique unique (code)
);

create index programs_is_active_idx on public.programs (is_active);
create index programs_sort_order_idx on public.programs (sort_order);

create trigger programs_set_updated_at
  before update on public.programs
  for each row execute function public.set_updated_at();

create type public.activity_category as enum ('tahfiz', 'ibadah', 'pembelajaran', 'event');

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  excerpt text,
  -- Body is stored as paragraphs/bullets rather than markdown to keep rendering
  -- predictable; the public detail page maps each entry to a <p>.
  body text[],
  category public.activity_category not null,
  schedule text,
  location text,
  audience text,
  cover_url text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activities_slug_unique unique (slug)
);

create index activities_category_idx on public.activities (category);
-- Partial index so the public list only ever scans published rows.
create index activities_published_idx
  on public.activities (published_at desc)
  where is_published;

create trigger activities_set_updated_at
  before update on public.activities
  for each row execute function public.set_updated_at();

create table public.news (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  excerpt text,
  body text[],
  category text,
  cover_url text,
  author text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint news_slug_unique unique (slug)
);

create index news_published_idx on public.news (published_at desc) where is_published;
create index news_category_idx on public.news (category);

create trigger news_set_updated_at
  before update on public.news
  for each row execute function public.set_updated_at();

create table public.gallery (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  caption text,
  category text,
  image_url text not null,
  -- Drives the masonry layout without extra data; 0..3 maps to a CSS class.
  tone smallint not null default 0 check (tone between 0 and 3),
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index gallery_category_idx on public.gallery (category);
create index gallery_sort_order_idx on public.gallery (sort_order);

create trigger gallery_set_updated_at
  before update on public.gallery
  for each row execute function public.set_updated_at();

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  highlight text not null,
  name text not null,
  relation text,
  child_name text,
  program text,
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index testimonials_sort_order_idx on public.testimonials (sort_order);

create trigger testimonials_set_updated_at
  before update on public.testimonials
  for each row execute function public.set_updated_at();

-- Single-row school profile: about, vision/mission, PPDB info, contact details
-- (SPEC §3). Separate tables keep each editor focused on one screen.
create table public.about_content (
  id smallint primary key default 1,
  tagline text,
  profile text[],
  history jsonb,
  leadership jsonb,
  facilities jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint about_content_single_row check (id = 1)
);

create table public.vision_content (
  id smallint primary key default 1,
  vision text,
  mission text[],
  objectives text[],
  values jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vision_content_single_row check (id = 1)
);

create table public.admission_content (
  id smallint primary key default 1,
  academic_year text,
  open_until date,
  intro text,
  requirements text[],
  documents text[],
  flow jsonb,
  faq jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admission_content_single_row check (id = 1)
);

create trigger about_content_set_updated_at
  before update on public.about_content
  for each row execute function public.set_updated_at();

create trigger vision_content_set_updated_at
  before update on public.vision_content
  for each row execute function public.set_updated_at();

create trigger admission_content_set_updated_at
  before update on public.admission_content
  for each row execute function public.set_updated_at();

create type public.admission_status as enum ('baru', 'diproses', 'diterima', 'ditolak');

-- Online PPDB registration (SPEC §3, §5.12). Public insert is allowed via RLS.
create table public.admissions (
  id uuid primary key default gen_random_uuid(),
  registration_number text not null,
  full_name text not null,
  nickname text,
  gender text not null check (gender in ('L', 'P')),
  birth_place text,
  birth_date date,
  previous_school text,
  unit_id uuid references public.units (id) on delete set null,
  guardian_name text not null,
  guardian_phone text not null,
  guardian_email text,
  address text,
  notes text,
  status public.admission_status not null default 'baru',
  reviewed_at timestamptz,
  reviewed_by uuid references public.teachers (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admissions_registration_number_unique unique (registration_number)
);

create index admissions_status_idx on public.admissions (status);
create index admissions_created_at_idx on public.admissions (created_at desc);

create trigger admissions_set_updated_at
  before update on public.admissions
  for each row execute function public.set_updated_at();

-- Public contact form (SPEC §3).
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index contact_messages_is_read_idx on public.contact_messages (is_read);
create index contact_messages_created_at_idx on public.contact_messages (created_at desc);

create trigger contact_messages_set_updated_at
  before update on public.contact_messages
  for each row execute function public.set_updated_at();

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  -- Empty target means "everyone".
  target_roles public.app_role[],
  target_units uuid[],
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index announcements_published_idx
  on public.announcements (published_at desc)
  where is_published;

create trigger announcements_set_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();