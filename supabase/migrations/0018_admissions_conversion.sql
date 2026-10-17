-- 0018_admissions_conversion.sql — link a converted PPDB applicant to the Santri
-- record it became (SPEC §5.12: "convert accepted applicant to santri").
--
-- The link makes conversion idempotent: an applicant that already has a
-- student_id must not be converted twice (that would create a duplicate
-- Santri), and the admin detail view can show where the applicant went.

alter table public.admissions
  add column if not exists student_id uuid references public.students (id) on delete set null;

create index if not exists admissions_student_id_idx on public.admissions (student_id);
