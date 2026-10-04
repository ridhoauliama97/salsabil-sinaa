-- 0006_operations.sql — weekly schedule and attendance (SPEC §6, §5.8, §5.9)

create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  unit_id uuid references public.units (id) on delete cascade,
  class_id uuid references public.classes (id) on delete cascade,
  halaqah_id uuid references public.halaqah (id) on delete cascade,
  teacher_id uuid references public.teachers (id) on delete set null,
  -- 0 = Sunday .. 6 = Saturday, matching JS getDay() to avoid off-by-one bugs.
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  room text,
  academic_year_id uuid references public.academic_years (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint schedules_time_order check (end_time > start_time)
);

create index schedules_day_of_week_idx on public.schedules (day_of_week);
create index schedules_unit_id_idx on public.schedules (unit_id);
create index schedules_class_id_idx on public.schedules (class_id);
create index schedules_halaqah_id_idx on public.schedules (halaqah_id);
create index schedules_teacher_id_idx on public.schedules (teacher_id);

create trigger schedules_set_updated_at
  before update on public.schedules
  for each row execute function public.set_updated_at();

-- A resource cannot be double-booked (SPEC §5.8 conflict detection).
-- Checked per resource — a teacher, room, class and halaqah can each only be in
-- one place at a time. The trigger raises so the UI can surface the conflict
-- before saving instead of silently creating an impossible timetable.
create or replace function public.check_schedule_conflict()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  resource text;
  busy_title text;
  resources constant text[] := array['teacher_id', 'room', 'class_id', 'halaqah_id'];
begin
  foreach resource in array resources loop
    -- Only check resources this row actually claims.
    if to_jsonb(new) ->> resource is null then
      continue;
    end if;

    select s.title
    into busy_title
    from public.schedules s
    where s.id is distinct from coalesce(new.id, gen_random_uuid())
      and to_jsonb(s) ->> resource = to_jsonb(new) ->> resource
      and s.day_of_week = new.day_of_week
      -- Half-open overlap: [start, end) so back-to-back slots are allowed.
      and s.start_time < new.end_time
      and s.end_time > new.start_time
      and (
        new.academic_year_id is null
        or s.academic_year_id is null
        or s.academic_year_id = new.academic_year_id
      )
    limit 1;

    if busy_title is not null then
      raise exception
        'Jadwal bentrok (%): "%" sudah dipakai pada jam yang sama',
        resource,
        busy_title
        using errcode = 'check_violation';
    end if;
  end loop;

  return new;
end;
$$;

create trigger schedules_check_conflict
  before insert or update on public.schedules
  for each row execute function public.check_schedule_conflict();

create type public.attendance_status as enum ('hadir', 'izin', 'sakit', 'alpha');
create type public.attendance_kind as enum ('santri', 'ustadz');

-- Daily attendance for students and teachers (SPEC §5.9). `kind` keeps them in
-- one table so the recap query and the UI filters stay identical.
create table public.attendances (
  id uuid primary key default gen_random_uuid(),
  attendance_date date not null default current_date,
  kind public.attendance_kind not null,
  student_id uuid references public.students (id) on delete cascade,
  teacher_id uuid references public.teachers (id) on delete cascade,
  class_id uuid references public.classes (id) on delete cascade,
  halaqah_id uuid references public.halaqah (id) on delete cascade,
  status public.attendance_status not null,
  notes text,
  recorded_by uuid references public.teachers (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Exactly one subject per row, matching `kind`.
  constraint attendances_subject_matches_kind check (
    (kind = 'santri' and student_id is not null and teacher_id is null)
    or (kind = 'ustadz' and teacher_id is not null and student_id is null)
  ),
  -- One attendance per subject per day.
  constraint attendances_santri_unique unique (attendance_date, student_id),
  constraint attendances_teacher_unique unique (attendance_date, teacher_id)
);

create index attendances_date_idx on public.attendances (attendance_date desc);
create index attendances_date_status_idx on public.attendances (attendance_date desc, status);
create index attendances_student_date_idx
  on public.attendances (student_id, attendance_date desc);
create index attendances_teacher_date_idx
  on public.attendances (teacher_id, attendance_date desc);
create index attendances_class_id_idx on public.attendances (class_id);

create trigger attendances_set_updated_at
  before update on public.attendances
  for each row execute function public.set_updated_at();