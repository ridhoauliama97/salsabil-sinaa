-- 0005_tahfiz.sql — surahs, memorisation records and targets, lesson progress (SPEC §6)
--
-- SPEC §2 and §5.6 require the canonical 114-surah list for the hafalan UI, so it
-- is seeded rather than typed by hand in the UI.

create type public.revelation_type as enum ('makkiyah', 'madaniyah');

create table public.surahs (
  id smallint primary key,
  arabic_name text not null,
  latin_name text not null,
  ayah_count int not null,
  revelation public.revelation_type not null,
  sort_order smallint not null,
  constraint surahs_ayah_count_positive check (ayah_count > 0)
);

insert into public.surahs (id, arabic_name, latin_name, ayah_count, revelation, sort_order) values
  (1, 'الفاتحة', 'Al-Fatihah', 7, 'makkiyah', 1),
  (2, 'البقرة', 'Al-Baqarah', 286, 'madaniyah', 2),
  (3, 'آل عمران', 'Ali Imran', 200, 'madaniyah', 3),
  (4, 'النساء', 'An-Nisa', 176, 'madaniyah', 4),
  (5, 'المائدة', 'Al-Ma''idah', 120, 'madaniyah', 5),
  (6, 'الأنعام', 'Al-An''am', 165, 'makkiyah', 6),
  (7, 'الأعراف', 'Al-A''raf', 206, 'makkiyah', 7),
  (8, 'الأنفال', 'Al-Anfal', 75, 'madaniyah', 8),
  (9, 'التوبة', 'At-Tawbah', 129, 'madaniyah', 9),
  (10, 'يونس', 'Yunus', 109, 'makkiyah', 10),
  (11, 'هود', 'Hud', 123, 'makkiyah', 11),
  (12, 'يوسف', 'Yusuf', 111, 'makkiyah', 12),
  (13, 'الرعد', 'Ar-Ra''d', 43, 'madaniyah', 13),
  (14, 'إبراهيم', 'Ibrahim', 52, 'makkiyah', 14),
  (15, 'الحجر', 'Al-Hijr', 99, 'makkiyah', 15),
  (16, 'النحل', 'An-Nahl', 128, 'makkiyah', 16),
  (17, 'الإسراء', 'Al-Isra', 111, 'makkiyah', 17),
  (18, 'الكهف', 'Al-Kahf', 110, 'makkiyah', 18),
  (19, 'مريم', 'Maryam', 98, 'makkiyah', 19),
  (20, 'طه', 'Taha', 135, 'makkiyah', 20),
  (21, 'الأنبياء', 'Al-Anbiya', 112, 'makkiyah', 21),
  (22, 'الحج', 'Al-Hajj', 78, 'madaniyah', 22),
  (23, 'المؤمنون', 'Al-Mu''minun', 118, 'makkiyah', 23),
  (24, 'النور', 'An-Nur', 64, 'madaniyah', 24),
  (25, 'الفرقان', 'Al-Furqan', 77, 'makkiyah', 25),
  (26, 'الشعراء', 'Ash-Shu''ara', 227, 'makkiyah', 26),
  (27, 'النمل', 'An-Naml', 93, 'makkiyah', 27),
  (28, 'القصص', 'Al-Qasas', 88, 'makkiyah', 28),
  (29, 'العنكبوت', 'Al-Ankabut', 69, 'makkiyah', 29),
  (30, 'الروم', 'Ar-Rum', 60, 'makkiyah', 30),
  (31, 'لقمان', 'Luqman', 34, 'makkiyah', 31),
  (32, 'السجدة', 'As-Sajdah', 30, 'makkiyah', 32),
  (33, 'الأحزاب', 'Al-Ahzab', 73, 'madaniyah', 33),
  (34, 'سبأ', 'Saba', 54, 'makkiyah', 34),
  (35, 'فاطر', 'Fatir', 45, 'makkiyah', 35),
  (36, 'يس', 'Ya-Sin', 83, 'makkiyah', 36),
  (37, 'الصافات', 'As-Saffat', 182, 'makkiyah', 37),
  (38, 'ص', 'Sad', 88, 'makkiyah', 38),
  (39, 'الزمر', 'Az-Zumar', 75, 'makkiyah', 39),
  (40, 'غافر', 'Ghafir', 85, 'makkiyah', 40),
  (41, 'فصلت', 'Fussilat', 54, 'makkiyah', 41),
  (42, 'الشورى', 'Ash-Shura', 53, 'makkiyah', 42),
  (43, 'الزخرف', 'Az-Zukhruf', 89, 'makkiyah', 43),
  (44, 'الدخان', 'Ad-Dukhan', 59, 'makkiyah', 44),
  (45, 'الجاثية', 'Al-Jathiyah', 37, 'makkiyah', 45),
  (46, 'الأحقاف', 'Al-Ahqaf', 35, 'makkiyah', 46),
  (47, 'محمد', 'Muhammad', 38, 'madaniyah', 47),
  (48, 'الفتح', 'Al-Fath', 29, 'madaniyah', 48),
  (49, 'الحجرات', 'Al-Hujurat', 18, 'madaniyah', 49),
  (50, 'ق', 'Qaf', 45, 'makkiyah', 50),
  (51, 'الذاريات', 'Adh-Dhariyat', 60, 'makkiyah', 51),
  (52, 'الطور', 'At-Tur', 49, 'makkiyah', 52),
  (53, 'النجم', 'An-Najm', 62, 'makkiyah', 53),
  (54, 'القمر', 'Al-Qamar', 55, 'makkiyah', 54),
  (55, 'الرحمن', 'Ar-Rahman', 78, 'madaniyah', 55),
  (56, 'الواقعة', 'Al-Waqi''ah', 96, 'makkiyah', 56),
  (57, 'الحديد', 'Al-Hadid', 29, 'madaniyah', 57),
  (58, 'المجادلة', 'Al-Mujadila', 22, 'madaniyah', 58),
  (59, 'الحشر', 'Al-Hashr', 24, 'madaniyah', 59),
  (60, 'الممتحنة', 'Al-Mumtahanah', 13, 'madaniyah', 60),
  (61, 'الصف', 'As-Saff', 14, 'madaniyah', 61),
  (62, 'الجمعة', 'Al-Jumu''ah', 11, 'madaniyah', 62),
  (63, 'المنافقون', 'Al-Munafiqun', 11, 'madaniyah', 63),
  (64, 'التغابن', 'At-Taghabun', 18, 'madaniyah', 64),
  (65, 'الطلاق', 'At-Talaq', 12, 'madaniyah', 65),
  (66, 'التحريم', 'At-Tahrim', 12, 'madaniyah', 66),
  (67, 'الملك', 'Al-Mulk', 30, 'makkiyah', 67),
  (68, 'القلم', 'Al-Qalam', 52, 'makkiyah', 68),
  (69, 'الحاقة', 'Al-Haqqah', 52, 'makkiyah', 69),
  (70, 'المعارج', 'Al-Ma''arij', 44, 'makkiyah', 70),
  (71, 'نوح', 'Nuh', 28, 'makkiyah', 71),
  (72, 'الجن', 'Al-Jinn', 28, 'makkiyah', 72),
  (73, 'المزمل', 'Al-Muzzammil', 20, 'makkiyah', 73),
  (74, 'المدثر', 'Al-Muddaththir', 56, 'makkiyah', 74),
  (75, 'القيامة', 'Al-Qiyamah', 40, 'makkiyah', 75),
  (76, 'الإنسان', 'Al-Insan', 31, 'madaniyah', 76),
  (77, 'المرسلات', 'Al-Mursalat', 50, 'makkiyah', 77),
  (78, 'النبأ', 'An-Naba', 40, 'makkiyah', 78),
  (79, 'النازعات', 'An-Nazi''at', 46, 'makkiyah', 79),
  (80, 'عبس', 'Abasa', 42, 'makkiyah', 80),
  (81, 'التكوير', 'At-Takwir', 29, 'makkiyah', 81),
  (82, 'الانفطار', 'Al-Infitar', 19, 'makkiyah', 82),
  (83, 'المطففين', 'Al-Mutaffifin', 36, 'makkiyah', 83),
  (84, 'الانشقاق', 'Al-Inshiqaq', 25, 'makkiyah', 84),
  (85, 'البروج', 'Al-Buruj', 22, 'makkiyah', 85),
  (86, 'الطارق', 'At-Tariq', 17, 'makkiyah', 86),
  (87, 'الأعلى', 'Al-A''la', 19, 'makkiyah', 87),
  (88, 'الغاشية', 'Al-Ghashiyah', 26, 'makkiyah', 88),
  (89, 'الفجر', 'Al-Fajr', 30, 'makkiyah', 89),
  (90, 'البلد', 'Al-Balad', 20, 'makkiyah', 90),
  (91, 'الشمس', 'Ash-Shams', 15, 'makkiyah', 91),
  (92, 'الليل', 'Al-Layl', 21, 'makkiyah', 92),
  (93, 'الضحى', 'Ad-Duha', 11, 'makkiyah', 93),
  (94, 'الشرح', 'Ash-Sharh', 8, 'makkiyah', 94),
  (95, 'التين', 'At-Tin', 8, 'makkiyah', 95),
  (96, 'العلق', 'Al-Alaq', 19, 'makkiyah', 96),
  (97, 'القدر', 'Al-Qadr', 5, 'makkiyah', 97),
  (98, 'البينة', 'Al-Bayyinah', 8, 'madaniyah', 98),
  (99, 'الزلزلة', 'Az-Zalzalah', 8, 'madaniyah', 99),
  (100, 'العاديات', 'Al-Adiyat', 11, 'makkiyah', 100),
  (101, 'القارعة', 'Al-Qari''ah', 11, 'makkiyah', 101),
  (102, 'التكاثر', 'At-Takathur', 8, 'makkiyah', 102),
  (103, 'العصر', 'Al-Asr', 3, 'makkiyah', 103),
  (104, 'الهمزة', 'Al-Humazah', 9, 'makkiyah', 104),
  (105, 'الفيل', 'Al-Fil', 5, 'makkiyah', 105),
  (106, 'قريش', 'Quraysh', 4, 'makkiyah', 106),
  (107, 'الماعون', 'Al-Ma''un', 7, 'makkiyah', 107),
  (108, 'الكوثر', 'Al-Kawthar', 3, 'makkiyah', 108),
  (109, 'الكافرون', 'Al-Kafirun', 6, 'makkiyah', 109),
  (110, 'النصر', 'An-Nasr', 3, 'madaniyah', 110),
  (111, 'المسد', 'Al-Masad', 5, 'makkiyah', 111),
  (112, 'الإخلاص', 'Al-Ikhlas', 4, 'makkiyah', 112),
  (113, 'الفلق', 'Al-Falaq', 5, 'makkiyah', 113),
  (114, 'الناس', 'An-Nas', 6, 'makkiyah', 114);

-- Sanity check: the seed must contain exactly the 114 surahs, numbered 1..114.
do $$
declare
  total int;
  distinct_ids int;
begin
  select count(*), count(distinct id) into total, distinct_ids from public.surahs;
  if total <> 114 or distinct_ids <> 114 then
    raise exception 'surah seed invalid: % rows, % distinct ids (expected 114)', total, distinct_ids;
  end if;
end $$;

create type public.memorization_type as enum ('ziyadah', 'murojaah', 'tilawah');
create type public.memorization_quality as enum ('lancar', 'cukup', 'perlu_diulang');

-- Target hafalan per student or per halaqah (SPEC §5.6).
create table public.memorization_targets (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students (id) on delete cascade,
  halaqah_id uuid references public.halaqah (id) on delete cascade,
  target_juz int not null check (target_juz between 0 and 30),
  target_ayat int,
  start_date date not null default current_date,
  due_date date,
  academic_year_id uuid references public.academic_years (id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A target belongs to a student or a halaqah, not both and not neither.
  constraint memorization_targets_owner check (
    (student_id is not null and halaqah_id is null)
    or (student_id is null and halaqah_id is not null)
  )
);

create index memorization_targets_student_id_idx on public.memorization_targets (student_id);
create index memorization_targets_halaqah_id_idx on public.memorization_targets (halaqah_id);

create trigger memorization_targets_set_updated_at
  before update on public.memorization_targets
  for each row execute function public.set_updated_at();

-- One daily setoran row per student/surah/axis (SPEC §5.6). This is the table the
-- hafalan input form writes to, so it is indexed for the recap queries.
create table public.memorization_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  halaqah_id uuid references public.halaqah (id) on delete set null,
  surah_id smallint not null references public.surahs (id) on delete restrict,
  type public.memorization_type not null,
  quality public.memorization_quality,
  from_ayah int not null check (from_ayah > 0),
  to_ayah int not null check (to_ayah > 0),
  juz int check (juz between 1 and 30),
  -- Denormalised on purpose: recaps group by date without joining through
  -- halaqah_members.
  record_date date not null default current_date,
  recorded_by uuid references public.teachers (id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint memorization_records_ayah_range check (to_ayah >= from_ayah)
);

create index memorization_records_student_date_idx
  on public.memorization_records (student_id, record_date desc);
create index memorization_records_halaqah_date_idx
  on public.memorization_records (halaqah_id, record_date desc);
create index memorization_records_surah_idx on public.memorization_records (surah_id);
create index memorization_records_type_idx on public.memorization_records (type);

create trigger memorization_records_set_updated_at
  before update on public.memorization_records
  for each row execute function public.set_updated_at();

-- Non-graded MDA/TPA lesson tracking: Iqra/Jilid level, no scores (SPEC §5.7).
create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  iqra_level text,
  jilid_level int,
  lesson_title text not null,
  lesson_date date not null default current_date,
  teacher_id uuid references public.teachers (id) on delete set null,
  status text not null default 'selesai'
    check (status in ('mulai', 'selesai', 'belum')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index lesson_progress_student_date_idx
  on public.lesson_progress (student_id, lesson_date desc);
create index lesson_progress_teacher_id_idx on public.lesson_progress (teacher_id);

create trigger lesson_progress_set_updated_at
  before update on public.lesson_progress
  for each row execute function public.set_updated_at();