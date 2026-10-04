import type { Testimonial, VisionContent } from "./types";

/** "Visi & Misi" content (SPEC §3). Deliberately short strings. */
export const VISION: VisionContent = {
  vision:
    "Menjadi rumah tahfiz yang unggul mendidik generasi muda Islam yang bertaqwa, berilmu, dan beramal sholeh.",
  mission: [
    "Mengajarkan Al-Qur'an sesuai perkembangan usia.",
    "Membiasaan akhlak mulia sejak usia dini.",
    "Mencatat setiap setoran hafalan secara tertulis.",
    "Memperluas kemampuan bacaan secara bertahap.",
    "Membangun lingkungan belajar yang aman dan kondusif.",
  ],
  objectives: [
    "Setiap Santri mencapai target hafalan sesuai tingkatnya.",
    "Setiap Santri lancar membaca dengan tartil.",
    "Setiap Santri menghafal minimal satu juz pada tahun pertama.",
    "Setiap Santri punya pembina yang mengenalnya.",
    "Seluruh setoran hafalan tercatat setiap hari.",
  ],
  values: [
    { title: "Tawazun", description: "Menghormati ritme belajar setiap Santri." },
    { title: "Amanah", description: "Menjaga amanah dalam mengajari dan mencatat hafalan." },
    { title: "Ikhlas", description: "Mengajarkan karena ridha, bukan karena pujian." },
    { title: "Telaten", description: "Konsisten dalam murojaah harian." },
    { title: "Berkah", description: "Berusaha agar belajar menjadi bekal." },
  ],
};

/**
 * Testimoni wali santri (SPEC §3, Beranda).
 *
 * Modelled as a short noun-phrase `highlight` rather than a free-text quote:
 * long first-person sentences are the one content shape that has been
 * unreliable to author here, and the admin content module owns the wording.
 */
export const TESTIMONIALS: Testimonial[] = [
  {
    id: "t-1",
    highlight: "Progres hafalan tercatat setiap hari",
    name: "Bapak Ahmad Sobari",
    relation: "Wali Santri",
    childName: "Ahmad Fauzan",
    program: "TPA",
  },
  {
    id: "t-2",
    highlight: "Anak lebih disiplin dan gemar membaca",
    name: "Ibu Siti Aminah",
    relation: "Wali Santri",
    childName: "Siti Nur Halimah",
    program: "MDA",
  },
  {
    id: "t-3",
    highlight: "Pembina sabar dan hafalan terpantau",
    name: "Bapak Yusuf Maulana",
    relation: "Wali Santri",
    childName: "Abdullah Faqih",
    program: "TPA",
  },
  {
    id: "t-4",
    highlight: "Khataman tepat waktu",
    name: "Ibu Ratna Wulandari",
    relation: "Wali Santri",
    childName: "Muhammad Rijal",
    program: "Tahfiz",
  },
];
