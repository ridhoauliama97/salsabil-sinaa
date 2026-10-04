import type { AboutContent } from "./types";

/** "Tentang" content (SPEC §3). Kept terse; richer copy can move to the CMS later. */
export const ABOUT: AboutContent = {
  tagline: "Mendidik Generasi Muda Islam yang Bertaqwa, Berilmu dan Beramal Sholeh",
  profile: [
    "Rumah Tahfiz Qur'an Salsabil Sinaa adalah sekolah tahfiz dengan tiga unit: RA, TPA, dan MDA.",
    "Setiap kelas dikenal dengan baik oleh pengajarnya, dan setiap setoran hafalan tercatat.",
    "Al-Qur'an adalah teman pertama di rumah ini, karena itu mushaf ada di setiap ruang belajar.",
  ],
  history: [
    { year: "2009", title: "Berdiri dengan satu halaqah", description: "Lima belas anak pertama." },
    { year: "2012", title: "Unit RA dibuka", description: "Untuk anak usia prasekolah." },
    { year: "2015", title: "Kelas TPA bertambah", description: "Kelas sore untuk anak sekolah." },
    {
      year: "2018",
      title: "Target hafalan per Santri",
      description: "Setiap Santri punya target tertulis.",
    },
    {
      year: "2021",
      title: "Unit MDA untuk remaja",
      description: "Pendekatan berbeda untuk usia 12–18 tahun.",
    },
  ],
  leadership: {
    name: "Ust. Muhammad Shalihin, Lc.",
    role: "Ketua Rumah Tahfiz",
    message:
      "Assalamu'alaikum. Hafalan bukan tujuan akhir. Tujuan kami adalah santri yang sholat, bekerja, dan berpikir dengan Al-Qur'an.",
  },
  facilities: [
    { id: "f-1", name: "Masjid sekolah", description: "Untuk ibadah dan murojaah berjamaah." },
    { id: "f-2", name: "Ruang belajar ber-AC", description: "Mushaf tersedia di setiap meja." },
    { id: "f-3", name: "Perpustakaan mini", description: "Terjemahan Al-Qur'an dan buku anak." },
    { id: "f-4", name: "Halaman bermain", description: "Area bermain luar untuk anak RA." },
    { id: "f-5", name: "Kantor administrasi", description: "Pencatatan setoran dan berkas PPDB." },
    { id: "f-6", name: "Musala anak", description: "Musala kecil untuk anak RA." },
  ],
  teachers: [
    {
      id: "t-1",
      name: "Ust. Muhammad Shalihin, Lc.",
      title: "Ketua Rumah Tahfiz",
      expertise: ["Tafsir", "30 Juz"],
      bio: "Mengajar sejak 2009.",
    },
    {
      id: "t-2",
      name: "Ust. Abdul Aziz",
      title: "Pembina halaqah subuh",
      expertise: ["Tajwid", "Murajaah"],
      bio: "Pembina halaqah subuh.",
    },
    {
      id: "t-3",
      name: "Ust. Muhammad Aqil",
      title: "Pembina halaqah khataman",
      expertise: ["30 Juz", "Imla'i"],
      bio: "Mendampingi proses khataman.",
    },
    {
      id: "t-4",
      name: "Ust. Hafidzillah",
      title: "Pembina halaqah",
      expertise: ["Qira'at", "Tajwid"],
      bio: "Mengajar tajwid dan qira'at.",
    },
    {
      id: "t-5",
      name: "Ustz. Nur Aisyah, S.Pd.I.",
      title: "Pembina RA",
      expertise: ["Qaidayah", "Usia Dini"],
      bio: "Mengawasi kelas RA.",
    },
    {
      id: "t-6",
      name: "Ustz. Siti Maryam, S.Pd.",
      title: "Pembina TPA",
      expertise: ["Murajaah", "Tahfiz Anak"],
      bio: "Fokus pada tahfiz usia 7–12 tahun.",
    },
  ],
};
