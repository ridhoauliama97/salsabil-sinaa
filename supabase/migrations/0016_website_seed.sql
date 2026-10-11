-- 0016_website_seed.sql — demo data for every website menu (SPEC §3, §5.14)
--
-- Covers all public tabs the admin content modules own (/admin/konten/*):
-- Beranda (testimonials, announcements), Tentang (about_content + teachers
-- from 0012), Visi & Misi, Program, Kegiatan, Berita, Galeri (admission) and
-- Kontak (school_settings, contact messages) and the PPDB module (admissions).
--
-- The about/vision/programs strings mirror `src/content/*` — the owner-vetted
-- short-string seed — verbatim where possible, per the content-limitation
-- rules (AGENTS.md §0.4): noun phrases and short sentences only. Longer copy
-- belongs to the owner or to the Step 7 content editors.
--
-- Images are deterministic picsum placeholder URLs (seeded slugs) so the
-- public pages never break on a missing upload; the school replaces them with
-- real photos from the admin/file storage later.
--
-- Idempotent: unique-key tables use `on conflict do nothing`; tables without
-- a natural key guard on an `not exists` check. Re-running never duplicates.

-- ---------------------------------------------------------------------------
-- Kontak / Beranda shell: school_settings (id=1, guard before insert)
-- ---------------------------------------------------------------------------
insert into public.school_settings
  (id, name, short_name, tagline, address, phone, email, website, logo_url, favicon_url,
   bank_name, bank_account_number, bank_account_name, whatsapp_url, map_embed_url)
select 1,
  'Rumah Tahfiz Qur''an Salsabil Sinaa',
  'Salsabil Sinaa',
  'Mendidik Generasi Muda Islam yang Bertaqwa, Berilmu dan Beramal Sholeh',
  'Jl. Cendana No. 12, Bandung',
  '(022) 1234567',
  'salam@salsabilsinaa.id',
  'salsabilsinaa.id',
  '/logo.svg',
  '/favicon.svg',
  'Bank Muamalat',
  '9010123456',
  'Yayasan Salsabil Sinaa',
  'https://wa.me/6281234567801',
  'https://www.google.com/maps?q=Jl+Cendana+Bandung&output=embed'
where not exists (select 1 from public.school_settings);

-- ---------------------------------------------------------------------------
-- Beranda: testimoni wali santri (highlight pendek, bukan kutipan panjang)
-- ---------------------------------------------------------------------------
insert into public.testimonials (highlight, name, relation, child_name, program, sort_order)
select v.highlight, v.name, v.relation, v.child_name, v.program, v.sort_order
from (values
  ('Progres hafalan tercatat setiap hari', 'Bapak Ahmad Sobari', 'Wali Santri', 'Ahmad Fauzan', 'TPA', 1),
  ('Anak lebih disiplin dan gemar membaca', 'Ibu Siti Aminah', 'Wali Santri', 'Siti Nur Halimah', 'MDA', 2),
  ('Pembina sabar dan hafalan terpantau', 'Bapak Yusuf Maulana', 'Wali Santri', 'Abdullah Faqih', 'TPA', 3)
) as v(highlight, name, relation, child_name, program, sort_order)
where not exists (
  select 1 from public.testimonials t
  where t.name = v.name and t.child_name = v.child_name
);

-- ---------------------------------------------------------------------------
-- Pengumuman (Beranda/admin): 3 baris
-- ---------------------------------------------------------------------------
insert into public.announcements (title, body, is_published, published_at)
select v.title, v.body, true, now() - (v.days_ago || ' days')::interval
from (values
  ('PPDB 2026/2027 dibuka', 'Pendaftaran Santri baru dibuka sampai Juni 2027.', 1),
  ('Murojaah bersama Ahad pagi', 'Seluruh halaqah murojaah bersama di masjid sekolah.', 3),
  ('Info seragam baru', 'Rencana pengambilan seragam disampaikan melalui wali kelas.', 7)
) as v(title, body, days_ago)
where not exists (select 1 from public.announcements a where a.title = v.title);

-- ---------------------------------------------------------------------------
-- Tentang: profil, sejarah, pimpinan, fasilitas (single row id=1)
-- ---------------------------------------------------------------------------
insert into public.about_content (id, tagline, profile, history, leadership, facilities)
select 1,
  'Mendidik Generasi Muda Islam yang Bertaqwa, Berilmu dan Beramal Sholeh',
  array[
    'Rumah Tahfiz Qur''an Salsabil Sinaa adalah sekolah tahfiz dengan tiga unit: RA, TPA, dan MDA.',
    'Setiap kelas dikenal dengan baik oleh pengajarnya, dan setiap setoran hafalan tercatat.',
    'Al-Qur''an adalah teman pertama di rumah ini, karena itu mushaf ada di setiap ruang belajar.'
  ]::text[],
  '[
    { "year": "2009", "title": "Berdiri dengan satu halaqah", "description": "Lima belas anak pertama." },
    { "year": "2012", "title": "Unit RA dibuka", "description": "Untuk anak usia prasekolah." },
    { "year": "2015", "title": "Kelas TPA bertambah", "description": "Kelas sore untuk anak sekolah." },
    { "year": "2018", "title": "Target hafalan per Santri", "description": "Setiap Santri punya target tertulis." },
    { "year": "2021", "title": "Unit MDA untuk remaja", "description": "Pendekatan berbeda untuk usia 12–18 tahun." }
  ]'::jsonb,
  '{
    "name": "Ust. Muhammad Shalihin, Lc.",
    "role": "Ketua Rumah Tahfiz",
    "message": "Assalamu''alaikum. Hafalan bukan tujuan akhir. Tujuan kami adalah santri yang sholat, bekerja, dan berpikir dengan Al-Qur''an."
  }'::jsonb,
  '[
    { "id": "f-1", "name": "Masjid sekolah", "description": "Untuk ibadah dan murojaah berjamaah." },
    { "id": "f-2", "name": "Ruang belajar ber-AC", "description": "Mushaf tersedia di setiap meja." },
    { "id": "f-3", "name": "Perpustakaan mini", "description": "Terjemahan Al-Qur''an dan buku anak." },
    { "id": "f-4", "name": "Halaman bermain", "description": "Area bermain luar untuk anak RA." },
    { "id": "f-5", "name": "Kantor administrasi", "description": "Pencatatan setoran dan berkas PPDB." },
    { "id": "f-6", "name": "Musala anak", "description": "Musala kecil untuk anak RA." }
  ]'::jsonb
where not exists (select 1 from public.about_content);

-- ---------------------------------------------------------------------------
-- Visi & Misi (single row id=1)
-- ---------------------------------------------------------------------------
insert into public.vision_content (id, vision, mission, objectives, values)
select 1,
  'Menjadi rumah tahfiz yang unggul mendidik generasi muda Islam yang bertaqwa, berilmu, dan beramal sholeh.',
  array[
    'Mengajarkan Al-Qur''an sesuai perkembangan usia.',
    'Membiasakan akhlak mulia sejak usia dini.',
    'Mencatat setiap setoran hafalan secara tertulis.',
    'Memperluas kemampuan bacaan secara bertahap.',
    'Membangun lingkungan belajar yang aman dan kondusif.'
  ]::text[],
  array[
    'Setiap Santri mencapai target hafalan sesuai tingkatnya.',
    'Setiap Santri lancar membaca dengan tartil.',
    'Setiap Santri menghafal minimal satu juz pada tahun pertama.',
    'Setiap Santri punya pembina yang mengenalnya.',
    'Seluruh setoran hafalan tercatat setiap hari.'
  ]::text[],
  '[
    { "title": "Tawazun", "description": "Menghormati ritme belajar setiap Santri." },
    { "title": "Amanah", "description": "Menjaga amanah dalam mengajari dan mencatat hafalan." },
    { "title": "Ikhlas", "description": "Mengajarkan karena ridha, bukan karena pujian." },
    { "title": "Telaten", "description": "Konsisten dalam murojaah harian." },
    { "title": "Berkah", "description": "Berusaha agar belajar menjadi bekal." }
  ]'::jsonb
where not exists (select 1 from public.vision_content);

-- ---------------------------------------------------------------------------
-- Program: RA, TPA, MDA, Tahfiz (mirror src/content/programs.ts)
-- ---------------------------------------------------------------------------
insert into public.programs
  (slug, code, name, summary, description, age_range, schedule, target_hafalan, method,
   tuition, tuition_note, highlights, features, sort_order, is_active)
select v.slug, v.code, v.name, v.summary, v.description, v.age_range, v.schedule,
       v.target_hafalan, v.method, v.tuition, v.tuition_note,
       v.highlights, v.features, v.sort_order, true
from (values
  ('ra', 'RA', 'Raudhatul Athfal',
   'Pembelajaran Al-Qur''an untuk usia 4–6 tahun dengan pendekatan bermain.',
   'Fondasi pertama anak usia prasekolah. Anak belajar huruf hijaiyah, membiasakan adab, dan mengenal Al-Qur''an melalui lagu dan permainan. Kelas kecil dengan dua pengasuh agar setiap anak mendapat perhatian.',
   '4–6 tahun', 'Senin–Jumat, 08.00–11.00 WIB',
   'Surat pendek: Al-Fatihah, Al-Ikhlas, Al-Falaq, An-Nas, dan surat pendek pilihan',
   'Metode Qaidayah', 350000,
   'Per bulan, termasuk seragam dan buku Iqra.',
   array['Kelas kecil maksimal 12 anak', 'Dua pengasuh per kelas', 'Evaluasi perkembangan berkala'],
   array['Pembelajaran huruf hijaiyah dan Iqra', 'Pembiasaan adab dan dzikir',
         'Pembelajaran melalui lagu dan tepuk tangan', 'Laporan perkembangan setiap dua bulan',
         'Area bermain dan perpustakaan mini', 'Pencatatan hafalan surat pendek'],
   1),
  ('tpa', 'TPA', 'Taman Pendidikan Al-Qur''an',
   'Menguatkan hafalan dan bacaan Al-Qur''an untuk anak usia 7–12 tahun.',
   'Untuk anak yang sudah lancar membaca sekaligus yang sedang belajar membaca. Kelompok belajar dibentuk sesuai kemampuan hafalan, bukan hanya usia. Setiap anak punya target yang jelas dan dipantau setiap pekan.',
   '7–12 tahun', 'Senin–Jumat, 15.30–17.30 WIB, dan Sabtu 08.00–11.00 WIB',
   'Bertahap 1–5 juz pada tahun pertama, sesuai kemampuan',
   'Murojaah Bertahap dan Murajaah Berulang', 450000,
   'Per bulan, termasuk seragam, buku Iqra, dan modul murojaah.',
   array['Kelompok belajar sesuai kemampuan', 'Murojaah harian terjadwal', 'Target hafalan per anak'],
   array['Murojaah terjadwal setiap hari kerja', 'Pembagian kelas berdasarkan kemampuan',
         'Tashih hafalan bersama musyrif', 'Tartib dan murojaah berpasangan',
         'Latihan tilawah dan tasyid', 'Pencatatan setoran hafalan harian'],
   2),
  ('mda', 'MDA', 'Madrasah Diniyah Awaliyah',
   'Pendidikan diniyah komprehensif untuk remaja usia 12–18 tahun.',
   'Untuk remaja yang sedang dalam proses khataman maupun yang baru memulai. Tadrib membantu remaja memahami hukum dan maknanya, bukan sekadar hafal. Dilengkapi pembinaan akhlak dan keterampilan hidup.',
   '12–18 tahun', 'Senin–Kamis, 13.30–16.00 WIB',
   'Pendampingan hafalan menuju 30 juz',
   'Murojaah dan Tadrib', 550000,
   'Per bulan, termasuk seragam dan buku pelajaran.',
   array['Kelas remaja 12–18 tahun', 'Tadrib memahami hukum', 'Pembinaan akhlak dan keterampilan'],
   array['Tadrib untuk memahami hukum bacaan', 'Tadarus berjamaah',
         'Tashih dan hafalan bersama', 'Pembinaan akhlak remaja',
         'Keterampilan berbicara dan menulis', 'Pembimbingan belajar mandiri'],
   3),
  ('tahfiz', 'TAHFIZ', 'Program Tahfiz',
   'Jalur hafalan 30 juz dengan target yang terukur.',
   'Terbuka untuk yang sudah memiliki hafalan maupun yang belum. Peserta mengikuti pemetaan murojaah, lalu menerima target yang disusun musyrif dan disetujui wali murid. Setoran dicatat setiap hari.',
   '10 tahun ke atas', 'Halaqah subuh 04.30–06.00 WIB dan murojaah sore 16.00–17.30 WIB',
   '30 juz penuh, bertahap 2–3 juz per bulan',
   'Murojaah Bertahap, Ziyadah, dan Setoran Harian', 650000,
   'Per bulan, termasuk pencatatan setoran dan laporan progres bulanan.',
   array['Target hafalan per peserta', 'Pencatatan setoran harian', 'Laporan progres bulanan'],
   array['Pemetaan murojaah awal', 'Target hafalan individual',
         'Setoran harian ziyadah, murojaah, dan tilawah', 'Tashih bersama musyrif',
         'Rekap bulanan per halaqah', 'Kelas persiapan khataman'],
   4)
) as v(slug, code, name, summary, description, age_range, schedule, target_hafalan, method,
       tuition, tuition_note, highlights, features, sort_order)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Kegiatan: 2 per kategori (tahfiz, ibadah, pembelajaran, event)
-- ---------------------------------------------------------------------------
insert into public.activities
  (slug, title, excerpt, body, category, schedule, location, audience, cover_url,
   is_published, published_at)
select v.slug, v.title, v.excerpt, v.body::text[], v.category::public.activity_category,
       v.schedule, v.location, v.audience, v.cover_url, true,
       now() - (v.days_ago || ' days')::interval
from (values
  ('halaqah-subuh', 'Halaqah Subuh', 'Murojaah dan ziyadah sebelum jam sekolah.',
   array[
     'Setiap pagi Santri murojaah ke musyrif secara bergiliran.',
     'Setoran dicatat di aplikasi sampai selesai baris hafalan.',
     'Khataman kecil diberi tanda untuk bacaan bersama.'
   ]::text[],
   'tahfiz', 'Senin–Kamis, 04.30–06.00 WIB', 'Ruang 1–3', 'Anggota halaqah',
   'https://picsum.photos/seed/salsabil-halaqah/1200/800', 2),
  ('murojaah-sore', 'Murojaah Sore', 'Sesi murojaah berpasangan setiap Sabtu sore.',
   array[
     'Pasangan dibentuk oleh musyrif sesuai target.',
     'Tashih singkat lalu rekap di akhir sesi.',
     'Laporan progres diberikan ke wali setiap bulan.'
   ]::text[],
   'tahfiz', 'Sabtu, 16.00–17.30 WIB', 'Masjid sekolah', 'Semua Santri',
   'https://picsum.photos/seed/salsabil-murojaah/1200/800', 4),
  ('sholat-berjamaah', 'Sholat Berjamaah', 'Pembiasaan ibadah berjamaah di masjid sekolah.',
   array[
     'Dzuhur dan Ashar dilaksanakan berjamaah.',
     'Imam bergiliran di antara Santri besar.',
     'Pengawasan shaf oleh ustadz piket.'
   ]::text[],
   'ibadah', 'Setiap hari kerja, berjamaah', 'Masjid sekolah', 'Semua Santri dan staf',
   'https://picsum.photos/seed/salsabil-sholat/1200/800', 4),
  ('kajian-jumat', 'Kajian Singkat Jumat', 'Kajian tema kecil sebelum pemulangan.',
   array[
     'Tema berganti tiap pekan: adab, doa, atau hadits pendek.',
     'Santri besar mengulas dengan bimbingan ustadz.',
     'Catatan kajian disimpan di kelas masing-masing.'
   ]::text[],
   'ibadah', 'Jumat, sebelum pulang', 'Ruang kelas MDA', 'Santri MDA dan TPA besar',
   'https://picsum.photos/seed/salsabil-kajian/1200/800', 6),
  ('diniyah-iqra', 'Diniyah Iqra', 'Pengajaran Iqra berjenjang untuk bacaan bertartil.',
   array[
     'Pembagian kelompok berdasarkan capaian jilid.',
     'Materi ulang mingguan sampai lancar.',
     'Level saat ini tercatat di modul Materi.'
   ]::text[],
   'pembelajaran', 'Sesuai jadwal unit', 'Ruang kelas', 'Santri TPA dan RA lanjutan',
   'https://picsum.photos/seed/salsabil-iqra/1200/800', 6),
  ('tadrib-mda', 'Tadrib MDA', 'Latihan memahami hukum bacaan untuk Santri MDA.',
   array[
     'Materi baca-makna dengan tampilan contoh.',
     'Diskusi mencari hukum pada ayat pendek.',
     'Ulangan lisan dilakukan per kelompok.'
   ]::text[],
   'pembelajaran', 'Senin–Kamis, 13.30–16.00 WIB', 'Ruang MDA', 'Santri MDA',
   'https://picsum.photos/seed/salsabil-tadrib/1200/800', 8),
  ('wisuda-tahfizan', 'Wisuda Tahfizan', 'Hari atas nama untuk Santri yang mencapai target.',
   array[
     'Pembacaan hasil hafalan di depan wali.',
     'Penyampaian sandal juz dan sertifikat.',
     'Undangan terbatas mengikuti kapasitas masjid.'
   ]::text[],
   'event', 'Tahun ajaran, akhir semester', 'Masjid sekolah', 'Santri dan wali',
   'https://picsum.photos/seed/salsabil-wisuda/1200/800', 20),
  ('lomba-lisan', 'Lomba Musabaqah Lisan', 'Tim sekolah pada musabaqah lisan tingkat kota.',
   array[
     'Seleksi internal dilakukan karena tentang jumlah kuota.',
     'Pembinaan tambahan mengikuti jadwal halaqah.',
     'Hasil lomba menjadi berita resmi sekolah.'
   ]::text[],
   'event', 'Per tahun akademik', 'Luar sekolah (sesuai undangan)', 'Tim terpilih',
   'https://picsum.photos/seed/salsabil-lomba/1200/800', 24)
) as v(slug, title, excerpt, body, category, schedule, location, audience, cover_url, days_ago)
where not exists (select 1 from public.activities a where a.slug = v.slug);

-- ---------------------------------------------------------------------------
-- Berita: 5 artikel (kategori spread menurut types.ts)
-- ---------------------------------------------------------------------------
insert into public.news
  (slug, title, excerpt, body, category, cover_url, author, is_published, published_at)
select v.slug, v.title, v.excerpt, v.body::text[], v.category, v.cover_url, v.author, true,
       now() - (v.days_ago || ' days')::interval
from (values
  ('ppdb-2026-2027-dibuka', 'PPDB 2026/2027 Dibuka', 'Pendaftaran Santri baru mulai dibuka.',
   array[
     'Pendaftaran dapat dilakukan melalui halaman PPDB.',
     'Berkas yang dibutuhkan dicantumkan pada daftar persyaratan.',
     'Konfirmasi hasil disampaikan lewat telepon.'
   ]::text[],
   'pengumuman', 'https://picsum.photos/seed/salsabil-ppdb/1200/800', 'Admin Sekolah', 2),
  ('santri-khatam-15-juz', 'Enam Santri Menyelesaikan 15 Juz', 'Prestasi halaqah An-Nur semester ini.',
   array[
     'Enam Santri tuntas 15 juz pada akhir semester.',
     'Mereka mendampingi pembacaan khataman di sela kegiatan.',
     'Target berikutnya disepakati bersama wali.'
   ]::text[],
   'kegiatan', 'https://picsum.photos/seed/salsabil-khatam/1200/800', 'Ustadz Muhammad Rijal, S.H.I.', 6),
  ('juara-musabaqah-lisan', 'Tim Musabaqah Lisan Meraih Juara Kota', 'Juara kedua tingkat kota.',
   array[
     'Tim sekolah meraih juara kedua musabaqah lisan.',
     'Mereka membawakan tema adab menyebut nama Allah.',
     'Pelatihan lanjutan menuju tingkat provinsi.'
   ]::text[],
   'prestasi', 'https://picsum.photos/seed/salsabil-juara/1200/800', 'Admin Sekolah', 9),
  ('masuk-kegiatan-berjamaah', 'Kegiatan Berjamaah Kembali Penuh', 'Sholat berjamaah di masjid sekolah.',
   array[
     'Sholat berjamaah berjalan penuh untuk semua unit.',
     'Shaf dikoordinasikan oleh ustadz piket.',
     'Jadwal dijaga tetap sama seperti sebelumnya.'
   ]::text[],
   'info', 'https://picsum.photos/seed/salsabil-berjamaah/1200/800', 'Admin Sekolah', 12),
  ('info-uniform-baru', 'Info Pengambilan Seragam Baru', 'Jadwal pengambilan per unit.',
   array[
     'Pengambilan seragam mengikuti jadwal per unit.',
     'Wali dapat menitipkan ke ustadz piket bila berhalangan.',
     'Pertanyaan dikirim lewat formulir kontak.'
   ]::text[],
   'info', 'https://picsum.photos/seed/salsabil-seragam/1200/800', 'Admin Sekolah', 15)
) as v(slug, title, excerpt, body, category, cover_url, author, days_ago)
where not exists (select 1 from public.news n where n.slug = v.slug);

-- ---------------------------------------------------------------------------
-- Galeri: 8 foto placeholder deterministik (picsum seed), tone 0–3 bergilir
-- ---------------------------------------------------------------------------
insert into public.gallery (title, caption, category, image_url, tone, sort_order, is_published)
select v.title, v.caption, v.category,
       'https://picsum.photos/seed/' || v.slug || '/1200/900',
       v.publisher_tone, v.sort_order, true
from (values
  ('Halaqah subuh pagi', 'Murojaah di ruang 1.', 'kegiatan', 'halaqah-pagi', 0, 1),
  ('Bermain huruf RA', 'Bermain sambil belajar huruf.', 'kegiatan', 'ra-main', 1, 2),
  ('Ruang belajar', 'Mushaf di setiap meja.', 'fasilitas', 'ruang-belajar', 2, 3),
  ('Masjid sekolah', 'Ibadah dan murojaah berjamaah.', 'fasilitas', 'masjid', 3, 4),
  ('Wisuda pembaca', 'Sertifikat untuk khataman.', 'prestasi', 'wisuda', 0, 5),
  ('Murojaah pasangan', 'Tashih berpasangan sore.', 'program', 'murojaah', 1, 6),
  ('Evaluasi kejuaraan lisan', 'Persiapan musabaqah.', 'prestasi', 'lomba', 2, 7),
  ('Perpustakaan mini', 'Bacaan bebas sebelum pulang.', 'fasilitas', 'perpus', 3, 8)
) as v(title, caption, category, slug, publisher_tone, sort_order)
where not exists (select 1 from public.gallery g where g.title = v.title);

-- ---------------------------------------------------------------------------
-- PPDB: halaman informasi + 3 pendaftar contoh
-- ---------------------------------------------------------------------------
insert into public.admission_content
  (id, academic_year, open_until, intro, requirements, documents, flow, faq)
select 1,
  '2026/2027',
  date '2027-06-30',
  'Pendaftaran Santri baru satu tahun ajaran dapat dilakukan online. Berkas disaring oleh panitia, hasil disampaikan via telepon.',
  array[
    'Usia sesuai unit yang dituju (RA 4 tahun, TPA 7 tahun, MDA 12 tahun).',
    'Untuk TPA/MDA: bersedia mengikuti sesi penilaian bacaan.',
    'Wali siap mendampingi halaqah subuh di rumah.',
    'Bersedia mematuhi jadwal dan tata tertib sekolah.'
  ]::text[],
  array[
    'Fotokopi kartu keluarga.',
    'Fotokopi akta kelahiran.',
    'Pas foto 3x4 dua lembar.',
    'Surat keterangan lulus dari sekolah asal (TPA/MDA).'
  ]::text[],
  '[
    { "step": 1, "title": "Isi formulir online", "description": "Melalui halaman PPDB." },
    { "step": 2, "title": "Unggah berkas", "description": "Sesuai daftar dokumen." },
    { "step": 3, "title": "Sesi keseimbangan kecil", "description": "Ceramah keseimbangan bacaan (TPA/MDA)." },
    { "step": 4, "title": "Pengumuman", "description": "Hasil disampaikan via telepon."
    }
  ]'::jsonb,
  '[
    { "question": "Apakah ada biaya pendaftaran?", "answer": "Ada, dikeluarkan bersama surat penerimaan." },
    { "question": "Bisakah beralih unit di sela tahun?", "answer": "Bisa, melalui pembahasan keseimbangan jilid terlebih dahulu." },
    { "question": "Bagaimana jika anak belum bisa baca?", "answer": "Anak ditempatkan pada kelompok pemula yang sesuai." },
    { "question": "Apakah jadwal bisa dilihat online?", "answer": "Ya, pada halaman Program." }
  ]'::jsonb
where not exists (select 1 from public.admission_content);

insert into public.admissions
  (registration_number, full_name, nickname, gender, birth_place, birth_date, previous_school,
   unit_id, guardian_name, guardian_phone, guardian_email, address, notes, status)
select v.registration_number, v.full_name, v.nickname, v.gender, v.birth_place, v.birth_date,
       v.previous_school, u.id, v.guardian_name, v.guardian_phone, v.guardian_email, v.address,
       v.notes, v.status::public.admission_status
from (values
  ('REQ-2026-001', 'Hasif Al Garth', 'Hasif', 'L', 'Bandung', date '2019-03-14', 'TK Al-Azhar',
   'RA', 'Ganjur Pane', '081212340001', 'ganjur.p@contoh.id', 'Jl. Cendana No. 3',
   'Rencana masuk tahun ajaran baru.', 'diproses'),
  ('REQ-2026-002', 'Salwa Ayu Mursi', 'Salwa', 'P', 'Sumedang', date '2016-08-21', 'SDN 2 Sumedang',
   'TPA', 'Nur Aini', '081212340002', 'nur.aini@contoh.id', 'Jl. Melati No. 15',
   'Dasar bacaan belum stabil.', 'baru'),
  ('REQ-2026-003', 'Fadli Akbar Hidayat', 'Fadli', 'L', 'Cimahi', date '2012-11-02', 'SMPN 1 Cimahi',
   'MDA', 'Rahmat Hidayatullah', '081212340003', 'rahmat.h@contoh.id', 'Jl. Anggrek No. 21',
   null, 'baru')
) as v(registration_number, full_name, nickname, gender, birth_place, birth_date, previous_school,
       unit_code, guardian_name, guardian_phone, guardian_email, address, notes, status)
join public.units u on u.code = v.unit_code
on conflict (registration_number) do nothing;

-- ---------------------------------------------------------------------------
-- Kontak: contoh pesan (3, satu sudah dibaca)
-- ---------------------------------------------------------------------------
insert into public.contact_messages (name, email, phone, subject, message, is_read)
select v.name, v.email, v.phone, v.subject, v.message, v.is_read
from (values
  ('Ibu Ratna Dewi', 'ratna.d@contoh.id', '081234500001', 'Tanya jadwal RA',
   'Anak usia lima tahun. Apakah masih ada kelas RA pagi?', true),
  ('Bapak Ilham Malkan', 'ilham.m@contoh.id', '081234500002', 'Informasi target hafalan',
   'Mohon diterangkan target hafalan untuk anak usia delapan tahun.', false),
  ('Ibu Fitri Handayani', 'fitri.h@contoh.id', '081234500003', 'Tanya kunjungan',
   'Saya ingin menanyakan jadwal kunjungan semester ini.', false)
) as v(name, email, phone, subject, message, is_read)
where not exists (
  select 1 from public.contact_messages c
  where c.email = v.email and c.message = v.message
);

-- ---------------------------------------------------------------------------
-- Seed self-check — every join-driven table must have written rows.
-- ---------------------------------------------------------------------------
do $$
declare
  v_programs integer;
  v_activities integer;
  v_news integer;
  v_gallery integer;
  v_testimonials integer;
  v_about integer;
  v_vision integer;
  v_admission integer;
  v_announcements integer;
  v_admissions integer;
  v_contacts integer;
  v_settings integer;
begin
  select count(*) into v_programs from public.programs;
  select count(*) into v_activities from public.activities;
  select count(*) into v_news from public.news;
  select count(*) into v_gallery from public.gallery;
  select count(*) into v_testimonials from public.testimonials;
  select count(*) into v_about from public.about_content;
  select count(*) into v_vision from public.vision_content;
  select count(*) into v_admission from public.admission_content;
  select count(*) into v_announcements from public.announcements;
  select count(*) into v_admissions from public.admissions;
  select count(*) into v_contacts from public.contact_messages;
  select count(*) into v_settings from public.school_settings;

  if v_programs <> 4 then
    raise exception 'Seed gagal: % program (diharapkan 4: RA/TPA/MDA/Tahfiz)', v_programs;
  end if;
  if v_activities <> 8 then
    raise exception 'Seed gagal: % kegiatan (diharapkan 8)', v_activities;
  end if;
  if v_news <> 5 then
    raise exception 'Seed gagal: % berita (diharapkan 5)', v_news;
  end if;
  if v_gallery <> 8 then
    raise exception 'Seed gagal: % foto galeri (diharapkan 8)', v_gallery;
  end if;
  if v_testimonials < 3 then
    raise exception 'Seed gagal: hanya % testimoni', v_testimonials;
  end if;
  if v_about < 1 or v_vision < 1 or v_admission < 1 or v_settings < 1 then
    raise exception 'Seed gagal: tentang/visi/ppdb/pengaturan belum terisi';
  end if;
  if v_announcements < 3 or v_admissions < 3 or v_contacts < 3 then
    raise exception 'Seed gagal: pengumuman/pendaftar/pesan kontak kurang dari 3';
  end if;
end
$$;
